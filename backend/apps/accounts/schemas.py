import uuid
from datetime import datetime
from typing import Annotated

from ninja import Schema
from pydantic import Field

from apps.common.fields import Text
from apps.common.schemas import StrictSchema

Token = Annotated[str, Field(min_length=1, max_length=8192)]


class AppleSignInIn(StrictSchema):
    identity_token: Token
    authorization_code: Token
    nonce: Annotated[Text, Field(min_length=16, max_length=255)]
    full_name: Annotated[Text, Field(max_length=100)] = ""
    device_name: Annotated[Text, Field(max_length=100)] = ""


class RefreshIn(StrictSchema):
    refresh: Token


class TokensOut(Schema):
    access: str
    refresh: str


class UserOut(Schema):
    id: uuid.UUID
    display_name: str
    email_relay: str
    created_at: datetime


class SignInOut(TokensOut):
    user: UserOut
    is_new: bool
