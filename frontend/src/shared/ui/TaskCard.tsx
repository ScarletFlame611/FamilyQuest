import { useState, type ReactNode } from "react";

import { api } from "../api/endpoints";
import type { Purchase, Task } from "../api/types";
import { REWARD_ICONS, TASK_ICONS, avatar } from "../catalog";
import { errorText, useAction, type ActionState } from "../lib/useAction";
import { Tile } from "./layout";
import "../styles/kanban.css";

function CardShell({
  icon,
  title,
  meta,
  done,
  children,
}: {
  icon: { emoji: string; tint: string; picture?: string };
  title: string;
  meta: ReactNode;
  done?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={`kcard ${done ? "done" : ""}`}>
      <Tile emoji={icon.emoji} tint={icon.tint} picture={icon.picture} />
      <div>
        <div className="ktitle">{title}</div>
        <div className="kmeta">{meta}</div>
      </div>
      {children}
    </div>
  );
}

function CardAction({
  label,
  state,
  onClick,
  tone = "green",
}: {
  label: string;
  state: ActionState;
  onClick: () => void;
  tone?: "green" | "violet" | "soft";
}) {
  const failure = errorText(state);
  return (
    <>
      <button className={`kact ${tone}`} disabled={state.kind === "pending"} onClick={onClick}>
        {state.kind === "pending" ? "…" : label}
      </button>
      {failure && <div className="err">{failure}</div>}
    </>
  );
}

// Одна карточка дела на всех экранах: на доске, в своих делах и в очереди проверки.
// Кнопка видна только тому, кому действие разрешено; права всё равно проверяет сервер.
export function TaskCard({
  task,
  viewerId,
  viewerIsAdult,
  avatars,
  onChanged,
  onNotice,
}: {
  task: Task;
  viewerId: string | null;
  viewerIsAdult: boolean;
  avatars: Map<string, string>;
  onChanged: () => void;
  // Сообщение для экрана: карточка после отмены переезжает в другую колонку и своё состояние теряет
  onNotice?: (text: string) => void;
}) {
  const take = useAction((key) => api.take(key, task.id));
  const mark = useAction((key) => api.mark(key, task.id));
  const confirm = useAction((key) => api.confirm(key, task.id));
  const [revoking, setRevoking] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const revoke = useAction((key) => api.revoke(key, task.id, reason.trim()));
  const reject = useAction((key) => api.reject(key, task.id, reason.trim()));
  const mine = task.assignee_member_id === viewerId;
  const run = async (action: typeof take) => (await action.run()).ok && onChanged();

  let action: ReactNode = null;
  if (task.status === "open")
    action = <CardAction label="🙋 Беру" tone="violet" state={take.state} onClick={() => void run(take)} />;
  else if (task.status === "assigned" && mine)
    action = <CardAction label="✓ Сделал" state={mark.state} onClick={() => void run(mark)} />;
  else if (task.status === "marked" && viewerIsAdult && rejecting)
    action = (
      <>
        <div className="kfield note">
          {task.assignee_name}: дело вернётся без баллов, причину ребёнок увидит на карточке.
        </div>
        <input
          className="pass small kfield"
          value={reason}
          maxLength={300}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Что нужно доделать"
        />
        <CardAction
          label="Вернуть"
          tone="soft"
          state={reject.state}
          onClick={async () => {
            if (!reason.trim()) return;
            if (!(await reject.run()).ok) return;
            onNotice?.(`«${task.title}» вернули: ${reason.trim()}`);
            onChanged();
          }}
        />
        <button className="kact soft" onClick={() => setRejecting(false)}>
          Не возвращать
        </button>
      </>
    );
  else if (task.status === "marked" && viewerIsAdult)
    action = (
      <>
        <CardAction label="Подтвердить" state={confirm.state} onClick={() => void run(confirm)} />
        <button className="kact soft" onClick={() => setRejecting(true)}>
          Вернуть
        </button>
      </>
    );
  else if (task.status === "confirmed" && viewerIsAdult && revoking)
    action = (
      <>
        <div className="kfield note">
          {mine ? "Вы" : task.assignee_name}: −{task.points} ⭐. Если баллов не хватит на купленные
          награды, покупки отменятся сами.
        </div>
        <input
          className="pass small kfield"
          value={reason}
          maxLength={200}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Почему отменяете"
        />
        <CardAction
          label="Отменить подтверждение"
          tone="soft"
          state={revoke.state}
          onClick={async () => {
            if (!reason.trim()) return;
            const result = await revoke.run();
            if (!result.ok) return;
            const cancelled = result.value.cancelled_purchases;
            onNotice?.(
              cancelled.length
                ? `Подтверждение «${task.title}» отменено. Покупки отменены: ${cancelled.join(", ")}`
                : `Подтверждение «${task.title}» отменено`,
            );
            onChanged();
          }}
        />
        <button className="kact soft" onClick={() => setRevoking(false)}>
          Не отменять
        </button>
      </>
    );
  else if (task.status === "confirmed" && viewerIsAdult)
    action = (
      <button className="kact soft" onClick={() => setRevoking(true)}>
        Отменить подтверждение
      </button>
    );

  return (
    <CardShell
      icon={TASK_ICONS[task.icon]}
      title={task.title}
      done={task.status === "confirmed"}
      meta={
        <>
          <span className="chip me">+{task.points} ⭐</span>
          {task.assignee_member_id ? (
            <span>
              {avatar(avatars.get(task.assignee_member_id) ?? "")} {mine ? "Ты" : task.assignee_name}
            </span>
          ) : (
            <span>от: {task.created_by_name}</span>
          )}
        </>
      }
    >
      {action}
    </CardShell>
  );
}

export function PurchaseCard({ purchase, onChanged }: { purchase: Purchase; onChanged: () => void }) {
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const give = useAction((key) => api.give(key, purchase.id));
  const cancel = useAction((key) => api.cancelPurchase(key, purchase.id, reason.trim()));
  return (
    <CardShell
      icon={REWARD_ICONS[purchase.icon]}
      title={purchase.title}
      meta={
        <>
          <span className="chip me">{purchase.price} ⭐</span>
          <span>{purchase.child_name} ждёт награду</span>
        </>
      }
    >
      {cancelling ? (
        <>
          <input
            className="pass small kfield"
            value={reason}
            maxLength={300}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Почему отменяете"
          />
          <CardAction
            label="Отменить покупку"
            tone="soft"
            state={cancel.state}
            onClick={async () => reason.trim() && (await cancel.run()).ok && onChanged()}
          />
        </>
      ) : (
        <>
          <CardAction
            label="Выдана"
            state={give.state}
            onClick={async () => (await give.run()).ok && onChanged()}
          />
          <button className="kact soft" onClick={() => setCancelling(true)}>
            Отменить
          </button>
        </>
      )}
    </CardShell>
  );
}

export { CardAction, CardShell };
