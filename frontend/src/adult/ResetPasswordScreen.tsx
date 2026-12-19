import { useState, type FormEvent } from "react";

import { ApiError, NetworkError } from "../shared/api/client";
import { api } from "../shared/api/endpoints";
import { navigate, usePath } from "../shared/lib/router";
import { useLoad } from "../shared/lib/useLoad";
import "../shared/styles/adult.css";

// Открывается по ссылке из письма без входа: аккаунт сервер определит по самой ссылке
export function ResetPasswordScreen() {
  const token = decodeURIComponent(usePath().slice("/reset/".length));
  const link = useLoad(() => api.resetLink(token));
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    if (password.length < 8) return setError("Пароль — не короче 8 символов");
    if (password !== repeat) return setError("Пароли не совпадают");
    setPending(true);
    setError("");
    try {
      await api.resetPassword(token, { password });
      setDone(true);
    } catch (reason) {
      if (reason instanceof NetworkError || reason instanceof ApiError) setError(reason.message);
      else throw reason;
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="app notabs adult narrow">
      <div className="title">
        <h1>FamilyQuest</h1>
        <p>Новый пароль</p>
      </div>
      {done && (
        <section className="panel">
          <h2>Пароль изменён</h2>
          <p>Войдите с новым паролем. На других устройствах нужно будет войти заново.</p>
          <button className="cta violet" onClick={() => navigate("/login", { replace: true })}>
            Войти
          </button>
        </section>
      )}
      {!done && link.error && (
        <section className="panel">
          <div className="err">{link.error}</div>
          <button className="cta soft" onClick={() => navigate("/forgot", { replace: true })}>
            Запросить новую ссылку
          </button>
        </section>
      )}
      {!done && !link.data && !link.error && <div className="note">Проверяем ссылку…</div>}
      {!done && link.data && (
        <form className="panel" onSubmit={submit}>
          <label className="field">
            Новый пароль
            <small>Не короче 8 символов</small>
            <input
              className="pass"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          <label className="field">
            Повторите пароль
            <input
              className="pass"
              type="password"
              autoComplete="new-password"
              value={repeat}
              onChange={(e) => setRepeat(e.target.value)}
              required
            />
          </label>
          <div className="err">{error}</div>
          <button className="cta violet" disabled={pending}>
            {pending ? "Сохраняем…" : "Сохранить пароль"}
          </button>
        </form>
      )}
    </div>
  );
}
