import uuid
from dataclasses import asdict
from typing import Annotated

from django.http import HttpRequest, JsonResponse
from ninja import Query, Router

from apps.accounts.auth import signed_in
from apps.common.auth import auth_of
from apps.common.responses import errors
from apps.common.throttling import UserThrottle
from apps.sync import selectors, services
from apps.sync.changes import Change
from apps.sync.schemas import ChangeRef, PullOut, PushIn, PushOut, RejectedChange

router = Router(tags=["sync"], auth=signed_in)
limit = UserThrottle("240/m")


@router.post(
    "/push",
    response={200: PushOut, **errors(400, 401, 413, 422, 429)},
    operation_id="pushChanges",
    throttle=limit,
)
def push(request: HttpRequest, body: PushIn) -> PushOut:
    changes = [Change(**item.model_dump()) for item in body.changes]
    outcomes = services.push(auth_of(request).user_id, changes)
    result = PushOut(accepted=[], rejected=[])
    for change, code in zip(changes, outcomes, strict=True):
        if code is None:
            result.accepted.append(ChangeRef(table=change.table, id=change.id))
        else:
            result.rejected.append(RejectedChange(table=change.table, id=change.id, code=code))
    return result


@router.get(
    "/pull",
    response={200: PullOut, **errors(401, 410, 422, 429)},
    operation_id="pullChanges",
    throttle=limit,
)
def pull(
    request: HttpRequest,
    since: Annotated[int, Query(ge=0, le=2**53)] = 0,
    epoch: uuid.UUID | None = None,
) -> JsonResponse:
    # Sent as stored: a schema tightened later must not make old rows unreadable.
    page = selectors.pull(auth_of(request).user_id, selectors.Cursor(since, epoch))
    return JsonResponse(asdict(page))
