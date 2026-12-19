import uuid
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from datetime import datetime, timedelta

from argon2 import PasswordHasher
from sqlalchemy import delete, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.clock import now_utc
from app.core.config import get_settings
from app.core.errors import (
    ConflictError,
    DomainError,
    InvalidInputError,
    NotFoundError,
    TooManyAttemptsError,
    UnauthorizedError,
)
from app.core.mail import deliver
from app.core.security import (
    AccessClaims,
    create_access_token,
    hash_refresh_token,
    hash_secret,
    new_refresh_token,
    verify_secret,
)
from app.modules.families import service as families
from app.modules.families.enums import MemberRole
from app.modules.jobs import service as jobs
from app.modules.jobs.enums import JobKind
from app.modules.users.models import PasswordReset, RefreshToken, User

MAX_FAILED_LOGINS = 10
LOGIN_LOCK = timedelta(minutes=15)
# Хеш считается и для несуществующей почты, чтобы по времени ответа
# нельзя было узнать, зарегистрирована ли она
_DUMMY_HASH = PasswordHasher().hash("no-such-user")


class InvalidCredentialsError(UnauthorizedError):
    pass


class LoginLockedError(TooManyAttemptsError):
    pass


class InvalidRefreshTokenError(UnauthorizedError):
    pass


class WrongPasswordError(InvalidInputError):
    pass


class EmailTakenError(ConflictError):
    pass


class ResetLinkNotFoundError(NotFoundError):
    pass


class ResetLinkUnavailableError(ConflictError):
    pass


@dataclass(frozen=True)
class TokenPair:
    access_token: str
    refresh_token: str


async def create_user(session: AsyncSession, email: str, password: str, name: str) -> uuid.UUID:
    """Создаёт взрослый аккаунт и возвращает его идентификатор."""
    user = User(
        email=email.strip(), password_hash=await hash_secret(password), name=name, failed_logins=0
    )
    session.add(user)
    await session.flush()
    return user.id


async def register(
    session: AsyncSession, email: str, password: str, name: str, avatar: str, family_name: str
) -> TokenPair:
    """Создаёт аккаунт, новую семью с этим взрослым и сразу выдаёт токены."""
    try:
        # Точка сохранения: одновременная регистрация той же почты упирается
        # в уникальный индекс и должна дать понятную ошибку, а не 500
        async with session.begin_nested():
            user_id = await create_user(session, email, password, name)
    except IntegrityError as error:
        if "uq_users_email_lower" not in str(error.orig):
            raise
        raise EmailTakenError("Эта почта уже зарегистрирована") from None
    family_id = await families.create_family(session, family_name, "Europe/Moscow")
    member_id = await families.add_adult(session, family_id, user_id, name, avatar)
    return await issue_tokens(session, member_id, family_id, MemberRole.ADULT)


async def accept_invite(
    session: AsyncSession, token: str, email: str, password: str, name: str, avatar: str
) -> TokenPair:
    """Создаёт аккаунт по приглашению, добавляет взрослого в семью пригласившего и выдаёт токены."""
    # Ссылку проверяем до создания аккаунта, чтобы не хешировать пароль впустую
    await families.get_invite(session, token)
    try:
        async with session.begin_nested():
            user_id = await create_user(session, email, password, name)
    except IntegrityError as error:
        if "uq_users_email_lower" not in str(error.orig):
            raise
        raise EmailTakenError("Эта почта уже зарегистрирована") from None
    membership = await families.join_by_invite(session, token, user_id, name, avatar)
    return await issue_tokens(session, membership.member_id, membership.family_id, MemberRole.ADULT)


async def find_user_id_by_email(session: AsyncSession, email: str) -> uuid.UUID | None:
    """Ищет аккаунт по почте без учёта регистра."""
    return await session.scalar(
        select(User.id).where(func.lower(User.email) == email.strip().lower())
    )


async def delete_users(session: AsyncSession, user_ids: list[uuid.UUID]) -> None:
    """Удаляет аккаунты вместе с их участием в семьях."""
    await session.execute(delete(User).where(User.id.in_(user_ids)))


