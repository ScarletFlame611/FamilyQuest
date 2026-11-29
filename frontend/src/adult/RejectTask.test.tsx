import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { click, closeApp, openApp, stubApi } from "../testing/app";

vi.setConfig({ testTimeout: 30_000 });

const ADULT_SESSION = { role: "adult", accessToken: "adult-access", refreshToken: "adult-refresh" };

const TOYS = {
  id: "t1",
  title: "Убрать игрушки",
  description: null,
  icon: "toys",
  points: 10,
  status: "marked",
  assignee_member_id: "masha",
  assignee_name: "Маша",
  created_by_member_id: "mama",
  created_by_name: "Мама",
  reject_reason: null,
  marked_at: "2026-11-29T10:00:00Z",
  confirmed_at: null,
};

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("fq.session", JSON.stringify(ADULT_SESSION));
  stubApi((method, path) => {
    if (method === "POST" && path === "/api/tasks/t1/reject") {
      return { ...TOYS, status: "assigned", reject_reason: "Игрушки под кроватью" };
    }
    return {
      "/api/me": { id: "mama", name: "Мама", role: "adult", avatar: "woman" },
      "/api/family": { id: "f", name: "Демо-семья", members: [] },
      "/api/balance": { balance: 0, reserved: 0, available: 0 },
      "/api/tasks/pending": [TOYS],
      "/api/purchases/pending": [],
      "/api/balances": [],
    }[path];
  });
});

afterEach(closeApp);

const button = (container: HTMLElement, text: string) =>
  [...container.querySelectorAll("button")].find((b) => b.textContent === text) ?? null;

async function type(input: Element | null, value: string) {
  if (!(input instanceof HTMLInputElement)) throw new Error("Нет поля");
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
  await act(async () => {
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const rejectCalls = () =>
  vi
    .mocked(fetch)
    .mock.calls.filter(([url, init]) => String(url).endsWith("/reject") && init?.method === "POST");

describe("US-25: взрослый возвращает дело с причиной", () => {
  it("отправляет причину с ключом идемпотентности и сообщает, что дело вернули", async () => {
    const container = await openApp("/");
    await click(button(container, "Вернуть"));
    expect(container.textContent).toContain("Маша: дело вернётся без баллов");
    await type(container.querySelector('input[placeholder^="Что нужно доделать"]'), "Игрушки под кроватью");
    await click(button(container, "Вернуть"));
    const [[, init]] = rejectCalls();
    expect(JSON.parse(String(init?.body))).toEqual({ reason: "Игрушки под кроватью" });
    expect(new Headers(init?.headers).get("Idempotency-Key")).toBeTruthy();
    expect(container.textContent).toContain("«Убрать игрушки» вернули: Игрушки под кроватью");
  });

  it("без причины ничего не отправляет", async () => {
    const container = await openApp("/");
    await click(button(container, "Вернуть"));
    await click(button(container, "Вернуть"));
    expect(rejectCalls()).toHaveLength(0);
  });

  it("передумав, взрослый снова видит «Подтвердить»", async () => {
    const container = await openApp("/");
    await click(button(container, "Вернуть"));
    await click(button(container, "Не возвращать"));
    expect(button(container, "Подтвердить")).not.toBeNull();
  });
});
