"""Signs in, synchronizes two devices and deletes the account on a live server with a fake Apple.

Usage: uv run python scripts/e2e.py [COMMAND...]

With a command, the command is run against the server instead of the built-in scenario.
PostgreSQL has to run; the database forma_e2e is recreated.
"""

import base64
import hashlib
import json
import os
import subprocess
import sys
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlsplit, urlunsplit

import httpx
import jwt
import psycopg
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec, rsa
from jwt.algorithms import RSAAlgorithm
from psycopg import sql

BACKEND = Path(__file__).parents[1]
APPLE_PORT, API_PORT = 8765, 8766
DATABASE = os.environ.get("DATABASE_URL", "postgres://forma:forma@127.0.0.1:5434/forma")
KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
CLIENT_KEY = ec.generate_private_key(ec.SECP256R1())
REVOKED: list[str] = []


def identity_token(nonce: str | None = None, sub: str = "e2e-user") -> str:
    now = int(time.time())
    claims: dict[str, Any] = {
        "iss": "https://appleid.apple.com",
        "aud": "pl.krystianpotaczek.forma",
        "sub": sub,
        "iat": now,
        "exp": now + 600,
    }
    if nonce:
        claims["nonce"] = hashlib.sha256(nonce.encode()).hexdigest()
    return jwt.encode(claims, KEY, "RS256", headers={"kid": "e2e"})


class FakeApple(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        url = urlsplit(self.path)
        # These are not Apple: they let a test command sign in, get a plan and break the server.
        if url.path == "/identity":
            query = parse_qs(url.query)
            sub = query.get("sub", ["e2e-user"])[0]
            self._send(identity_token(query["nonce"][0], sub).encode())
            return
        if url.path == "/control/seed":
            seed_plan(parse_qs(url.query)["user"][0])
            self._answer(None)
            return
        if url.path == "/control/restore-empty":
            restore_empty_backup()
            self._answer(None)
            return
        key = {**json.loads(RSAAlgorithm.to_jwk(KEY.public_key())), "kid": "e2e"}
        self._answer({"keys": [key]})

    def do_POST(self) -> None:
        raw = self.rfile.read(int(self.headers["Content-Length"])).decode()
        form = {name: values[0] for name, values in parse_qs(raw).items()}
        jwt.decode(
            form["client_secret"],
            CLIENT_KEY.public_key(),
            algorithms=["ES256"],
            audience="https://appleid.apple.com",
        )
        if self.path == "/auth/revoke":
            REVOKED.append(form["token"])
            self._answer(None)
        else:
            # The code of a test command names the person, the way a real code belongs to one.
            code = form["code"]
            sub = "e2e-user" if code == "code" else code
            self._answer({"refresh_token": "apple-refresh", "id_token": identity_token(sub=sub)})

    def _answer(self, body: Any) -> None:
        self._send(json.dumps(body).encode() if body else b"")

    def _send(self, data: bytes) -> None:
        self.send_response(200)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *_args: Any) -> None:
        pass


def e2e_database() -> str:
    return urlunsplit(urlsplit(DATABASE)._replace(path="/forma_e2e"))


def restore_empty_backup() -> None:
    """The server as it was before the first push, the way the restore instructions leave it."""
    with psycopg.connect(e2e_database(), autocommit=True) as connection:
        connection.execute("TRUNCATE plans, sessions, supplements CASCADE")
        for table in ("settings", "records", "badges", "recipes", "exercises", "proposals"):
            connection.execute(sql.SQL("TRUNCATE {}").format(sql.Identifier(table)))
        connection.execute("UPDATE sync_syncstate SET last_seq = 0")
    manage("start_new_sync_epoch")


def seed_plan(user_id: str) -> None:
    manage(
        "seed_user_plan", "--user-id", user_id, "--file", "../content/seed/example_5day_plan.json"
    )


def manage(*command: str) -> None:
    subprocess.run(
        [sys.executable, "manage.py", *command],
        cwd=BACKEND,
        env={
            **os.environ,
            "DATABASE_URL": e2e_database(),
            "DJANGO_SETTINGS_MODULE": "config.settings.dev",
        },
        check=True,
    )


def recreate_database() -> str:
    target = e2e_database()
    with psycopg.connect(DATABASE, autocommit=True) as connection:
        connection.execute("DROP DATABASE IF EXISTS forma_e2e")
        connection.execute("CREATE DATABASE forma_e2e")
    return target


