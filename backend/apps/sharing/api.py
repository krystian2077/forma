from http import HTTPStatus
from typing import Annotated

from django.http import HttpRequest
from django.urls import reverse
from ninja import Path, Router, Status

from apps.accounts.auth import signed_in
from apps.common.auth import auth_of
from apps.common.responses import errors
from apps.common.throttling import PublicThrottle, UserThrottle
from apps.sharing import services
from apps.sharing.schemas import SharedPlanOut, ShareIn, ShareOut

router = Router(tags=["sharing"])
Token = Annotated[str, Path(pattern=r"^[A-Za-z0-9_-]{22}$")]


@router.post(
    "/share",
    response={201: ShareOut, **errors(400, 401, 409, 413, 422, 429)},
    operation_id="sharePlan",
    auth=signed_in,
    throttle=UserThrottle("sharing", "60/m"),
)
def share(request: HttpRequest, body: ShareIn) -> Status[ShareOut]:
    plan = services.share_plan(auth_of(request).user_id, body.plan_snapshot.model_dump())
    url = request.build_absolute_uri(reverse("shared-plan", args=[plan.token]))
    return Status(
        HTTPStatus.CREATED, ShareOut(token=plan.token, url=url, expires_at=plan.expires_at)
    )


@router.get(
    "/share/{token}",
    response={200: SharedPlanOut, **errors(404, 422, 429)},
    operation_id="getSharedPlan",
    throttle=PublicThrottle("60/m"),
)
def get_shared(request: HttpRequest, token: Token) -> object:
    return services.open_shared(token)


@router.delete(
    "/share/{token}",
    response={204: None, **errors(401, 404, 422, 429)},
    operation_id="revokeSharedPlan",
    auth=signed_in,
    throttle=UserThrottle("sharing", "60/m"),
)
def revoke(request: HttpRequest, token: Token) -> Status[None]:
    services.revoke(auth_of(request).user_id, token)
    return Status(HTTPStatus.NO_CONTENT, None)
