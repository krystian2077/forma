from http import HTTPStatus


class ApiError(Exception):
    """An expected failure with a stable code the app can react to."""

    def __init__(self, status: HTTPStatus, code: str, message: str) -> None:
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message


class UnauthorizedError(ApiError):
    def __init__(self, code: str = "unauthorized", message: str = "Sign in again.") -> None:
        super().__init__(HTTPStatus.UNAUTHORIZED, code, message)


class NotFoundError(ApiError):
    def __init__(self) -> None:
        super().__init__(HTTPStatus.NOT_FOUND, "not_found", "There is nothing here.")