async def issue_tokens(
    session: AsyncSession,
    member_id: uuid.UUID,
    family_id: uuid.UUID,
    role: MemberRole,
    child_session_id: uuid.UUID | None = None,
) -> TokenPair:
    """Выдаёт access-токен и сохраняет хеш нового refresh-токена."""
    refresh = new_refresh_token()
    session.add(
        RefreshToken(
            token_hash=hash_refresh_token(refresh),
            member_id=member_id,
            family_id=family_id,
            role=role,
            child_session_id=child_session_id,
            expires_at=now_utc() + timedelta(days=get_settings().refresh_token_ttl_days),
        )
    )
    await session.flush()
    access = create_access_token(AccessClaims(member_id, family_id, role, child_session_id))
    return TokenPair(access_token=access, refresh_token=refresh)


async def _check_password_counted(user: User, password: str, wrong: DomainError) -> None:
    now = now_utc()
    if user.login_locked_until and user.login_locked_until > now:
        raise LoginLockedError("Слишком много неудачных попыток. Попробуйте через 15 минут")
    if not await verify_secret(user.password_hash, password):
        user.failed_logins += 1
        if user.failed_logins >= MAX_FAILED_LOGINS:
            user.failed_logins = 0
            user.login_locked_until = now + LOGIN_LOCK
        raise wrong
    user.failed_logins = 0
    user.login_locked_until = None


async def login(session: AsyncSession, email: str, password: str) -> TokenPair:
    """Входит по почте и паролю; после 10 неудач подряд вход закрывается на 15 минут."""
    user = await session.scalar(
        select(User).where(func.lower(User.email) == email.strip().lower()).with_for_update()
    )
    if user is None:
        await verify_secret(_DUMMY_HASH, password)
        raise InvalidCredentialsError("Неверная почта или пароль")
    await _check_password_counted(
        user, password, InvalidCredentialsError("Неверная почта или пароль")
    )
    membership = await families.get_adult_membership(session, user.id)
    return await issue_tokens(session, membership.member_id, membership.family_id, MemberRole.ADULT)


async def check_password(session: AsyncSession, user_id: uuid.UUID, password: str) -> None:
    """Проверяет пароль аккаунта с тем же счётчиком неудач и блокировкой, что и вход."""
    user = await session.scalar(select(User).where(User.id == user_id).with_for_update())
    if user is None:
        raise WrongPasswordError("Неверный пароль")
    await _check_password_counted(user, password, WrongPasswordError("Неверный пароль"))


# Ответ на обмен токена может потеряться в сети уже после того, как сервер погасил
# старый токен. Короткое окно позволяет клиенту повторить обмен и не вылететь из аккаунта
REFRESH_REUSE_GRACE = timedelta(seconds=30)


async def refresh(session: AsyncSession, refresh_token: str) -> TokenPair:
    """Меняет refresh-токен на новую пару; старый принимается ещё 30 секунд на случай повтора."""
    token = await session.scalar(
        select(RefreshToken)
        .where(RefreshToken.token_hash == hash_refresh_token(refresh_token))
        .with_for_update()
    )
    now = now_utc()
    if token is None or token.expires_at <= now:
        raise InvalidRefreshTokenError("Сессия истекла, войдите заново")
    if token.revoked_at is None:
        token.revoked_at = now
        token.rotated_at = now
    elif token.rotated_at is None or now - token.rotated_at > REFRESH_REUSE_GRACE:
        # Отозван выходом из аккаунта или обменян давно — такой токен не принимаем
        raise InvalidRefreshTokenError("Сессия истекла, войдите заново")
    return await issue_tokens(
        session, token.member_id, token.family_id, token.role, token.child_session_id
    )


async def logout(session: AsyncSession, refresh_token: str) -> None:
    """Отзывает refresh-токен на сервере."""
    await session.execute(
        update(RefreshToken)
        .where(
            RefreshToken.token_hash == hash_refresh_token(refresh_token),
            RefreshToken.revoked_at.is_(None),
        )
        .values(revoked_at=now_utc())
    )


async def revoke_child_session_tokens(session: AsyncSession, child_session_id: uuid.UUID) -> None:
    """Отзывает все refresh-токены завершённой детской сессии."""
    await session.execute(
        update(RefreshToken)
        .where(
            RefreshToken.child_session_id == child_session_id,
            RefreshToken.revoked_at.is_(None),
        )
        .values(revoked_at=now_utc())
    )


# Повторный запрос раньше этого срока не ставит новое письмо: так через форму
# нельзя засыпать чужой ящик письмами
PASSWORD_RESET_RESEND = timedelta(minutes=1)


