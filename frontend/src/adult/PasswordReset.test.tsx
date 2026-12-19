import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CHILD_SESSION, click, closeApp, openApp, settle, stubApi } from "../testing/app";

vi.setConfig({ testTimeout: 30_000 });

const TOKEN = "Reset_link-token-0000000000000000000000000";

function open(session: object | null, path: string) {
  localStorage.clear();
  if (session) localStorage.setItem("fq.session", JSON.stringify(session));
  stubApi((method, url) => {
    if (method === "GET" && url === `/api/auth/password-reset/${TOKEN}`)
      return { expires_at: "2026-12-19T13:00:00Z" };
    return null;
  });
  return openApp(path);
}

async function type(input: Element | null, value: string) {
  if (!(input instanceof HTMLInputElement)) throw new Error("Нет поля");
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
  await act(async () => {
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function submit(container: HTMLElement) {
  await act(async () => {
    container.querySelector("form")!.requestSubmit();
  });
  await settle();
}

const button = (container: HTMLElement, text: string) =>
  [...container.querySelectorAll("button")].find((b) => b.textContent === text) ?? null;

const sent = (path: string) =>
  vi
    .mocked(fetch)
    .mock.calls.filter(([url, init]) => String(url).endsWith(path) && init?.method === "POST");

afterEach(closeApp);

describe("US-37: восстановление пароля", () => {
  it("со входа можно попросить ссылку на почту", async () => {
    const container = await open(null, "/login");
    await click(button(container, "Забыл пароль"));
    expect(window.location.pathname).toBe("/forgot");
    await type(container.querySelector('input[type="email"]'), " mama@familyquest.local ");
    await submit(container);

    const [[, init]] = sent("/api/auth/password-reset");
    expect(JSON.parse(String(init?.body))).toEqual({ email: "mama@familyquest.local" });
    expect(container.textContent).toContain("Проверьте почту");
  });

  it("по ссылке из письма задаётся новый пароль", async () => {
    const container = await open(null, `/reset/${TOKEN}`);
    const [first, second] = container.querySelectorAll('input[type="password"]');
    await type(first, "novyi-parol");
    await type(second, "drugoi-parol");
    await submit(container);
    expect(container.textContent).toContain("Пароли не совпадают");
    expect(sent(`/password-reset/${TOKEN}`)).toHaveLength(0);

    await type(second, "novyi-parol");
    await submit(container);
    const [[, init]] = sent(`/password-reset/${TOKEN}`);
    expect(JSON.parse(String(init?.body))).toEqual({ password: "novyi-parol" });
    expect(container.textContent).toContain("Пароль изменён");
  });

  it("в детском режиме ссылка из письма не уводит из него", async () => {
    await open(CHILD_SESSION, `/reset/${TOKEN}`);
    expect(window.location.pathname.startsWith("/kid")).toBe(true);
  });
});
