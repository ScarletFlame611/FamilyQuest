import type { AgeGroup, GoalIcon, RewardIcon, TaskIcon } from "./api/types";

// Картинки лежат в pictures/ под именем иконки; что у каждой иконки дела есть
// картинка, проверяет тест каталога
const PICTURES = import.meta.glob<string>("./pictures/*.webp", { eager: true, import: "default" });
const picture = (name: string) => PICTURES[`./pictures/${name}.webp`];

// Картинка показывает само действие с персонажем: на тесте с детьми такие картинки
// узнавали лучше, чем значки предметов, поэтому у каждого дела она идёт вместо эмодзи.
// Эмодзи остаются у наград и целей
export type Look = { emoji: string; tint: string; label: string; picture?: string };

// Тип Record по перечню из OpenAPI: новая иконка на бэкенде без картинки здесь
// не соберётся, поэтому список иконок у фронтенда и бэкенда один
export const TASK_ICONS: Record<TaskIcon, Look> = {
  toys: { emoji: "🧸", tint: "#ffe6d2", label: "Игрушки", picture: picture("toys") },
  cat: { emoji: "🐱", tint: "#fff0c2", label: "Питомец", picture: picture("cat") },
  plant: { emoji: "🪴", tint: "#dcf3e2", label: "Цветы", picture: picture("plant") },
  trash: { emoji: "🗑️", tint: "#e3ecff", label: "Мусор", picture: picture("trash") },
  dishes: { emoji: "🍽️", tint: "#ffe2ea", label: "Посуда", picture: picture("dishes") },
  socks: { emoji: "🧦", tint: "#ece6ff", label: "Носки", picture: picture("socks") },
  bed: { emoji: "🛏️", tint: "#e3ecff", label: "Кровать", picture: picture("bed") },
  laundry: { emoji: "🧺", tint: "#ffe6d2", label: "Стирка", picture: picture("laundry") },
  shopping: { emoji: "🛒", tint: "#fff0c2", label: "Магазин", picture: picture("shopping") },
  mop: { emoji: "🧽", tint: "#dcf3e2", label: "Уборка", picture: picture("mop") },
  iron: { emoji: "👕", tint: "#ece6ff", label: "Одежда", picture: picture("iron") },
  tools: { emoji: "🔧", tint: "#e3ecff", label: "Ремонт", picture: picture("tools") },
  vacuum: { emoji: "🧹", tint: "#ffe2ea", label: "Пылесос", picture: picture("vacuum") },
  cooking: { emoji: "🍳", tint: "#fff0c2", label: "Готовка", picture: picture("cooking") },
  homework: { emoji: "📚", tint: "#e3ecff", label: "Уроки", picture: picture("homework") },
  reading: { emoji: "📖", tint: "#dcf3e2", label: "Чтение", picture: picture("reading") },
  backpack: { emoji: "🎒", tint: "#ffe6d2", label: "Рюкзак", picture: picture("backpack") },
  sport: { emoji: "⚽", tint: "#dcf3e2", label: "Спорт", picture: picture("sport") },
  music: { emoji: "🎹", tint: "#ece6ff", label: "Музыка", picture: picture("music") },
  morning: { emoji: "⏰", tint: "#fff0c2", label: "Утро", picture: picture("morning") },
  sleep: { emoji: "🌙", tint: "#ece6ff", label: "Сон", picture: picture("sleep") },
  teeth: { emoji: "🪥", tint: "#e3ecff", label: "Зубы", picture: picture("teeth") },
  walk: { emoji: "🌳", tint: "#dcf3e2", label: "Прогулка", picture: picture("walk") },
  call: { emoji: "📞", tint: "#ffe2ea", label: "Звонок", picture: picture("call") },
  baby: { emoji: "👶", tint: "#ffe6d2", label: "Малыш", picture: picture("baby") },
  water_plant: { emoji: "🪴", tint: "#dcf3e2", label: "Полить цветок", picture: picture("water_plant") },
  walk_dog: { emoji: "🐕", tint: "#fff0c2", label: "Погулять с собакой", picture: picture("walk_dog") },
  fold_laundry: { emoji: "🧺", tint: "#ffe6d2", label: "Сложить бельё", picture: picture("fold_laundry") },
  sweep: { emoji: "🧹", tint: "#dcf3e2", label: "Подмести", picture: picture("sweep") },
  dog: { emoji: "🐕", tint: "#fff0c2", label: "Собака", picture: picture("dog") },
  games: { emoji: "🎮", tint: "#ece6ff", label: "Игры", picture: picture("games") },
  meal: { emoji: "🍔", tint: "#ffe6d2", label: "Еда", picture: picture("meal") },
  treat: { emoji: "🍦", tint: "#ffe2ea", label: "Сладкое", picture: picture("treat") },
  gift: { emoji: "🎁", tint: "#ece6ff", label: "Подарок", picture: picture("gift") },
};

