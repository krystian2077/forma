import threading
import uuid
from dataclasses import replace
from typing import Any

import pytest
from django.core.management import call_command
from django.db import connection, transaction
from django.test.utils import CaptureQueriesContext

from apps.accounts.models import User
from apps.accounts.services import delete_account
from apps.common import clock
from apps.common.auth import Auth
from apps.common.errors import UnauthorizedError
from apps.sync import selectors, services
from apps.sync.changes import Change
from apps.sync.cursor import Cursor
from apps.sync.models import SyncState
from apps.sync.schemas import PullOut
from apps.training import models as m
from apps.training.tables import BY_NAME, TABLES
from conftest import Api
from tests.samples import PARENT_IDS, payload

NOW = 1_800_000_000_000
DAY = 24 * 3600 * 1000
PLAN = PARENT_IDS["plans"]


class Clock:
    now = NOW


@pytest.fixture(autouse=True)
def time(monkeypatch: pytest.MonkeyPatch) -> Clock:
    current = Clock()
    monkeypatch.setattr(clock, "now_ms", lambda: current.now)
    return current


def upsert(
    table: str, record_id: str = "", updated_at: int = NOW - 1000, **changes: Any
) -> dict[str, Any]:
    return {
        "table": table,
        "id": record_id or PARENT_IDS.get(table) or str(uuid.uuid4()),
        "op": "upsert",
        "updated_at": updated_at,
        "payload": payload(table, **changes),
    }


def delete(table: str, record_id: str, updated_at: int = NOW) -> dict[str, Any]:
    return {"table": table, "id": record_id, "op": "delete", "updated_at": updated_at}


def push(api: Api, *changes: dict[str, Any]) -> list[str]:
    """Outcome of every change: "ok" or the rejection code."""
    response = api.post("/sync/push", {"changes": changes})
    assert response.status_code == 200, response.content
    body = response.json()
    codes = {item["index"]: item["code"] for item in body["rejected"]}
    return [codes.get(index, "ok") for index in range(len(changes))]


def raw_pull(api: Api, cursor: str | None = None) -> Any:
    return api.get("/sync/pull" + (f"?cursor={cursor}" if cursor else ""))


def pull(api: Api, cursor: str | None = None) -> Any:
    response = raw_pull(api, cursor)
    assert response.status_code == 200, response.content
    return response.json()


def natural_id(table: str, user_id: str) -> str:
    body = BY_NAME[table].schema(**payload(table))
    rule = BY_NAME[table].id_rule
    return str(rule(uuid.UUID(user_id), body)) if rule else ""


