from http import HTTPStatus

from django.http import HttpRequest
from ninja import Router, Status

from apps.accounts import selectors, services
from apps.accounts.auth import signed_in
from apps.accounts.schemas import AppleSignInIn, RefreshIn, SignInOut, TokensOut, UserOut
from apps.common.auth import auth_of
from apps.common.responses import errors
from apps.common.throttling import AuthThrottle, UserThrottle

router = Router(tags=["account"])
# Per address, and many people share one (gym wifi, carrier NAT). Separate, so a burst of
# sign-ins never blocks the refreshes of phones already signed in.
sign_in_limit = AuthThrottle("sign-in", "30/m")
refresh_limit = AuthThrottle("refresh", "60/m")
user_limit = UserThrottle("account", "120/m")


@router.post(
    "/auth/apple",
    response={200: SignInOut, **errors(400, 401, 413, 422, 429, 503)},
    operation_id="signInWithApple",
    throttle=sign_in_limit,
)
def sign_in_with_apple(request: HttpRequest, body: AppleSignInIn) -> SignInOut:
    result = services.sign_in_with_apple(services.AppleCredential(**body.model_dump()))
    return SignInOut(
        access=result.tokens.access,
        refresh=result.tokens.refresh,
        user=UserOut.from_orm(result.user),
        is_new=result.is_new,
    )


@router.post(
    "/auth/refresh",
    response={200: TokensOut, **errors(400, 401, 413, 422, 429)},
    operation_id="refreshTokens",
    throttle=refresh_limit,
)
def refresh(request: HttpRequest, body: RefreshIn) -> services.Tokens:
    return services.refresh(body.refresh)


@router.post(
    "/auth/logout",
    response={204: None, **errors(401, 429)},
    operation_id="signOut",
    auth=signed_in,
    throttle=user_limit,
)
def sign_out(request: HttpRequest) -> Status[None]:
    services.sign_out(auth_of(request))
    return Status(HTTPStatus.NO_CONTENT, None)


@router.get(
    "/me",
    response={200: UserOut, **errors(401, 429)},
    operation_id="getMe",
    auth=signed_in,
    throttle=user_limit,
)
def me(request: HttpRequest) -> object:
    return selectors.get_profile(auth_of(request))


@router.delete(
    "/account",
    response={204: None, **errors(401, 429)},
    operation_id="deleteAccount",
    auth=signed_in,
    throttle=user_limit,
)
def delete_account(request: HttpRequest) -> Status[None]:
    services.delete_account(auth_of(request))
    return Status(HTTPStatus.NO_CONTENT, None)
