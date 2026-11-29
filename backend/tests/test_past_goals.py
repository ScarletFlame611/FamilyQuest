import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.families import service as families
from app.modules.families.enums import AgeGroup
from app.modules.goals import service as goals
from app.modules.goals.enums import GoalIcon
from app.modules.ledger import service as ledger
from app.modules.ledger.enums import EntryKind
from app.modules.ledger.models import Account, LedgerEntry
from app.seed import DemoFamily
from tests.api import adult_token, bearer, child_token

pytestmark = [pytest.mark.anyio, pytest.mark.us96]


async def past(client: AsyncClient, token: str) -> list[dict]:
    response = await client.get("/api/goals/past", headers=bearer(token))
    assert response.status_code == 200, response.text
    return response.json()


async def reach_and_start_next(client: AsyncClient, session: AsyncSession, demo: DemoFamily) -> str:
    # После сида семья накопила 260 из 300: 40 баллов Маши доводят цель до конца
    await ledger.accrue(session, demo.masha_id, 40, note="Генеральная уборка")
    await session.commit()
    mama = await adult_token(client)
    created = await client.post(
        "/api/goal",
        json={"title": "Велосипед для Пети", "icon": "bicycle", "target": 50},
        headers=bearer(mama),
    )
    assert created.status_code == 201, created.text
    return mama


async def test_no_past_goals_while_first_is_active(client: AsyncClient, demo: DemoFamily):
    assert await past(client, await adult_token(client)) == []


async def test_reached_goal_moves_to_past_with_its_result(
    client: AsyncClient, session: AsyncSession, demo: DemoFamily
):
    mama = await reach_and_start_next(client, session, demo)
    [tent] = await past(client, mama)
    assert (tent["title"], tent["icon"], tent["target"], tent["progress"]) == (
        "Поход с палатками всей семьёй",
        "tent",
        300,
        300,
    )
    assert tent["reached_at"] is not None
    points = [c["points"] for c in tent["contributions"]]
    assert sum(points) == 300
    assert points == sorted(points, reverse=True)
    assert {c["name"] for c in tent["contributions"]} == {"Мама", "Папа", "Маша", "Петя"}


async def test_child_sees_past_goals_too(
    client: AsyncClient, session: AsyncSession, demo: DemoFamily
):
    await reach_and_start_next(client, session, demo)
    petya = await child_token(client, demo.petya_id)
    assert [g["title"] for g in await past(client, petya)] == ["Поход с палатками всей семьёй"]


async def test_entries_after_reaching_do_not_change_past_result(
    client: AsyncClient, session: AsyncSession, demo: DemoFamily
):
    mama = await reach_and_start_next(client, session, demo)
    papa_account = await session.scalar(select(Account.id).where(Account.member_id == demo.papa_id))
    # Отмена подтверждения после достижения уходит в историю, но итог цели не меняет
    session.add(LedgerEntry(account_id=papa_account, kind=EntryKind.REVERSAL, amount=-15))
    await session.commit()
    [tent] = await past(client, mama)
    assert tent["progress"] == 300


async def test_newest_past_goal_comes_first(
    client: AsyncClient, session: AsyncSession, demo: DemoFamily
):
    mama = await reach_and_start_next(client, session, demo)
    await ledger.accrue(session, demo.petya_id, 50, note="Собрал велосипед")
    await session.commit()
    third = await client.post(
        "/api/goal", json={"title": "Зоопарк", "icon": "zoo", "target": 100}, headers=bearer(mama)
    )
    assert third.status_code == 201, third.text
    titles = [g["title"] for g in await past(client, mama)]
    assert titles == ["Велосипед для Пети", "Поход с палатками всей семьёй"]


async def test_other_family_past_goals_are_not_visible(
    client: AsyncClient, session: AsyncSession, demo: DemoFamily
):
    other = await families.create_family(session, "Соседи", "Europe/Moscow")
    await goals.create_goal(session, other, "Чужая цель", GoalIcon.SEA, 1)
    neighbour = await families.add_child(session, other, "Ваня", "panda", AgeGroup.AGE_6_7, True)
    await session.commit()
    await ledger.accrue(session, neighbour, 1, note="Чужое дело")
    await goals.create_goal(session, other, "Чужая вторая цель", GoalIcon.ZOO, 5)
    await session.commit()
    mama = await reach_and_start_next(client, session, demo)
    assert [g["title"] for g in await past(client, mama)] == ["Поход с палатками всей семьёй"]
