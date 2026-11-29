import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { click, closeApp, openApp, stubApi } from "../testing/app";

vi.setConfig({ testTimeout: 30_000 });

const ADULT_SESSION = { role: "adult", accessToken: "adult-access", refreshToken: "adult-refresh" };

let members: object[] = [];

beforeEach(() => {
  members = [];
  localStorage.clear();
  localStorage.setItem("fq.session", JSON.stringify(ADULT_SESSION));
  stubApi((method, path) => {
    if (method === "POST" && path === "/api/family/children") {
      return { id: "vanya", name: "Ваня", role: "child", avatar: "frog", age_group: "8-10" };
    }
    return {
      "/api/me": { id: "mama", name: "Мама", role: "adult", avatar: "woman" },
      "/api/family": { id: "f", name: "Демо-семья", members },
      "/api/balance": { balance: 0, reserved: 0, available: 0 },
    }[path];
  });
});

afterEach(closeApp);

const button = (container: HTMLElement, text: string) =>
  [...container.querySelectorAll("button")].find((b) => b.textContent?.trim().endsWith(text)) ?? null;

async function type(input: Element | null, value: string) {
  if (!(input instanceof HTMLInputElement)) throw new Error("Нет поля");
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
  await act(async () => {
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const addCalls = () =>
  vi
    .mocked(fetch)
    .mock.calls.filter(([url, init]) => String(url).endsWith("/api/family/children") && init?.method === "POST");

describe("US-04: профиль ребёнка без почты и телефона", () => {
  it("отправляет имя, возраст, аватар и согласие и сообщает, что ребёнок в семье", async () => {
    const container = await openApp("/children/new");
    await type(container.querySelector("input.pass"), "  Ваня ");
    await click(button(container, "8-10 лет"));
    await click(container.querySelectorAll(".icons button")[5]);
    await click(button(container, "Я даю согласие"));
    await click(button(container, "Добавить ребёнка"));
    const [[, init]] = addCalls();
    expect(JSON.parse(String(init?.body))).toEqual({
      name: "Ваня",
      avatar: "frog",
      age_group: "8-10",
      parent_consent: true,
    });
    expect(container.textContent).toContain("Ваня теперь в семье");
  });

  it("без согласия ничего не отправляет и объясняет почему", async () => {
    const container = await openApp("/children/new");
    await type(container.querySelector("input.pass"), "Ваня");
    await click(button(container, "6-7 лет"));
    await click(button(container, "Добавить ребёнка"));
    expect(addCalls()).toHaveLength(0);
    expect(container.textContent).toContain("Без вашего согласия профиль ребёнка не создаётся");
  });

  it("если детей нет, детский режим предлагает добавить ребёнка", async () => {
    const container = await openApp("/child-mode");
    expect(container.textContent).toContain("В семье пока нет детей.");
    expect(button(container, "Включить детский режим")).toBeNull();
    expect(button(container, "Добавить ребёнка")).not.toBeNull();
  });
});
