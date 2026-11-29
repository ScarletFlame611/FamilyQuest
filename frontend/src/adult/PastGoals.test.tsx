import { afterEach, describe, expect, it, vi } from "vitest";

import { CHILD_SESSION, closeApp, openApp, stubApi } from "../testing/app";

vi.setConfig({ testTimeout: 30_000 });

const ADULT_SESSION = { role: "adult", accessToken: "adult-access", refreshToken: "adult-refresh" };

const BICYCLE = {
  id: "g2",
  title: "Велосипед для Пети",
  icon: "bicycle",
  target: 50,
  progress: 0,
  reached: false,
  reached_at: null,
  contributions: [],
  feed: [],
};

const TENT = {
  id: "g1",
  title: "Поход с палатками",
  icon: "tent",
  target: 300,
  progress: 300,
  reached_at: "2026-11-29T12:00:00Z",
  contributions: [
    { member_id: "mama", name: "Мама", avatar: "woman", role: "adult", points: 142 },
    { member_id: "masha", name: "Маша", avatar: "fox", role: "child", points: 43 },
  ],
};

function open(session: object, me: object, past: object[], path: string) {
  localStorage.clear();
  localStorage.setItem("fq.session", JSON.stringify(session));
  stubApi((_, url) => {
    return {
      "/api/me": me,
      "/api/family": { id: "f", name: "Демо-семья", members: [] },
      "/api/balance": { balance: 43, reserved: 0, available: 43 },
      "/api/goal": BICYCLE,
      "/api/goals/past": past,
    }[url];
  });
  return openApp(path);
}

afterEach(closeApp);

describe("US-96: прошлые цели семьи", () => {
  it("взрослый видит достигнутую цель с датой, итогом и вкладом каждого", async () => {
    const container = await open(ADULT_SESSION, { id: "mama", name: "Мама", role: "adult", avatar: "woman" }, [TENT], "/goal");
    expect(container.textContent).toContain("Уже накопили");
    expect(container.textContent).toContain("Поход с палатками");
    expect(container.textContent).toContain("29 ноября: ты\u00a0142, Маша\u00a043");
  });

  it("ребёнок видит прошлую цель на вкладке «Семья»", async () => {
    const container = await open(CHILD_SESSION, { id: "masha", name: "Маша", role: "child", avatar: "fox" }, [TENT], "/kid/goal");
    expect(container.textContent).toContain("Уже накопили");
    expect(container.textContent).toContain("Мама\u00a0142, ты\u00a043");
  });

  it("пока прошлых целей нет, блока нет", async () => {
    const container = await open(ADULT_SESSION, { id: "mama", name: "Мама", role: "adult", avatar: "woman" }, [], "/goal");
    expect(container.textContent).toContain("Велосипед для Пети");
    expect(container.textContent).not.toContain("Уже накопили");
  });
});
