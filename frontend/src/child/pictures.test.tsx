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
  it("у каждой иконки дела есть картинка с персонажем", () => {
    const missing = Object.entries(TASK_ICONS).filter(([, look]) => !look.picture);
    expect(missing.map(([id]) => id)).toEqual([]);
  });

  it("в «Моих делах» у дел персонаж вместо значка", async () => {
    const container = await openApp("/kid");
    for (const title of ["Полить цветы", "Заправить кровать"]) {
      const card = container.querySelector(`[aria-label="${title}"]`);
      expect(card?.querySelector(".tile.pic img")).not.toBeNull();
    }
  });

  it("на экране дела картинка крупная", async () => {
    const container = await openApp("/kid/task/t1");
    expect(container.querySelector(".hero.pic img")).not.toBeNull();
  });
});