export const REWARD_ICONS: Record<RewardIcon, Look> = {
  ice_cream: { emoji: "🍦", tint: "#fff0c2", label: "Мороженое" },
  cartoon: { emoji: "📺", tint: "#e3ecff", label: "Мультфильм" },
  markers: { emoji: "🖍️", tint: "#ffe2ea", label: "Фломастеры" },
  puzzle: { emoji: "🧩", tint: "#dcf3e2", label: "Пазл" },
  park: { emoji: "🎡", tint: "#ece6ff", label: "Парк" },
  construction_set: { emoji: "🧱", tint: "#ffe6d2", label: "Конструктор" },
};

export const GOAL_ICONS: Record<GoalIcon, Look> = {
  tent: { emoji: "🏕️", tint: "#ece6ff", label: "Поход" },
  bicycle: { emoji: "🚲", tint: "#dcf3e2", label: "Велосипед" },
  zoo: { emoji: "🦁", tint: "#fff0c2", label: "Зоопарк" },
  cinema: { emoji: "🎬", tint: "#e3ecff", label: "Кино" },
  pizza: { emoji: "🍕", tint: "#ffe6d2", label: "Пицца" },
  board_game: { emoji: "🎲", tint: "#ffe2ea", label: "Настолка" },
  sea: { emoji: "🌊", tint: "#e3ecff", label: "Море" },
};

// Аватар ребёнка выбирают из зверят: младший узнаёт себя по картинке, а не по имени
export const CHILD_AVATARS: Record<string, { emoji: string; label: string }> = {
  fox: { emoji: "🦊", label: "Лиса" },
  panda: { emoji: "🐼", label: "Панда" },
  cat: { emoji: "🐱", label: "Кот" },
  bear: { emoji: "🐻", label: "Медведь" },
  rabbit: { emoji: "🐰", label: "Заяц" },
  frog: { emoji: "🐸", label: "Лягушка" },
  tiger: { emoji: "🐯", label: "Тигр" },
  owl: { emoji: "🦉", label: "Сова" },
};

const AVATARS: Record<string, string> = {
  woman: "👩",
  man: "👨",
  ...Object.fromEntries(Object.entries(CHILD_AVATARS).map(([id, look]) => [id, look.emoji])),
};

export function avatar(id: string): string {
  return AVATARS[id] ?? "🙂";
}

export type TaskPreset = { title: string; icon: TaskIcon; points: number };