@pytest.mark.django_db
class TestPush:
    def test_every_table_survives_the_round_trip(self, anna: Api) -> None:
        changes = [upsert(t.name, natural_id(t.name, anna.user_id)) for t in TABLES]

        assert push(anna, *changes) == ["ok"] * 19

        body = pull(anna)
        PullOut.model_validate(body)
        sent = {change["id"]: change["payload"] for change in changes}
        received = {change["id"]: change["payload"] for change in body["changes"]}
        assert received.keys() == sent.keys()
        for record_id, content in sent.items():
            assert content == {key: received[record_id][key] for key in content}

    def test_children_may_come_before_parents(self, anna: Api) -> None:
        changes = [upsert("sets"), upsert("session_exercises"), upsert("sessions")]

        assert push(anna, *changes) == ["ok"] * 3

    def test_parent_from_an_earlier_push(self, anna: Api) -> None:
        push(anna, upsert("plans"))

        assert push(anna, upsert("plan_days")) == ["ok"]

    def test_missing_parent(self, anna: Api) -> None:
        assert push(anna, upsert("plan_days")) == ["missing_parent"]

    def test_parent_rejected_in_the_same_batch(self, anna: Api) -> None:
        changes = [upsert("plans", status="?"), upsert("plan_days"), upsert("plan_items")]

        assert push(anna, *changes) == ["invalid_payload", "missing_parent", "missing_parent"]

    def test_an_account_has_room_for_a_limited_number_of_rows(
        self, anna: Api, bob: Api, settings: Any
    ) -> None:
        settings.SYNC_ROW_LIMITS = {"plans": 2}
        first, second, third = (upsert("plans", str(uuid.uuid4())) for _ in range(3))
        push(anna, first)

        assert push(anna, second, third) == ["ok", "quota"]
        assert push(anna, {**first, "updated_at": NOW, "payload": payload("plans", name="B")}) == [
            "ok"
        ]
        assert push(anna, upsert("sessions")) == ["ok"]
        assert push(bob, upsert("plans")) == ["ok"]

    def test_a_bad_record_does_not_block_the_rest(self, anna: Api) -> None:
        changes = [
            upsert("plans"),
            upsert("plans", str(uuid.uuid4()), name="a\x00b"),
            {**upsert("plans", str(uuid.uuid4())), "payload": None},
            upsert("plans", str(uuid.uuid4()), health="x"),
            {**upsert("plans", str(uuid.uuid4())), "table": "body_photos"},
            upsert("plan_days", plan_id=["not", "an", "id"]),
        ]

        assert push(anna, *changes) == [
            "ok",
            "invalid_payload",
            "invalid_payload",
            "invalid_payload",
            "unknown_table",
            "invalid_payload",
        ]
        assert len(pull(anna)["changes"]) == 1

    def test_newer_wins(self, anna: Api) -> None:
        push(anna, upsert("plans", PLAN, NOW - 10, name="old"))

        assert push(anna, upsert("plans", PLAN, NOW - 5, name="new")) == ["ok"]
        assert pull(anna)["changes"][0]["payload"]["name"] == "new"

    def test_older_is_stale(self, anna: Api) -> None:
        push(anna, upsert("plans", PLAN, NOW - 5, name="new"))

        assert push(anna, upsert("plans", PLAN, NOW - 10, name="old")) == ["stale"]
        assert push(anna, delete("plans", PLAN, NOW - 10)) == ["stale"]
        assert pull(anna)["changes"][0]["payload"]["name"] == "new"

    def test_a_deleted_parent_is_missing(self, anna: Api) -> None:
        push(anna, upsert("plans"), delete("plans", PLAN, NOW - 500))

        assert push(anna, upsert("plan_days")) == ["missing_parent"]

    def test_equal_time_takes_the_later_push(self, anna: Api) -> None:
        push(anna, upsert("plans", PLAN, NOW, name="first"))
        push(anna, upsert("plans", PLAN, NOW, name="second"))

        assert pull(anna)["changes"][0]["payload"]["name"] == "second"

    def test_two_edits_of_one_record_in_a_batch(self, anna: Api) -> None:
        push(anna, upsert("plans", PLAN, NOW - 2, name="a"), upsert("plans", PLAN, NOW, name="b"))

        (record,) = pull(anna)["changes"]
        assert record["payload"]["name"] == "b"

    @pytest.mark.parametrize("ahead", [0, 365 * DAY])
    def test_a_repeated_push_changes_nothing(self, anna: Api, time: Clock, ahead: int) -> None:
        changes = [
            upsert("plans", PLAN, NOW + ahead),
            upsert("plan_days", updated_at=NOW + ahead),
        ]
        push(anna, *changes)
        before = pull(anna)
        time.now += 1000

        assert push(anna, *changes) == ["ok", "ok"]
        assert pull(anna) == before

    def test_a_repeated_delete_changes_nothing(self, anna: Api) -> None:
        push(anna, upsert("plans"))
        push(anna, delete("plans", PLAN))
        before = pull(anna)

        assert push(anna, delete("plans", PLAN)) == ["ok"]
        assert pull(anna) == before

    def test_a_clock_running_ahead_does_not_block_a_record(self, anna: Api, time: Clock) -> None:
        push(anna, upsert("plans", PLAN, NOW + 365 * DAY, name="future"))
        time.now += 1000

        assert push(anna, upsert("plans", PLAN, NOW + 1000, name="present")) == ["ok"]
        assert pull(anna)["changes"][0]["payload"]["name"] == "present"

    def test_version_grows(self, anna: Api) -> None:
        push(anna, upsert("plans", PLAN, NOW - 2, name="a"))
        push(anna, upsert("plans", PLAN, NOW, name="b"))

        assert pull(anna)["changes"][0]["version"] == 2

    def test_delete_and_undo(self, anna: Api) -> None:
        push(anna, upsert("plans", PLAN, NOW - 10))
        push(anna, delete("plans", PLAN, NOW - 5))

        (record,) = pull(anna)["changes"]
        assert (record["deleted_at"], record["payload"]) == (NOW - 5, None)

        push(anna, upsert("plans", PLAN, NOW))
        (record,) = pull(anna)["changes"]
        assert record["deleted_at"] is None
        assert record["payload"]["name"] == "Mój plan"

    def test_undo_in_the_same_millisecond(self, anna: Api) -> None:
        push(anna, upsert("plans", PLAN, NOW), delete("plans", PLAN, NOW))
        push(anna, upsert("plans", PLAN, NOW))

        assert pull(anna)["changes"][0]["deleted_at"] is None

    def test_deleting_the_unknown_is_harmless(self, anna: Api) -> None:
        assert push(anna, delete("plans", PLAN)) == ["ok"]
        assert pull(anna)["changes"] == []

    def test_deleting_a_plan_keeps_the_history(self, anna: Api) -> None:
        day = PARENT_IDS["plan_days"]
        push(anna, upsert("plans"), upsert("plan_days"), upsert("sessions", plan_day_id=day))
        push(anna, delete("plan_days", day), delete("plans", PLAN))

        assert m.Session.objects.get().plan_day_id == uuid.UUID(day)

    @pytest.mark.parametrize(
        "table", ["profile", "settings", "screen_layouts", "user_exercise_prefs"]
    )
    def test_natural_keys_have_one_id(self, anna: Api, table: str) -> None:
        assert push(anna, upsert(table)) == ["invalid_id"]

    @pytest.mark.parametrize(
        "change",
        [{"id": "x"}, {"op": "drop"}, {"updated_at": -1}, {"updated_at": 2**63}, {"extra": 1}],
    )
    def test_a_malformed_envelope_is_an_error(self, anna: Api, change: dict[str, Any]) -> None:
        response = anna.post("/sync/push", {"changes": [upsert("plans") | change]})

        assert response.status_code == 422

    def test_at_most_200_changes(self, anna: Api) -> None:
        many = [upsert("plans", str(uuid.uuid4())) for _ in range(201)]

        assert anna.post("/sync/push", {"changes": many}).status_code == 422
        assert push(anna, *many[:200]) == ["ok"] * 200

    def test_outcomes_of_two_edits_of_one_record_can_be_told_apart(self, anna: Api) -> None:
        changes = [upsert("plans"), upsert("plans", name="a\x00b")]

        body = anna.post("/sync/push", {"changes": changes}).json()

        assert [item["index"] for item in body["accepted"]] == [0]
        assert [item["index"] for item in body["rejected"]] == [1]

    def test_an_empty_push(self, anna: Api) -> None:
        assert push(anna) == []

    def test_the_number_of_queries_does_not_depend_on_the_number_of_changes(
        self, anna: Api
    ) -> None:
        def count(changes: int) -> int:
            batch = [upsert("plan_days", str(uuid.uuid4())) for _ in range(changes)]
            with CaptureQueriesContext(connection) as queries:
                push(anna, *batch)
            return len(queries)

        push(anna, upsert("plans"))
        assert count(1) == count(150)


