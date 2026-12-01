import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { click, closeApp, openApp, stubApi } from "../testing/app";

vi.setConfig({ testTimeout: 30_000 });

const ADULT_SESSION = { role: "adult", accessToken: "adult-access", refreshToken: "adult-refresh" };

const SHOP = {
  id: "t1",
  title: "Сходить в магазин",
  description: null,
  icon: "shopping",
  points: 25,
  status: "assigned",
  assignee_member_id: "mama",
  assignee_name: "Мама",
  created_by_member_id: "mama",
  created_by_name: "Мама",
  reject_reason: null,
  marked_at: null,
  confirmed_at: null,
};

let balance = 110;

beforeEach(() => {
  balance = 110;
  localStorage.clear();
  localStorage.setItem("fq.session", JSON.stringify(ADULT_SESSION));
  stubApi((method, path) => {
    if (method === "POST" && path === "/api/tasks/t1/mark") {
      balance = 135;
      return { ...SHOP, status: "confirmed" };
    }
    return {
      "/api/me": { id: "mama", name: "Мама", role: "adult", avatar: "woman" },
      "/api/family": { id: "f", name: "Демо-семья", members: [] },
      "/api/balance": { balance, reserved: 0, available: balance },
      "/api/tasks/my": [SHOP],
      "/api/tasks/board": [],
    }[path];
  });
});

afterEach(closeApp);

describe("US-16: своё дело взрослого", () => {
  it("баллы в шапке обновляются сразу после отметки", async () => {
    const container = await openApp("/tasks");
    const header = () => container.querySelector(".bal")?.getAttribute("aria-label");
    expect(header()).toBe("Мои баллы: 110");
    const done = [...container.querySelectorAll("button")].find((b) => b.textContent?.includes("Сделал"));
    await click(done ?? null);
    expect(header()).toBe("Мои баллы: 135");
  });
});