// Готовые дела по возрасту ребёнка: взрослый выбирает одно, и форма заполняется,
// но название, иконку и цену можно поменять перед сохранением
export const TASK_PRESETS: Record<AgeGroup, TaskPreset[]> = {
  "6-7": [
    { title: "Убрать игрушки", icon: "toys", points: 10 },
    { title: "Заправить кровать", icon: "bed", points: 5 },
    { title: "Отнести грязную одежду в корзину", icon: "laundry", points: 5 },
    { title: "Разложить носки по парам", icon: "socks", points: 5 },
    { title: "Полить цветок", icon: "water_plant", points: 5 },
    { title: "Помочь накрыть на стол", icon: "dishes", points: 5 },
    { title: "Убрать свою тарелку со стола", icon: "dishes", points: 5 },
    { title: "Вытереть пыль", icon: "mop", points: 5 },
    { title: "Повесить куртку и поставить обувь на место", icon: "iron", points: 5 },
    { title: "Приготовить одежду на завтра", icon: "iron", points: 5 },
    { title: "Собрать рюкзак", icon: "backpack", points: 5 },
    { title: "Сделать домашнее задание", icon: "homework", points: 10 },
    { title: "Выучить стихотворение", icon: "homework", points: 10 },
    { title: "Почитать книгу", icon: "reading", points: 10 },
    { title: "Собраться утром без напоминаний", icon: "morning", points: 5 },
    { title: "Лечь спать вовремя", icon: "sleep", points: 5 },
    { title: "Почистить зубы утром и вечером", icon: "teeth", points: 5 },
    { title: "Погулять на улице", icon: "walk", points: 10 },
    { title: "Сделать зарядку", icon: "sport", points: 5 },
    { title: "Позвонить бабушке или дедушке", icon: "call", points: 5 },
  ],
  "8-10": [
    { title: "Убрать в своей комнате", icon: "toys", points: 15 },
    { title: "Покормить кота", icon: "cat", points: 5 },
    { title: "Пропылесосить свою комнату", icon: "vacuum", points: 15 },
    { title: "Вынести мусор", icon: "trash", points: 10 },
    { title: "Разложить продукты после магазина", icon: "shopping", points: 10 },
    { title: "Сложить чистое бельё", icon: "fold_laundry", points: 10 },
    { title: "Помыть свою посуду", icon: "dishes", points: 5 },
    { title: "Помочь с готовкой", icon: "cooking", points: 10 },
    { title: "Приготовить одежду на завтра", icon: "iron", points: 5 },
    { title: "Собрать рюкзак", icon: "backpack", points: 5 },
    { title: "Сделать домашнее задание", icon: "homework", points: 15 },
    { title: "Выучить стихотворение", icon: "homework", points: 10 },
    { title: "Повторить слова или таблицу умножения", icon: "homework", points: 10 },
    { title: "Почитать книгу", icon: "reading", points: 10 },
    { title: "Позаниматься музыкой", icon: "music", points: 10 },
    { title: "Собраться утром без напоминаний", icon: "morning", points: 5 },
    { title: "Лечь спать вовремя", icon: "sleep", points: 5 },
    { title: "Погулять на улице", icon: "walk", points: 10 },
    { title: "Сделать зарядку", icon: "sport", points: 5 },
    { title: "Позвонить бабушке или дедушке", icon: "call", points: 5 },
    { title: "Поиграть с младшим братом или сестрой", icon: "baby", points: 10 },
  ],
  "11-13": [
    { title: "Сменить постельное бельё", icon: "bed", points: 15 },
    { title: "Загрузить посудомойку", icon: "dishes", points: 10 },
    { title: "Разобрать посудомойку", icon: "dishes", points: 10 },
    { title: "Помыть посуду", icon: "dishes", points: 15 },
    { title: "Запустить стирку", icon: "laundry", points: 10 },
    { title: "Погладить свою одежду", icon: "iron", points: 15 },
    { title: "Пропылесосить квартиру", icon: "vacuum", points: 20 },
    { title: "Помыть пол", icon: "mop", points: 20 },
    { title: "Приготовить завтрак", icon: "cooking", points: 20 },
    { title: "Погулять с собакой", icon: "walk_dog", points: 15 },
    { title: "Сходить в магазин", icon: "shopping", points: 15 },
    { title: "Сделать домашнее задание", icon: "homework", points: 15 },
    { title: "Почитать книгу", icon: "reading", points: 10 },
    { title: "Позаниматься спортом", icon: "sport", points: 10 },
    { title: "Позаниматься музыкой", icon: "music", points: 10 },
    { title: "Собраться утром без напоминаний", icon: "morning", points: 5 },
    { title: "Погулять на улице", icon: "walk", points: 10 },
    { title: "Позвонить бабушке или дедушке", icon: "call", points: 5 },
    { title: "Присмотреть за младшим", icon: "baby", points: 20 },
  ],
};
