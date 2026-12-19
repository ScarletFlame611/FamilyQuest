import re
from datetime import timedelta
from email import message_from_bytes, policy
from pathlib import Path

import pytest
from httpx import AsyncClient
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker

from app.core.clock import now_utc
from app.core.config import get_settings
from app.modules.jobs.models import Job
from app.modules.users.models import PasswordReset
from app.seed import MAMA_EMAIL, DemoFamily
from app.worker import process_one
from tests.api import adult_tokens
from tests.factories import MAMA_PASSWORD

pytestmark = [pytest.mark.anyio, pytest.mark.us37]

LEASE = timedelta(seconds=30)
NEW_PASSWORD = "novyi-parol-mamy"


@pytest.fixture
def mail_dir(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    monkeypatch.setattr(get_settings(), "mail_dir", str(tmp_path))
    return tmp_path


async def run_worker(engine: AsyncEngine) -> bool:
    return await process_one(async_sessionmaker(engine, expire_on_commit=False), LEASE)


async def request_reset(client: AsyncClient, email: str = MAMA_EMAIL) -> None:
    response = await client.post("/api/auth/password-reset", json={"email": email})
    assert response.status_code == 202, response.text


def letters(mail_dir: Path) -> list[str]:
    return [
        message_from_bytes(path.read_bytes(), policy=policy.default).get_content()
        for path in sorted(mail_dir.glob("*.eml"))
    ]


def link_token(letter: str) -> str:
    found = re.search(r"/reset/(\S+)", letter)
    assert found, letter
    return found.group(1)


async def login_status(client: AsyncClient, password: str) -> int:
    response = await client.post(
        "/api/auth/login", json={"email": MAMA_EMAIL, "password": password}
    )
    return response.status_code


async def test_link_from_letter_changes_password_once(
    client: AsyncClient, demo: DemoFamily, engine: AsyncEngine, mail_dir: Path
):
    await request_reset(client)
    # Письмо формирует воркер, а не запрос API
    assert letters(mail_dir) == []
    assert await run_worker(engine)
    [letter] = letters(mail_dir)
    token = link_token(letter)

    assert (await client.get(f"/api/auth/password-reset/{token}")).status_code == 200
    changed = await client.post(
        f"/api/auth/password-reset/{token}", json={"password": NEW_PASSWORD}
    )
    assert changed.status_code == 204, changed.text
    assert await login_status(client, MAMA_PASSWORD) == 401
    assert await login_status(client, NEW_PASSWORD) == 200

    again = await client.post(
        f"/api/auth/password-reset/{token}", json={"password": "ещё-один-пароль"}
    )
    assert again.status_code == 409
    assert await login_status(client, NEW_PASSWORD) == 200


async def test_unknown_email_gets_same_answer_and_no_letter(
    client: AsyncClient, demo: DemoFamily, engine: AsyncEngine, mail_dir: Path
):
    await request_reset(client, "nobody@example.org")
    assert not await run_worker(engine)
    assert letters(mail_dir) == []


async def test_repeat_request_within_minute_sends_one_letter(
    client: AsyncClient, demo: DemoFamily, engine: AsyncEngine, mail_dir: Path
):
    await request_reset(client)
    await request_reset(client, MAMA_EMAIL.upper())
    assert await run_worker(engine)
    assert not await run_worker(engine)
    assert len(letters(mail_dir)) == 1


async def test_token_is_stored_only_as_hash(
    client: AsyncClient,
    session: AsyncSession,
    demo: DemoFamily,
    engine: AsyncEngine,
    mail_dir: Path,
):
    await request_reset(client)
    assert await run_worker(engine)
    token = link_token(letters(mail_dir)[0])
    stored = [r.token_hash for r in await session.scalars(select(PasswordReset))]
    payloads = [str(j.payload) for j in await session.scalars(select(Job))]
    assert token not in stored
    assert all(token not in payload for payload in payloads)


async def test_expired_link_is_rejected(
    client: AsyncClient,
    session: AsyncSession,
    demo: DemoFamily,
    engine: AsyncEngine,
    mail_dir: Path,
):
    await request_reset(client)
    assert await run_worker(engine)
    token = link_token(letters(mail_dir)[0])
    await session.execute(update(PasswordReset).values(expires_at=now_utc() - timedelta(minutes=1)))
    await session.commit()

    response = await client.post(
        f"/api/auth/password-reset/{token}", json={"password": NEW_PASSWORD}
    )
    assert response.status_code == 409
    assert await login_status(client, MAMA_PASSWORD) == 200


async def test_using_one_link_cancels_other_links(
    client: AsyncClient,
    session: AsyncSession,
    demo: DemoFamily,
    engine: AsyncEngine,
    mail_dir: Path,
):
    await request_reset(client)
    # Первую просьбу сдвигаем в прошлое, чтобы вторая не попала под ограничение на повтор
    await session.execute(update(PasswordReset).values(created_at=now_utc() - timedelta(minutes=5)))
    await session.commit()
    await request_reset(client)
    assert await run_worker(engine)
    assert await run_worker(engine)
    first, second = (link_token(letter) for letter in letters(mail_dir))

    used = await client.post(f"/api/auth/password-reset/{first}", json={"password": NEW_PASSWORD})
    assert used.status_code == 204
    other = await client.post(
        f"/api/auth/password-reset/{second}", json={"password": "другой-пароль"}
    )
    assert other.status_code == 409


async def test_new_password_ends_old_sessions(
    client: AsyncClient, demo: DemoFamily, engine: AsyncEngine, mail_dir: Path
):
    old = await adult_tokens(client)
    await request_reset(client)
    assert await run_worker(engine)
    token = link_token(letters(mail_dir)[0])
    await client.post(f"/api/auth/password-reset/{token}", json={"password": NEW_PASSWORD})

    refreshed = await client.post("/api/auth/refresh", json={"refresh_token": old["refresh_token"]})
    assert refreshed.status_code == 401


async def test_unknown_link_is_not_found(client: AsyncClient, demo: DemoFamily):
    response = await client.get("/api/auth/password-reset/" + "x" * 43)
    assert response.status_code == 404