class Device:
    def __init__(self) -> None:
        nonce = uuid.uuid4().hex
        body = {
            "identity_token": identity_token(nonce),
            "authorization_code": "code",
            "nonce": nonce,
        }
        signed_in = call("POST", "/auth/apple", json=body)
        self.user_id = signed_in["user"]["id"]
        self.refresh_token = signed_in["refresh"]
        self.headers = {"Authorization": f"Bearer {signed_in['access']}"}

    def push(self, op: str, name: str, updated_at: int) -> Any:
        payload = {"created_at": 1, "name": name, "source": "own", "status": "active"}
        change = {"table": "plans", "id": PLAN, "op": op, "updated_at": updated_at}
        if op == "upsert":
            change["payload"] = payload
        return call("POST", "/sync/push", headers=self.headers, json={"changes": [change]})

    def pull(self) -> Any:
        return call("GET", "/sync/pull", headers=self.headers)["changes"]


PLAN = str(uuid.uuid4())


def call(method: str, path: str, status: int = 200, **options: Any) -> Any:
    response = httpx.request(method, f"http://127.0.0.1:{API_PORT}/api/v1{path}", **options)
    expect(response.status_code == status, f"{method} {path}: {response.status_code}")
    return response.json() if response.content else None


def expect(condition: bool, message: str) -> None:
    if not condition:
        raise SystemExit(f"FAILED: {message}")


def scenario() -> None:
    phone, tablet = Device(), Device()
    expect(phone.user_id == tablet.user_id, "one person has one account")

    expect(len(phone.push("upsert", "From the phone", 1000)["accepted"]) == 1, "push")
    expect(tablet.pull()[0]["payload"]["name"] == "From the phone", "the tablet sees the plan")

    tablet.push("upsert", "From the tablet", 2000)
    stale = phone.push("upsert", "Late", 1500)["rejected"]
    expect(stale[0]["code"] == "stale", "the older edit loses")
    expect(phone.pull()[0]["payload"]["name"] == "From the tablet", "the newer edit wins")

    phone.push("delete", "", 3000)
    expect(tablet.pull()[0]["deleted_at"] == 3000, "the deletion arrives")

    renewed = call("POST", "/auth/refresh", json={"refresh": phone.refresh_token})
    phone.headers = {"Authorization": f"Bearer {renewed['access']}"}
    call("DELETE", "/account", status=204, headers=phone.headers)
    call("GET", "/me", status=401, headers=tablet.headers)
    expect(REVOKED == ["apple-refresh"], "access is revoked at Apple")


def main() -> None:
    key = CLIENT_KEY.private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption(),
    )
    env = {
        **os.environ,
        "DJANGO_SETTINGS_MODULE": "config.settings.dev",
        "DATABASE_URL": recreate_database(),
        "APPLE_BASE_URL": f"http://127.0.0.1:{APPLE_PORT}",
        "APPLE_TEAM_ID": "TEAM123456",
        "APPLE_KEY_ID": "KEY1234567",
        "APPLE_PRIVATE_KEY_BASE64": base64.b64encode(key).decode(),
    }
    manage = [sys.executable, "manage.py"]
    commands = (
        ["migrate", "--verbosity=0"],
        ["createcachetable"],
        ["import_exercises", "../content/exercises"],
        ["load_programs", "../content/programs"],
    )
    for command in commands:
        subprocess.run([*manage, *command], cwd=BACKEND, env=env, check=True)
    apple = HTTPServer(("127.0.0.1", APPLE_PORT), FakeApple)
    threading.Thread(target=apple.serve_forever, daemon=True).start()
    server = subprocess.Popen(
        [*manage, "runserver", "--noreload", f"127.0.0.1:{API_PORT}"],
        cwd=BACKEND,
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        wait_until_ready()
        run(sys.argv[1:]) if sys.argv[1:] else scenario()
    finally:
        server.terminate()
        server.wait()
    sys.stdout.write("End-to-end scenario passed\n")


def run(command: list[str]) -> None:
    env = {
        **os.environ,
        "FORMA_E2E_API": f"http://127.0.0.1:{API_PORT}",
        "FORMA_E2E_APPLE": f"http://127.0.0.1:{APPLE_PORT}",
    }
    # On Windows pnpm is a script, which only the shell can start.
    subprocess.run(command, env=env, check=True, shell=os.name == "nt", cwd=BACKEND.parent)


def wait_until_ready() -> None:
    for _ in range(100):
        try:
            call("GET", "/health")
            return
        except httpx.TransportError:
            time.sleep(0.1)
    raise SystemExit("FAILED: the server did not start")


if __name__ == "__main__":
    main()
