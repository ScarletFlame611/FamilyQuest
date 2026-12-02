import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TASK_ICONS } from "../shared/catalog";
import { CHILD_SESSION, closeApp, openApp, stubApi } from "../testing/app";

vi.setConfig({ testTimeout: 30_000 });

const MASHA = { id: "masha", name: "Маша", role: "child", avatar: "fox", age_group: "6-7" };

function task(id: string, title: string, icon: string) {
  return {
    id,
    title,
    description: null,
    icon,
    points: 5,
    status: "assigned",
    assignee_member_id: "masha",
    assignee_name: "Маша",
    created_by_member_id: "mama",
    created_by_name: "Мама",
    reject_reason: null,
    marked_at: null,
    confirmed_at: null,
  };
}

const FLOWER = task("t1", "Полить цветы", "water_plant");
const BED = task("t2", "Заправить кровать", "bed");

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("fq.session", JSON.stringify(CHILD_SESSION));
  stubApi((_, path) => {
    return {
      "/api/me": { ...MASHA, family: { id: "f", name: "Демо-семья" } },
      "/api/family": { id: "f", name: "Демо-семья", members: [MASHA] },
      "/api/balance": { balance: 10, reserved: 0, available: 10 },
      "/api/tasks/my": [FLOWER, BED],
      "/api/tasks/t1": FLOWER,
    }[path];
  });
});

afterEach(closeApp);

describe("US-23: ребёнок узнаёт дело по картинке", () => {
  it("в наборе 31 картинка с персонажем и 25 обычных значков, и каждая картинка нашлась", () => {
    const looks = Object.values(TASK_ICONS);
    const pictures = looks.filter((look) => "picture" in look);
    expect(pictures).toHaveLength(31);
    expect(pictures.every((look) => look.picture)).toBe(true);
    expect(looks.length - pictures.length).toBe(25);
  });

  it("в «Моих делах» у дела с картинкой персонаж, у дела со значком эмодзи", async () => {
    const container = await openApp("/kid");
    const flower = container.querySelector('[aria-label="Полить цветы"]');
    expect(flower?.querySelector(".tile.pic img")).not.toBeNull();
    const bed = container.querySelector('[aria-label="Заправить кровать"]');
    expect(bed?.querySelector("img")).toBeNull();
    expect(bed?.textContent).toContain("🛏️");
  });

  it("на экране дела картинка крупная", async () => {
    const container = await openApp("/kid/task/t1");
    expect(container.querySelector(".hero.pic img")).not.toBeNull();
  });
});
