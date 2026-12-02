import { useState } from "react";

import { api } from "../shared/api/endpoints";
import type { AgeGroup, TaskIcon } from "../shared/api/types";
import { TASK_ICONS, TASK_PRESETS, type TaskPreset, avatar } from "../shared/catalog";
import { navigate } from "../shared/lib/router";
import { useAction } from "../shared/lib/useAction";
import { useLoad } from "../shared/lib/useLoad";
import { ActionButton } from "../shared/ui/ActionButton";
import { Tile, Title } from "../shared/ui/layout";
import { AdultLayout } from "./AdultLayout";

const ICONS = Object.keys(TASK_ICONS) as TaskIcon[];
const PICTURE_ICONS = ICONS.filter((id) => TASK_ICONS[id].picture);
const EMOJI_ICONS = ICONS.filter((id) => !TASK_ICONS[id].picture);
const BOARD = "board";
// На телефоне двадцать готовых дел занимают несколько экранов, поэтому сначала видны первые
const PRESETS_SHOWN = 6;

function Presets({ age, chosen, onPick }: { age: AgeGroup; chosen: string; onPick: (p: TaskPreset) => void }) {
  const [all, setAll] = useState(false);
  const presets = TASK_PRESETS[age];
  const shown = all ? presets : presets.slice(0, PRESETS_SHOWN);
  return (
    <div className="field">
      Готовые дела для {age} лет
      <small>Нажмите, и форма заполнится. Всё можно поменять перед сохранением</small>
      <div className="presets">
        {shown.map((p) => (
          <button key={p.title} className={p.title === chosen ? "on" : ""} onClick={() => onPick(p)}>
            <Tile {...TASK_ICONS[p.icon]} />
            <span className="name">{p.title}</span>
            <span className="price">{p.points} ⭐</span>
          </button>
        ))}
      </div>
      {presets.length > PRESETS_SHOWN && (
        <button className="btn soft" onClick={() => setAll(!all)}>
          {all ? "Свернуть" : `Показать все (${presets.length})`}
        </button>
      )}
    </div>
  );
}

export function NewTaskScreen() {
  const { data: family } = useLoad(api.family);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState<TaskIcon>("toys");
  const [points, setPoints] = useState("10");
  const [assignee, setAssignee] = useState<string>(BOARD);
  const [hint, setHint] = useState("");
  const create = useAction((key) =>
    api.createTask(key, {
      title: title.trim(),
      description: description.trim() || null,
      icon,
      points: Number(points),
      assignee_id: assignee === BOARD ? null : assignee,
    }),
  );
  const age = family?.members.find((m) => m.id === assignee)?.age_group;

  function pick(preset: TaskPreset) {
    setTitle(preset.title);
    setIcon(preset.icon);
    setPoints(String(preset.points));
    setHint("");
  }

  const iconButton = (id: TaskIcon) => (
    <button key={id} className={id === icon ? "on" : ""} onClick={() => setIcon(id)} aria-pressed={id === icon}>
      <Tile {...TASK_ICONS[id]} />
      {TASK_ICONS[id].label}
    </button>
  );

  async function submit() {
    const value = Number(points);
    if (!title.trim()) return setHint("Напишите, что нужно сделать");
    if (!Number.isInteger(value) || value < 1 || value > 1000)
      return setHint("Цена — целое число баллов от 1 до 1000");
    setHint("");
    if ((await create.run()).ok) navigate("/");
  }

  return (
    <AdultLayout>
      <Title text="Новое дело" />
      <div className="cols">
        <section className="panel">
          <div className="field">
            Кому
            <small>Если выбрать ребёнка, появятся готовые дела для его возраста</small>
            <div className="choices">
              {family?.members.map((m) => (
                <button
                  key={m.id}
                  className={assignee === m.id ? "on" : ""}
                  onClick={() => setAssignee(m.id)}
                >
                  {avatar(m.avatar)} {m.name}
                </button>
              ))}
              <button
                className={assignee === BOARD ? "on" : ""}
                onClick={() => setAssignee(BOARD)}
              >
                🙋 На общую доску
              </button>
            </div>
          </div>
          {age && <Presets key={age} age={age} chosen={title} onPick={pick} />}
        </section>
        <section className="panel">
          <label className="field">
            Что сделать
            <input
              className="pass"
              value={title}
              maxLength={60}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Убрать игрушки"
            />
          </label>
          <label className="field">
            Описание
            <small>Необязательно: что именно нужно сделать</small>
            <textarea
              className="pass"
              rows={3}
              value={description}
              maxLength={500}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <div className="field">
            Иконка
            <small>По ней дело узнает ребёнок, который ещё не читает. Подойдёт любая картинка или любой значок</small>
            <span className="sub">Картинки</span>
            <div className="icons roomy" aria-label="Картинки">
              {PICTURE_ICONS.map(iconButton)}
            </div>
            <span className="sub">Значки</span>
            <div className="icons" aria-label="Значки">
              {EMOJI_ICONS.map(iconButton)}
            </div>
          </div>
          <label className="field">
            Цена в баллах
            <input
              className="pass"
              inputMode="numeric"
              value={points}
              onChange={(e) => setPoints(e.target.value.replace(/\D/g, ""))}
            />
          </label>
          <div className="err">{hint}</div>
          <ActionButton state={create.state} className="cta violet" onClick={() => void submit()}>
            Добавить дело
          </ActionButton>
        </section>
      </div>
    </AdultLayout>
  );
}
