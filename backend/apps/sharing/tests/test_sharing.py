from datetime import timedelta
from typing import Any

import pytest
from django.utils import timezone

from apps.sharing import services
from apps.sharing.models import SharedPlan
from conftest import Api

pytestmark = pytest.mark.django_db

ITEM = {"base_key": "pulldown", "name": "Ściąganie", "set_type": "weight_reps", "sets": 3}
SNAPSHOT: dict[str, Any] = {
    "name": "Mój plan",
    "days": [{"name": "Góra", "weekdays": [1, 3], "items": [ITEM]}],
}


def share(api: Api, snapshot: Any = SNAPSHOT) -> Any:
    return api.post("/plans/share", {"plan_snapshot": snapshot})


def test_anyone_with_the_link_sees_the_plan_and_nothing_else(anna: Api, anonymous: Api) -> None:
    created = share(anna)
    assert created.status_code == 201

    response = anonymous.get(f"/plans/share/{created.json()['token']}")

    assert set(response.json()) == {"plan_snapshot", "expires_at"}
    assert response.json()["plan_snapshot"]["days"][0]["items"][0]["name"] == "Ściąganie"
    assert anna.user_id.encode() not in response.content
    assert SharedPlan.objects.get().opens == 1


def test_the_url_opens_the_plan_in_the_app(anna: Api, anonymous: Api) -> None:
    created = share(anna).json()
    page = anonymous.client.get(created["url"])

    assert created["url"].endswith(f"/p/{created['token']}")
    assert page.status_code == 200
    assert f"forma://plan/share/{created['token']}".encode() in page.content
    assert page["Referrer-Policy"] == "no-referrer"
    assert "noindex" in page["X-Robots-Tag"]


def test_the_page_tells_nothing_about_the_plan(anna: Api, anonymous: Api) -> None:
    token = share(anna).json()["token"]
    page = anonymous.client.get(f"/p/{token}")

    assert "Mój plan".encode() not in page.content
    assert SharedPlan.objects.get().opens == 0


@pytest.mark.parametrize("path", ["/p/short", "/p/" + "x" * 23, "/p/" + "<" * 22])
def test_the_page_needs_a_token(anonymous: Api, path: str) -> None:
    assert anonymous.client.get(path).status_code == 404


def test_the_page_is_only_read(anonymous: Api) -> None:
    assert anonymous.client.post("/p/" + "x" * 22).status_code == 405


def test_the_token_has_128_bits(anna: Api) -> None:
    assert len(share(anna).json()["token"]) == 22


@pytest.mark.parametrize(
    "snapshot",
    [
        {**SNAPSHOT, "history": []},
        {**SNAPSHOT, "days": []},
        {**SNAPSHOT, "days": [{**SNAPSHOT["days"][0], "user_id": "x"}]},
        {**SNAPSHOT, "days": [{**SNAPSHOT["days"][0], "items": [{**ITEM, "note": "x"}]}]},
        {**SNAPSHOT, "name": "a\x00b"},
    ],
)
def test_only_known_fields_are_shared(anna: Api, snapshot: Any) -> None:
    assert share(anna, snapshot).status_code == 422


def test_only_the_owner_can_revoke(anna: Api, bob: Api, anonymous: Api) -> None:
    path = f"/plans/share/{share(anna).json()['token']}"

    assert bob.delete(path).status_code == 404
    assert anonymous.delete(path).status_code == 401
    assert anonymous.get(path).status_code == 200
    assert anna.delete(path).status_code == 204
    assert anonymous.get(path).status_code == 404


def test_expired(anna: Api, anonymous: Api) -> None:
    path = f"/plans/share/{share(anna).json()['token']}"
    SharedPlan.objects.update(expires_at=timezone.now())

    assert anonymous.get(path).status_code == 404
    services.forget_expired()
    assert not SharedPlan.objects.exists()


def test_links_still_valid_are_not_forgotten(anna: Api) -> None:
    share(anna)
    services.forget_expired()

    assert SharedPlan.objects.get().expires_at > timezone.now() + timedelta(days=89)


@pytest.mark.parametrize("token", ["x", "x" * 22, "%00" * 22])
def test_unknown_tokens(anonymous: Api, token: str) -> None:
    assert anonymous.get(f"/plans/share/{token}").status_code in {404, 422}


def test_a_limit_of_active_links(anna: Api, bob: Api, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(services, "MAX_ACTIVE", 1)
    share(anna)

    assert share(anna).json()["error"]["code"] == "too_many_shared_plans"
    assert share(bob).status_code == 201


def test_links_disappear_with_the_account(anna: Api, anonymous: Api) -> None:
    path = f"/plans/share/{share(anna).json()['token']}"
    anna.delete("/account")

    assert anonymous.get(path).status_code == 404
