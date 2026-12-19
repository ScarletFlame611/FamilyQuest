import { useState, type FormEvent } from "react";

import { ApiError, NetworkError } from "../shared/api/client";
import { api } from "../shared/api/endpoints";
import { navigate } from "../shared/lib/router";
import "../shared/styles/adult.css";

export function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await api.requestPasswordReset({ email: email.trim() });
      setSent(true);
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
        <p>Смена пароля</p>
      </div>
      {sent ? (
        <section className="panel">
          <h2>Проверьте почту</h2>
          {/* Сервер отвечает одинаково для любой почты, поэтому и текст не обещает письма */}
          <p>
            Если почта {email.trim()} зарегистрирована в FamilyQuest, на неё придёт письмо со
            ссылкой для нового пароля. Ссылка срабатывает один раз.
          </p>
        </section>
      ) : (
        <form className="panel" onSubmit={submit}>
          <p>Пришлём на почту ссылку, по которой можно задать новый пароль.</p>
          <label className="field">
            Почта
            <input
              className="pass"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <div className="err">{error}</div>
          <button className="cta violet" disabled={pending}>
            {pending ? "Отправляем…" : "Прислать ссылку"}
          </button>
        </form>
      )}
      <button className="cta soft" onClick={() => navigate("/login")}>
        Вернуться ко входу
      </button>
    </div>
  );
}
