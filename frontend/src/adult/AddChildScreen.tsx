import { useState } from "react";

import { api } from "../shared/api/endpoints";
import type { AgeGroup } from "../shared/api/types";
import { CHILD_AVATARS } from "../shared/catalog";
import { navigate } from "../shared/lib/router";
import { useAction } from "../shared/lib/useAction";
import { ActionButton } from "../shared/ui/ActionButton";
import { Tile, Title } from "../shared/ui/layout";
import { AdultLayout } from "./AdultLayout";

const AGES: AgeGroup[] = ["6-7", "8-10", "11-13"];

export function AddChildScreen() {
  const [name, setName] = useState("");
  const [age, setAge] = useState<AgeGroup | null>(null);
  const [look, setLook] = useState("fox");
  const [consent, setConsent] = useState(false);
  const [hint, setHint] = useState("");
  const [added, setAdded] = useState("");
  const create = useAction(() =>
    api.addChild({ name: name.trim(), avatar: look, age_group: age ?? "6-7", parent_consent: consent }),
  );

  async function submit() {
    setAdded("");
    if (!name.trim()) return setHint("Напишите имя ребёнка");
    if (!age) return setHint("Выберите возраст: от него зависят готовые дела");
    if (!consent) return setHint("Без вашего согласия профиль ребёнка не создаётся");
    setHint("");
    const result = await create.run();
    if (!result.ok) return;
    setAdded(`${result.value.name} теперь в семье`);
    setName("");
    setAge(null);
    setConsent(false);
  }

  return (
    <AdultLayout>
      <Title text="Добавить ребёнка" hint="Ребёнку не нужны почта и телефон: он заходит в детский режим на телефоне взрослого" />
      <section className="panel">
        <label className="field">
          Имя
          <input className="pass" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="field">
          Возраст
          <small>По нему подбираются готовые дела</small>
          <div className="choices">
            {AGES.map((group) => (
              <button
                key={group}
                className={age === group ? "on" : ""}
                aria-pressed={age === group}
                onClick={() => setAge(group)}
              >
                {group} лет
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          Аватар
          <small>По нему младший ребёнок узнаёт себя, даже если ещё не читает</small>
          <div className="icons">
            {Object.entries(CHILD_AVATARS).map(([id, avatar]) => (
              <button
                key={id}
                className={id === look ? "on" : ""}
                aria-pressed={id === look}
                aria-label={avatar.label}
                onClick={() => setLook(id)}
              >
                <Tile emoji={avatar.emoji} tint="var(--violet-soft)" />
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          Согласие на обработку данных
          <small>Его даёт законный представитель ребёнка. Мы храним только имя, аватар и возраст</small>
          <div className="choices">
            <button className={consent ? "on" : ""} aria-pressed={consent} onClick={() => setConsent(!consent)}>
              {consent ? "✓" : "○"} Я даю согласие
            </button>
          </div>
        </div>
        <div className="err">{hint}</div>
        {added && (
          <>
            <div className="toast">{added}</div>
            <button className="btn soft" onClick={() => navigate("/tasks/new")}>
              Дать первое дело
            </button>
          </>
        )}
        <ActionButton state={create.state} className="cta violet" onClick={() => void submit()}>
          Добавить ребёнка
        </ActionButton>
      </section>
    </AdultLayout>
  );
}