async def request_password_reset(session: AsyncSession, email: str) -> None:
    """Ставит в очередь письмо со ссылкой для смены пароля, если такая почта зарегистрирована."""
    # Блокировка аккаунта: два одновременных запроса не обойдут ограничение на повтор
    user = await session.scalar(
        select(User).where(func.lower(User.email) == email.strip().lower()).with_for_update()
    )
    if user is None:
        return
    now = now_utc()
    recent = await session.scalar(
        select(PasswordReset.id).where(
            PasswordReset.user_id == user.id,
            PasswordReset.created_at > now - PASSWORD_RESET_RESEND,
        )
    )
    if recent:
        return
    ttl = timedelta(minutes=get_settings().password_reset_ttl_minutes)
    reset = PasswordReset(user_id=user.id, expires_at=now + ttl)
    session.add(reset)
    await session.flush()
    await jobs.enqueue(session, JobKind.PASSWORD_RESET, {"reset_id": str(reset.id)})


async def run_password_reset_job(
    session: AsyncSession,
    payload: dict[str, str],
    now: datetime,
    finish: Callable[[], Awaitable[None]],
) -> None:
    """Придумывает токен смены пароля, сохраняет его хеш и отправляет письмо со ссылкой."""
    reset = await session.get(PasswordReset, uuid.UUID(payload["reset_id"]), with_for_update=True)
    if reset is None or reset.token_hash or reset.used_at or reset.expires_at <= now:
        # Письмо уже ушло, ссылку погасили или она устарела, пока задание ждало очереди
        await finish()
        return
    user = await session.get_one(User, reset.user_id)
    token = new_refresh_token()
    # finish проверяет, что задание всё ещё за этим воркером; письмо пишется после,
    # чтобы опоздавший воркер не отправил вторую ссылку
    await finish()
    reset.token_hash = hash_refresh_token(token)
    await session.flush()
    settings = get_settings()
    deliver(
        user.email,
        "Смена пароля в FamilyQuest",
        f"Здравствуйте, {user.name}!\n\n"
        "Кто-то, возможно вы, попросил сменить пароль в FamilyQuest. "
        "Чтобы задать новый пароль, откройте ссылку:\n\n"
        f"{settings.app_url.rstrip('/')}/reset/{token}\n\n"
        f"Ссылка действует {settings.password_reset_ttl_minutes} минут и срабатывает один раз. "
        "Если вы не просили сменить пароль, ничего делать не нужно: пароль останется прежним.\n",
    )


async def skip_password_reset_job(session: AsyncSession, payload: dict[str, str]) -> None:
    """Ничего не меняет: без письма ссылка просто не появится, а человек запросит новую."""


async def _valid_reset(session: AsyncSession, token: str) -> PasswordReset:
    reset = await session.scalar(
        select(PasswordReset)
        .where(PasswordReset.token_hash == hash_refresh_token(token))
        .with_for_update()
    )
    if reset is None:
        raise ResetLinkNotFoundError("Ссылка не найдена. Запросите смену пароля ещё раз")
    if reset.used_at is not None:
        raise ResetLinkUnavailableError("Ссылка уже использована. Запросите новую")
    if reset.expires_at <= now_utc():
        raise ResetLinkUnavailableError("Ссылка устарела. Запросите новую")
    return reset


async def check_reset_link(session: AsyncSession, token: str) -> datetime:
    """Проверяет, что ссылка смены пароля ещё действует, и возвращает срок её действия."""
    return (await _valid_reset(session, token)).expires_at


async def reset_password(session: AsyncSession, token: str, password: str) -> None:
    """Меняет пароль по ссылке из письма, гасит все ссылки аккаунта и завершает его сессии."""
    reset = await _valid_reset(session, token)
    user = await session.get_one(User, reset.user_id, with_for_update=True)
    user.password_hash = await hash_secret(password)
    user.failed_logins = 0
    user.login_locked_until = None
    now = now_utc()
    await session.execute(
        update(PasswordReset)
        .where(PasswordReset.user_id == user.id, PasswordReset.used_at.is_(None))
        .values(used_at=now)
    )
    # Если пароль меняют из-за того, что его узнал кто-то ещё, старые входы
    # на чужих устройствах не должны продолжать работать
    membership = await families.get_adult_membership(session, user.id)
    await session.execute(
        update(RefreshToken)
        .where(
            RefreshToken.member_id == membership.member_id,
            RefreshToken.role == MemberRole.ADULT,
            RefreshToken.revoked_at.is_(None),
        )
        .values(revoked_at=now)
    )
