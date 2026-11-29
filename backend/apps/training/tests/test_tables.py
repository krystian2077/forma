import uuid
from typing import Any

import pytest
from django.apps import apps
from django.core.management import call_command
from django.db import IntegrityError, connection, models, transaction
from pydantic import ValidationError

from apps.accounts.models import User
from apps.training import models as m
from apps.training.tables import BY_NAME, TABLES, SyncTable
from tests.samples import PAYLOADS, payload

SYNC_FIELDS = {"pk", "user", "id", "updated_at", "deleted_at", "version", "server_seq"}

all_tables = pytest.mark.parametrize("table", TABLES, ids=lambda table: table.name)


def build(table: SyncTable, user: User, **changes: Any) -> m.SyncedModel:
    data = table.schema(**payload(table.name)).model_dump()
    values = {"user": user, "id": uuid.uuid4(), "updated_at": 1, "server_seq": 1}
    return table.model(**(data | values | changes))


@pytest.fixture
def user(db: None) -> User:
    return User.objects.create(apple_sub="a")


@pytest.fixture
def other(db: None) -> User:
    return User.objects.create(apple_sub="b")


def test_every_model_is_synchronized() -> None:
    assert set(apps.get_app_config("training").get_models()) == {t.model for t in TABLES}
    assert len(TABLES) == len(BY_NAME) == 19
    assert set(PAYLOADS) == set(BY_NAME)


@all_tables
def test_schema_and_model_have_the_same_fields(table: SyncTable) -> None:
    columns = {field.name for field in table.model._meta.get_fields()} - SYNC_FIELDS

    assert set(table.schema.model_fields) == columns


@all_tables
def test_nullable_columns_are_exactly_the_optional_fields(table: SyncTable) -> None:
    for name, field in table.schema.model_fields.items():
        column = table.model._meta.get_field(name)
        if name != "value" or table.name != "settings":
            assert getattr(column, "null", False) is (not field.is_required()), name


@all_tables
def test_text_columns_are_as_long_as_the_schema_allows(table: SyncTable) -> None:
    properties = table.schema.model_json_schema()["properties"]
    for column in table.model._meta.get_fields():
        if isinstance(column, models.CharField):
            options = properties[column.name].get("anyOf", [properties[column.name]])
            assert all(option.get("maxLength", 0) <= column.max_length for option in options)


@all_tables
def test_parents_come_first(table: SyncTable) -> None:
    if table.parent:
        assert TABLES.index(BY_NAME[table.parent[1]]) < TABLES.index(table)


@all_tables
def test_unknown_fields_are_rejected(table: SyncTable) -> None:
    with pytest.raises(ValidationError):
        table.schema(**payload(table.name, surprise=1))


def save(table: SyncTable, user: User, **changes: Any) -> m.SyncedModel:
    """Saves the row together with its ancestors."""
    if table.parent and table.parent[0] not in changes:
        column, parent = table.parent
        changes[column] = save(BY_NAME[parent], user).id
    row = build(table, user, **changes)
    row.save(force_insert=True)
    return row


@pytest.mark.django_db
@all_tables
def test_a_valid_payload_fits_the_database(table: SyncTable, user: User) -> None:
    save(table, user)

    connection.check_constraints()


@pytest.mark.django_db
@pytest.mark.parametrize(
    "table", [table for table in TABLES if table.parent], ids=lambda table: table.name
)
def test_the_database_refuses_a_parent_of_another_user(
    table: SyncTable, user: User, other: User
) -> None:
    assert table.parent
    column, parent = table.parent
    foreign = save(BY_NAME[parent], other)
    connection.check_constraints()

    def attach() -> None:
        save(table, user, **{column: foreign.id})
        connection.check_constraints()

    with pytest.raises(IntegrityError, match=f"{table.name}_parent_fk"), transaction.atomic():
        attach()


@pytest.mark.django_db
def test_users_have_separate_identifier_spaces(user: User, other: User) -> None:
    same = uuid.uuid4()
    build(BY_NAME["plans"], user, id=same).save(force_insert=True)
    build(BY_NAME["plans"], other, id=same).save(force_insert=True)

    assert m.Plan.objects.filter(id=same).count() == 2


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("table", "change"),
    [
        ("body_measurements", {"source": "health_local"}),
        ("sets", {"side": "middle"}),
        ("sets", {"weight_g": -1}),
        ("plans", {"status": "x"}),
        ("profile", {"weight_unit": "stone"}),
    ],
)
def test_the_database_and_the_schema_reject(table: str, change: dict[str, Any], user: User) -> None:
    with pytest.raises(ValidationError):
        BY_NAME[table].schema(**payload(table, **change))
    with pytest.raises(IntegrityError), transaction.atomic():
        build(BY_NAME[table], user, **change).save(force_insert=True)


@pytest.mark.parametrize(
    ("table", "change"),
    [
        ("sets", {"weight_g": 22.5}),
        ("sets", {"reps": 2**31}),
        ("sets", {"weight_g": True}),
        ("plans", {"name": "a\x00b"}),
        ("plans", {"name": "x" * 201}),
        ("plan_days", {"weekdays": [0]}),
        ("plan_days", {"weekdays": [8]}),
        ("settings", {"value": {"a": "\x00"}}),
        ("settings", {"value": {"\x00": 1}}),
        ("settings", {"value": "\ud800"}),
        ("settings", {"value": float("nan")}),
        ("settings", {"value": [2**60]}),
        ("settings", {"value": "x" * 40_000}),
        ("settings", {"value": [[[[[[[[[[[[[[1]]]]]]]]]]]]]]}),
        ("settings", {"key": "Bad key"}),
        ("settings", {"key": "key\n"}),
        ("reminders", {"time": "24:00"}),
        ("reminders", {"time": "٠٨:00"}),
    ],
)
def test_the_schema_rejects(table: str, change: dict[str, Any]) -> None:
    with pytest.raises(ValidationError):
        BY_NAME[table].schema(**payload(table, **change))


def test_health_data_and_photos_have_nowhere_to_go() -> None:
    forbidden = ("photo", "image", "uri", "hr", "kcal_active", "steps_count", "health", "heart")
    names = {
        field.name
        for model in apps.get_models()
        if model.__module__.startswith("apps.training")
        for field in model._meta.get_fields()
    }

    assert not {
        name for name in names for word in forbidden if word in name.split("_") or name == word
    }
    assert not {"local_health_samples", "body_photos"} & set(BY_NAME)


@pytest.mark.django_db
def test_migrations_are_complete() -> None:
    call_command("makemigrations", check=True, dry_run=True, verbosity=0)
