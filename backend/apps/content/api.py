from typing import Annotated

from django.http import HttpRequest, JsonResponse
from ninja import Query, Router

from apps.accounts.auth import signed_in
from apps.common.responses import errors
from apps.common.throttling import UserThrottle
from apps.content import selectors
from apps.content.schemas import ExercisesOut, MetaOut, ProgramsOut

router = Router(tags=["content"], auth=signed_in)
limit = UserThrottle("content", "240/m")
Since = Annotated[int, Query(ge=0, le=2_147_483_647)]


@router.get(
    "/meta",
    response={200: MetaOut, **errors(401, 429)},
    operation_id="getContentMeta",
    throttle=limit,
)
def meta(request: HttpRequest) -> dict[str, int]:
    return selectors.versions()


@router.get(
    "/exercises",
    response={200: ExercisesOut, **errors(401, 422, 429)},
    operation_id="getExercises",
    throttle=limit,
)
def exercises(request: HttpRequest, since_version: Since = 0) -> JsonResponse:
    return JsonResponse(selectors.changed_since("exercises", since_version))


@router.get(
    "/programs",
    response={200: ProgramsOut, **errors(401, 422, 429)},
    operation_id="getPrograms",
    throttle=limit,
)
def programs(request: HttpRequest, since_version: Since = 0) -> JsonResponse:
    return JsonResponse(selectors.changed_since("programs", since_version))