SESSION = PARENT_IDS["sessions"]
ACTIVE = {"status": "active", "ended_at": None, "duration_s": 0}
FINISHED = {"status": "finished", "ended_at": NOW - 2000, "duration_s": 3600}


def session_on_server(api: Api) -> dict[str, Any]:
    changes = pull(api)["changes"]
    return next(change["payload"] for change in changes if change["id"] == SESSION)


@pytest.mark.django_db
class TestSessionEnd:
    """A workout ended on one phone stays ended, whatever the other phone sends later."""

    def test_a_newer_active_row_keeps_the_end(self, anna: Api) -> None:
        push(anna, upsert("sessions", SESSION, NOW - 3000, **FINISHED))

        outcome = push(anna, upsert("sessions", SESSION, NOW - 1000, note="dobrze", **ACTIVE))

        assert outcome == ["ok"]
        assert session_on_server(anna) | FINISHED == session_on_server(anna)
        assert session_on_server(anna)["note"] == "dobrze"

    def test_an_older_end_still_ends_the_workout(self, anna: Api) -> None:
        push(anna, upsert("sessions", SESSION, NOW - 1000, note="nowsza", **ACTIVE))

        outcome = push(anna, upsert("sessions", SESSION, NOW - 3000, note="starsza", **FINISHED))

        assert outcome == ["ok"]
        stored = session_on_server(anna)
        assert stored | FINISHED == stored
        assert stored["note"] == "nowsza"

    def test_the_end_reaches_the_other_phone(self, anna: Api) -> None:
        push(anna, upsert("sessions", SESSION, NOW - 1000, **ACTIVE))
        cursor = pull(anna)["cursor"]

        push(anna, upsert("sessions", SESSION, NOW - 3000, **FINISHED))

        assert [change["payload"]["status"] for change in pull(anna, cursor)["changes"]] == [
            "finished"
        ]

    def test_an_older_active_row_is_stale(self, anna: Api) -> None:
        push(anna, upsert("sessions", SESSION, NOW - 1000, **FINISHED))

        assert push(anna, upsert("sessions", SESSION, NOW - 3000, **ACTIVE)) == ["stale"]

    def test_an_older_end_does_not_replace_another_end(self, anna: Api) -> None:
        push(anna, upsert("sessions", SESSION, NOW - 1000, status="discarded"))

        assert push(anna, upsert("sessions", SESSION, NOW - 3000, **FINISHED)) == ["stale"]
        assert session_on_server(anna)["status"] == "discarded"

    def test_a_newer_end_replaces_another_end(self, anna: Api) -> None:
        push(anna, upsert("sessions", SESSION, NOW - 3000, **FINISHED))

        assert push(anna, upsert("sessions", SESSION, NOW - 1000, status="discarded")) == ["ok"]
        assert session_on_server(anna)["status"] == "discarded"

    def test_an_end_of_a_deleted_session_changes_nothing(self, anna: Api) -> None:
        push(anna, upsert("sessions", SESSION, NOW - 3000, **ACTIVE))
        push(anna, delete("sessions", SESSION, NOW - 1000))

        assert push(anna, upsert("sessions", SESSION, NOW - 2000, **FINISHED)) == ["stale"]


