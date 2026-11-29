import { api } from "../api/endpoints";
import type { Goal } from "../api/types";
import { useLoad } from "../lib/useLoad";
import { GOAL_ICONS, avatar } from "../catalog";
import { Block, Empty, Tile } from "./layout";

// Цель загружает экран: взрослому по ней нужно решить, показывать ли форму новой цели.
// Для ребёнка подписи короче и лента в виде «Мама: приготовить ужин, +20»
export function GoalView({
  goal,
  viewerId,
  child,
}: {
  goal: Goal;
  viewerId: string | null;
  child?: boolean;
}) {
  const max = Math.max(1, ...goal.contributions.map((c) => c.points));
  // Взрослому — таблица вклада от большего к меньшему с долей; ребёнку — порядок семьи, как в прототипе
  const rows = child ? goal.contributions : [...goal.contributions].sort((a, b) => b.points - a.points);
  const total = goal.contributions.reduce((sum, c) => sum + c.points, 0);
  const look = GOAL_ICONS[goal.icon];
  return (
    <div className="cols">
      <div className="goal">
        <Tile emoji={look.emoji} tint={look.tint} hero />
        <h2>{goal.title}</h2>
        <div className="bar">
          <div style={{ width: `${Math.min(100, Math.round((goal.progress / goal.target) * 100))}%` }} />
        </div>
        <div className="nums">
          {goal.progress} <small>из {goal.target} ⭐</small>
        </div>
        {goal.reached && <span className="chip ok">🎉 Копилка полная!</span>}
      </div>
      <div className="col">
        <Block title={child ? "Кто сколько заработал" : "Кто сколько положил"}>
          <div className="members">
            {rows.map((c) => {
              const mine = c.member_id === viewerId;
              return (
                <div key={c.member_id} className={`mem ${mine ? "me" : ""}`}>
                  <div className="av">{avatar(c.avatar)}</div>
                  <div>
                    <div className="who">
                      {mine ? "Ты" : c.name}
                      {!child && total > 0 && ` · ${Math.round((c.points / total) * 100)}%`}
                    </div>
                    <div className="bar thin">
                      <div style={{ width: `${Math.round((c.points / max) * 100)}%` }} />
                    </div>
                  </div>
                  <span className="n">{c.points}</span>
                </div>
              );
            })}
            {!child && (
              <div className="mem">
                <span />
                <div className="who">Всего</div>
                <span className="n">{total}</span>
              </div>
            )}
          </div>
        </Block>
        <Block title="Недавно">
          {!goal.feed.length && (
            <Empty
              emoji="⭐"
              text={child ? "Сделай дело — и звёздочки появятся тут" : "Пока никто ничего не положил"}
            />
          )}
          <div className="feed">
            {goal.feed.slice(0, 4).map((item) => (
              <div key={item.created_at + item.member_id}>
                <span>{avatar(item.avatar)}</span>
                {child ? `${item.name}: ${item.title.toLowerCase()}` : `${item.name} · ${item.title}`},{" "}
                {item.points > 0 ? "+" : ""}
                {item.points}
              </div>
            ))}
          </div>
        </Block>
      </div>
    </div>
  );
}

// Достигнутые цели остаются в копилке: семья видит, на что уже накопила вместе.
// Пока прошлых целей нет или они не загрузились, блока нет, а сам экран цели работает
export function PastGoals({ viewerId }: { viewerId: string | null }) {
  const { data } = useLoad(api.pastGoals);
  if (!data?.length) return null;
  return (
    <Block title="Уже накопили">
      <div className="members">
        {data.map((goal) => (
          <div key={goal.id} className="mem">
            <div className="av">{GOAL_ICONS[goal.icon].emoji}</div>
            <div>
              <div className="who">{goal.title}</div>
              <span className="who-gave">
                {new Date(goal.reached_at).toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}
                {": "}
                {goal.contributions
                  .map((c) => `${c.member_id === viewerId ? "ты" : c.name}\u00a0${c.points}`)
                  .join(", ")}
              </span>
            </div>
            <span className="n">{goal.progress}</span>
          </div>
        ))}
      </div>
    </Block>
  );
}
