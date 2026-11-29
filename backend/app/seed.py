import asyncio
import sys
import uuid
from dataclasses import dataclass
from pathlib import Path

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.db import session_factory
from app.modules.child_mode import service as child_mode
from app.modules.families import service as families
from app.modules.families.enums import AgeGroup
from app.modules.goals import service as goals
from app.modules.goals.enums import GoalIcon
from app.modules.ledger import service as ledger
from app.modules.rewards import service as rewards
from app.modules.rewards.enums import RewardIcon
from app.modules.tasks import service as tasks
from app.modules.tasks.enums import TaskIcon
from app.modules.users import service as users

MAMA_EMAIL = "mama@familyquest.local"
PAPA_EMAIL = "papa@familyquest.local"
DEMO_PIN = "2580"


@dataclass(frozen=True)
class DemoFamily:
    family_id: uuid.UUID
    mama_id: uuid.UUID
    papa_id: uuid.UUID
    masha_id: uuid.UUID
    petya_id: uuid.UUID


# Перед пересозданием семьи журналы её детских сессий сохраняются в файлы,
# чтобы результаты предыдущего ребёнка в тесте не пропали
async def export_child_sessions(session: AsyncSession, family_id: uuid.UUID) -> list[Path]:
    directory = Path(get_settings().exports_dir)
    saved = []
    for view in await child_mode.list_sessions(session, family_id):
        _, events = await child_mode.session_events(session, family_id, view.id)
        if not events:
            continue
        directory.mkdir(parents=True, exist_ok=True)
        path = (
            directory / f"{view.started_at:%Y%m%d-%H%M%S}-{view.child_name}-{view.id.hex[:8]}.csv"
        )
        path.write_text(child_mode.events_csv(events), encoding="utf-8")
        saved.append(path)
    return saved


async def remove_demo_family(session: AsyncSession) -> None:
    user_ids = [
        user_id
        for email in (MAMA_EMAIL, PAPA_EMAIL)
        if (user_id := await users.find_user_id_by_email(session, email))
    ]
    for user_id in user_ids:
        family_id = await families.find_family_id_by_user(session, user_id)
        if family_id:
            for path in await export_child_sessions(session, family_id):
                print(f"Журнал сохранён: {path}")
            await families.delete_family(session, family_id)
    await users.delete_users(session, user_ids)


async def seed_demo_family(
    session: AsyncSession, mama_password: str, papa_password: str
) -> DemoFamily:
    await remove_demo_family(session)

    family_id = await families.create_family(session, "Демо-семья", "Europe/Moscow")
    await families.set_pin(session, family_id, DEMO_PIN)
    mama_user = await users.create_user(session, MAMA_EMAIL, mama_password, "Мама")
    papa_user = await users.create_user(session, PAPA_EMAIL, papa_password, "Папа")
    mama = await families.add_adult(session, family_id, mama_user, "Мама", "woman")
    papa = await families.add_adult(session, family_id, papa_user, "Папа", "man")
    masha = await families.add_child(session, family_id, "Маша", "fox", AgeGroup.AGE_6_7, True)
    petya = await families.add_child(session, family_id, "Петя", "panda", AgeGroup.AGE_8_10, True)

    # Цель создаётся раньше начислений, иначе они не попадут в её прогресс
    await goals.create_goal(session, family_id, "Поход с палатками всей семьёй", GoalIcon.TENT, 300)

    await ledger.accrue(session, masha, 35, note="Стартовые баллы")
    # Вклады в цель: Мама 110, Папа 85, Маша 35, Петя 30 — всего 260 из 300.
    # Последние три строки идут в ленту копилки первыми.
    history = [
        (mama, mama, "Постирать бельё", TaskIcon.LAUNDRY, 20),
        (papa, papa, "Починить кран", TaskIcon.TOOLS, 30),
        (petya, mama, "Убрать игрушки", TaskIcon.TOYS, 10),
        (mama, mama, "Сходить в магазин", TaskIcon.SHOPPING, 25),
        (papa, papa, "Вынести мусор", TaskIcon.TRASH, 10),
        (petya, mama, "Покормить кота", TaskIcon.CAT, 5),
        (mama, mama, "Помыть полы", TaskIcon.MOP, 25),
        (papa, papa, "Пропылесосить ковёр", TaskIcon.VACUUM, 20),
        (petya, papa, "Полить цветы", TaskIcon.PLANT, 5),
        (mama, mama, "Погладить одежду", TaskIcon.IRON, 20),
        (papa, papa, "Разобрать посуду", TaskIcon.DISHES, 10),
        (petya, mama, "Пропылесосить", TaskIcon.VACUUM, 10),
        (mama, mama, "Приготовить ужин", TaskIcon.COOKING, 20),
        (papa, papa, "Помыть посуду", TaskIcon.DISHES, 15),
    ]
    for assignee, author, title, icon, points in history:
        await tasks.record_completed_task(session, family_id, author, assignee, title, icon, points)

    for title, icon, points in [
        ("Убрать игрушки", TaskIcon.TOYS, 10),
        ("Покормить кота", TaskIcon.CAT, 5),
        ("Полить цветы", TaskIcon.WATER_PLANT, 5),
    ]:
        await tasks.create_task(session, family_id, mama, title, icon, points, masha)
    for author, title, icon, points in [
        (papa, "Вынести мусор", TaskIcon.TRASH, 10),
        (mama, "Разобрать посуду", TaskIcon.DISHES, 10),
        (mama, "Сложить носки", TaskIcon.SOCKS, 5),
    ]:
        await tasks.create_task(session, family_id, author, title, icon, points, None)

    for title, icon, price in [
        ("Мороженое", RewardIcon.ICE_CREAM, 20),
        ("Мультфильм перед сном", RewardIcon.CARTOON, 30),
        ("Фломастеры", RewardIcon.MARKERS, 40),
        ("Новый пазл", RewardIcon.PUZZLE, 60),
        ("Поход в парк", RewardIcon.PARK, 80),
        ("Конструктор", RewardIcon.CONSTRUCTION_SET, 150),
    ]:
        await rewards.create_reward(session, family_id, title, icon, price)

    return DemoFamily(family_id, mama, papa, masha, petya)


async def main() -> None:
    settings = get_settings()
    if not settings.demo_mama_password or not settings.demo_papa_password:
        sys.exit("Задайте DEMO_MAMA_PASSWORD и DEMO_PAPA_PASSWORD в .env")
    async with session_factory() as session:
        await seed_demo_family(
            session,
            settings.demo_mama_password.get_secret_value(),
            settings.demo_papa_password.get_secret_value(),
        )
        await session.commit()
    print(f"Демо-семья создана. Вход: {MAMA_EMAIL}, {PAPA_EMAIL}")


if __name__ == "__main__":
    asyncio.run(main())