@pytest.mark.django_db
class TestPull:
    def test_nothing_yet(self, anna: Api) -> None:
        assert pull(anna) == {"changes": [], "cursor": None, "has_more": False}

    def test_only_what_changed_since(self, anna: Api) -> None:
        push(anna, upsert("plans"))
        cursor = pull(anna)["cursor"]
        push(anna, upsert("plan_days"))

        assert [change["table"] for change in pull(anna, cursor)["changes"]] == ["plan_days"]

    def test_pages_have_no_gaps_and_no_repeats(
        self, anna: Api, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        push(anna, upsert("plans"), upsert("sessions"))
        for index in range(7):
            push(anna, upsert("plan_days", str(uuid.uuid4()), position=index))
            push(anna, upsert("session_exercises", str(uuid.uuid4()), position=index))

        user_id = uuid.UUID(anna.user_id)
        seen: list[int] = []
        page = selectors.pull(user_id, None, limit=3)
        while True:
            assert len(page.changes) <= 3
            seen += [change["server_seq"] for change in page.changes]
            if not page.has_more:
                break
            page = selectors.pull(user_id, page.cursor, limit=3)

        assert seen == list(range(1, 17))
        assert page.cursor
        assert page.cursor.seq == 16

    def test_a_page_that_is_exactly_full_is_the_last_one(self, anna: Api) -> None:
        push(anna, *[upsert("plans", str(uuid.uuid4())) for _ in range(3)])

        assert selectors.pull(uuid.UUID(anna.user_id), None, limit=3).has_more is False

    def test_one_record_more_than_a_page_is_noticed(self, anna: Api) -> None:
        push(anna, *[upsert("plans", str(uuid.uuid4())) for _ in range(4)])

        page = selectors.pull(uuid.UUID(anna.user_id), None, limit=3)

        assert page.cursor
        assert (page.has_more, page.cursor.seq) == (True, 3)

    def test_the_number_of_queries_is_constant(self, anna: Api) -> None:
        with CaptureQueriesContext(connection) as empty:
            pull(anna)
        push(anna, *[upsert("plans", str(uuid.uuid4())) for _ in range(100)])
        with CaptureQueriesContext(connection) as full:
            pull(anna)

        assert len(full) == len(empty)

    def test_a_push_between_two_tables_is_left_for_the_next_pull(
        self, anna: Api, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        user_id = uuid.UUID(anna.user_id)
        original = selectors._rows

        def rows(table: Any, *args: Any) -> Any:
            if table.name == "plan_days":  # "plans" has been read already.
                push(anna, upsert("plans"), upsert("plan_days"))
            return list(original(table, *args))

        monkeypatch.setattr(selectors, "_rows", rows)
        first = selectors.pull(user_id, None)
        monkeypatch.undo()
        second = selectors.pull(user_id, first.cursor)

        assert (first.changes, first.cursor) == ([], None)
        assert len(second.changes) == 2

    @pytest.mark.parametrize("cursor", ["1", "x.1.0", f"{uuid.uuid4()}.-1.0", "a" * 36 + ".1.0"])
    def test_rejects_a_malformed_cursor(self, anna: Api, cursor: str) -> None:
        assert raw_pull(anna, cursor).status_code == 422

    @pytest.mark.parametrize("change", [{"seq": 99}, {"epoch": uuid.uuid4()}])
    def test_a_cursor_the_server_never_gave_out(self, anna: Api, change: dict[str, Any]) -> None:
        push(anna, upsert("plans"))
        cursor = replace(Cursor.parse(pull(anna)["cursor"]), **change)

        response = raw_pull(anna, str(cursor))

        assert response.status_code == 410
        assert response.json()["error"]["code"] == "server_restored"

    def test_after_a_restore_devices_push_everything_again(self, anna: Api) -> None:
        push(anna, upsert("plans"), upsert("sessions"))
        before = pull(anna)
        call_command("start_new_sync_epoch")
        # Another device has pushed since, so the number alone looks fine.
        push(anna, upsert("plans", str(uuid.uuid4())))

        response = raw_pull(anna, before["cursor"])

        assert response.status_code == 410
        assert response.json()["error"]["code"] == "server_restored"


@pytest.mark.django_db
class TestPurge:
    def test_reading_everything_after_a_purge_comes_to_an_end(self, anna: Api, time: Clock) -> None:
        push(anna, *[upsert("plans", str(uuid.uuid4())) for _ in range(7)], upsert("plans"))
        push(anna, delete("plans", PLAN))
        time.now += 31 * DAY
        call_command("purge_deleted")

        user_id = uuid.UUID(anna.user_id)
        page = selectors.pull(user_id, None, limit=3)
        count = len(page.changes)
        while page.has_more:
            page = selectors.pull(user_id, page.cursor, limit=3)
            count += len(page.changes)

        assert count == 7

    def test_a_purge_between_two_pages_starts_over(self, anna: Api, time: Clock) -> None:
        push(anna, *[upsert("plans", str(uuid.uuid4())) for _ in range(3)], upsert("plans"))
        first = selectors.pull(uuid.UUID(anna.user_id), None, limit=2)
        push(anna, delete("plans", PLAN))
        time.now += 31 * DAY
        call_command("purge_deleted")

        assert raw_pull(anna, str(first.cursor)).json()["error"]["code"] == "cursor_expired"

    def test_removes_old_tombstones_only(self, anna: Api, time: Clock) -> None:
        other = str(uuid.uuid4())
        push(anna, upsert("plans"), upsert("plans", other))
        push(anna, delete("plans", PLAN))
        time.now += 30 * DAY
        call_command("purge_deleted")
        assert m.Plan.objects.count() == 2

        time.now += 1
        call_command("purge_deleted")
        assert [str(plan.id) for plan in m.Plan.objects.all()] == [other]

    def test_removes_the_children_of_a_purged_parent(self, anna: Api, time: Clock) -> None:
        push(anna, upsert("plans"), upsert("plan_days"), upsert("plan_items"))
        push(anna, delete("plans", PLAN))
        time.now += 31 * DAY
        call_command("purge_deleted")

        assert not m.PlanDay.objects.exists()
        assert not m.PlanItem.objects.exists()

    def test_a_device_that_missed_the_deletion_starts_over(self, anna: Api, time: Clock) -> None:
        push(anna, upsert("plans"))
        before = pull(anna)["cursor"]
        push(anna, delete("plans", PLAN))
        after = pull(anna)["cursor"]
        time.now += 31 * DAY
        call_command("purge_deleted")

        assert raw_pull(anna, before).status_code == 410
        assert pull(anna, after)["changes"] == []
        assert pull(anna)["changes"] == []

    def test_a_purge_during_a_pull_is_noticed(
        self, anna: Api, time: Clock, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        push(anna, upsert("plans"))
        before = pull(anna)
        push(anna, delete("plans", PLAN))
        time.now += 31 * DAY
        original = selectors._rows

        def rows(table: Any, *args: Any) -> Any:
            if table.name == "plans":
                call_command("purge_deleted")
            return original(table, *args)

        monkeypatch.setattr(selectors, "_rows", rows)
        response = raw_pull(anna, before["cursor"])

        assert response.status_code == 410
        assert response.json()["error"]["code"] == "cursor_expired"


@pytest.mark.django_db
class TestIsolation:
    def test_nobody_sees_the_data_of_others(self, anna: Api, bob: Api) -> None:
        push(anna, upsert("plans", name="anna"))
        # Bob needs data too: with an empty counter nothing would be visible anyway.
        push(bob, *[upsert("plans", str(uuid.uuid4()), name="bob") for _ in range(3)])

        for api, names in ((anna, ["anna"]), (bob, ["bob"] * 3)):
            assert [item["payload"]["name"] for item in pull(api)["changes"]] == names

    def test_the_same_id_is_a_different_record(self, anna: Api, bob: Api) -> None:
        push(anna, upsert("plans", PLAN, NOW - 1, name="anna"))

        assert push(bob, upsert("plans", PLAN, NOW - 9, name="bob")) == ["ok"]
        assert push(bob, delete("plans", PLAN, NOW)) == ["ok"]
        assert pull(anna)["changes"][0]["payload"]["name"] == "anna"

    def test_nothing_can_be_attached_to_a_foreign_parent(self, anna: Api, bob: Api) -> None:
        push(anna, upsert("plans"))

        assert push(bob, upsert("plan_days")) == ["missing_parent"]

    def test_natural_ids_of_others_do_not_fit(self, anna: Api, bob: Api) -> None:
        for table in ("profile", "settings"):
            assert push(bob, upsert(table, natural_id(table, anna.user_id))) == ["invalid_id"]

    def test_purging_one_person_leaves_the_others(self, anna: Api, bob: Api, time: Clock) -> None:
        for api in (anna, bob):
            push(api, upsert("plans"))
        push(anna, delete("plans", PLAN))
        time.now += 31 * DAY
        call_command("purge_deleted")

        assert len(pull(bob)["changes"]) == 1
        assert SyncState.objects.get(user_id=bob.user_id).purged_seq == 0

    def test_deleting_an_account_removes_every_row_of_that_person_only(
        self, anna: Api, bob: Api
    ) -> None:
        for api in (anna, bob):
            push(api, *[upsert(t.name, natural_id(t.name, api.user_id)) for t in TABLES])

        assert anna.delete("/account").status_code == 204
        connection.check_constraints()

        for table in TABLES:
            owners = table.model._default_manager.values_list("user_id", flat=True)
            assert [str(owner) for owner in owners] == [bob.user_id], table.name


def a_plan(name: str) -> Change:
    return Change("plans", uuid.uuid4(), "upsert", NOW, payload("plans", name=name))


@pytest.mark.django_db(transaction=True)
class TestConcurrency:
    """Two real connections. Numbers have to become visible in the order they were given."""

    @pytest.fixture
    def user_id(self) -> uuid.UUID:
        return User.objects.create(apple_sub="concurrent").id

    def run(self, action: Any) -> tuple[threading.Thread, list[Any]]:
        results: list[Any] = []

        def target() -> None:
            try:
                results.append(action())
            except Exception as error:  # noqa: BLE001, RUF100
                results.append(error)
            finally:
                connection.close()

        thread = threading.Thread(target=target)
        thread.start()
        return thread, results

    def test_a_push_waits_for_the_one_before_it(self, user_id: uuid.UUID) -> None:
        with transaction.atomic():
            services.push(user_id, [a_plan("first")])
            thread, results = self.run(lambda: services.push(user_id, [a_plan("second")]))
            thread.join(timeout=0.5)
            assert thread.is_alive(), "the second push did not wait for the first one to commit"
        thread.join(timeout=5)

        assert results == [[None]]
        page = selectors.pull(user_id, None)
        assert [item["payload"]["name"] for item in page.changes] == ["first", "second"]

    def test_parallel_pushes_never_share_a_number(self, user_id: uuid.UUID) -> None:
        runs = [
            self.run(lambda: services.push(user_id, [a_plan("x") for _ in range(20)]))
            for _ in range(6)
        ]
        for thread, _ in runs:
            thread.join(timeout=20)

        assert all(results == [[None] * 20] for _, results in runs)
        page = selectors.pull(user_id, None)
        assert [item["server_seq"] for item in page.changes] == list(range(1, 121))

    def test_a_push_cannot_outlive_the_account(self, user_id: uuid.UUID) -> None:
        with transaction.atomic():
            delete_account(Auth(user_id, uuid.uuid4()))
            thread, results = self.run(lambda: services.push(user_id, [a_plan("late")]))
            thread.join(timeout=0.5)
            assert thread.is_alive()
        thread.join(timeout=5)

        assert isinstance(results[0], UnauthorizedError)
        assert not m.Plan.objects.exists()
