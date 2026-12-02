import type { AgeGroup, GoalIcon, RewardIcon, TaskIcon } from "./api/types";

// Картинки лежат в pictures/ под именем своей иконки
const PICTURES = import.meta.glob<string>("./pictures/*.webp", { eager: true, import: "default" });
const picture = (name: string) => PICTURES[`./pictures/${name}.webp`];

// Картинка показывает само действие с персонажем: на тесте с детьми такие картинки
// узнавали лучше, чем значки предметов. Взрослый выбирает к делу любую картинку или
// любой значок, название дела их не ограничивает
export type Look = { emoji: string; tint: string; label: string; picture?: string };

// Тип Record по перечню из OpenAPI: новая иконка на бэкенде без картинки здесь
// не соберётся, поэтому список иконок у фронтенда и бэкенда один
export const TASK_ICONS: Record<TaskIcon, Look> = {
  toys: { emoji: "🧸", tint: "#ffe6d2", label: "Игрушки" },
  cat: { emoji: "🐱", tint: "#fff0c2", label: "Питомец" },
  plant: { emoji: "🪴", tint: "#dcf3e2", label: "Цветы" },
  trash: { emoji: "🗑️", tint: "#e3ecff", label: "Мусор" },
  dishes: { emoji: "🍽️", tint: "#ffe2ea", label: "Посуда" },
  socks: { emoji: "🧦", tint: "#ece6ff", label: "Носки" },
  bed: { emoji: "🛏️", tint: "#e3ecff", label: "Кровать" },
  laundry: { emoji: "🧺", tint: "#ffe6d2", label: "Стирка" },
  shopping: { emoji: "🛒", tint: "#fff0c2", label: "Магазин" },
  mop: { emoji: "🧽", tint: "#dcf3e2", label: "Уборка" },
  iron: { emoji: "👕", tint: "#ece6ff", label: "Одежда" },
  tools: { emoji: "🔧", tint: "#e3ecff", label: "Ремонт" },
  vacuum: { emoji: "🧹", tint: "#ffe2ea", label: "Пылесос" },
  cooking: { emoji: "🍳", tint: "#fff0c2", label: "Готовка" },
  homework: { emoji: "📚", tint: "#e3ecff", label: "Уроки" },
  reading: { emoji: "📖", tint: "#dcf3e2", label: "Чтение" },
  backpack: { emoji: "🎒", tint: "#ffe6d2", label: "Рюкзак" },
  sport: { emoji: "⚽", tint: "#dcf3e2", label: "Спорт" },
  music: { emoji: "🎹", tint: "#ece6ff", label: "Музыка" },
  morning: { emoji: "⏰", tint: "#fff0c2", label: "Утро" },
  sleep: { emoji: "🌙", tint: "#ece6ff", label: "Сон" },
  teeth: { emoji: "🪥", tint: "#e3ecff", label: "Зубы" },
  walk: { emoji: "🌳", tint: "#dcf3e2", label: "Прогулка" },
  call: { emoji: "📞", tint: "#ffe2ea", label: "Звонок" },
  baby: { emoji: "👶", tint: "#ffe6d2", label: "Малыш" },
  tidy_toys: { emoji: "🧸", tint: "#ffe6d2", label: "Убрать игрушки", picture: picture("tidy_toys") },
  feed_cat: { emoji: "🐱", tint: "#fff0c2", label: "Покормить кота", picture: picture("feed_cat") },
  water_plant: { emoji: "🪴", tint: "#dcf3e2", label: "Полить цветок", picture: picture("water_plant") },
  take_out_trash: { emoji: "🗑️", tint: "#e3ecff", label: "Вынести мусор", picture: picture("take_out_trash") },
  wash_dishes: { emoji: "🍽️", tint: "#ffe2ea", label: "Помыть посуду", picture: picture("wash_dishes") },
  pair_socks: { emoji: "🧦", tint: "#ece6ff", label: "Разобрать носки", picture: picture("pair_socks") },
  make_bed: { emoji: "🛏️", tint: "#e3ecff", label: "Заправить кровать", picture: picture("make_bed") },
  fold_laundry: { emoji: "🧺", tint: "#ffe6d2", label: "Сложить бельё", picture: picture("fold_laundry") },
  go_shopping: { emoji: "🛒", tint: "#fff0c2", label: "Сходить в магазин", picture: picture("go_shopping") },
  mop_floor: { emoji: "🧽", tint: "#dcf3e2", label: "Помыть пол", picture: picture("mop_floor") },
  iron_clothes: { emoji: "👕", tint: "#ece6ff", label: "Погладить", picture: picture("iron_clothes") },
  fix_tap: { emoji: "🔧", tint: "#e3ecff", label: "Починить", picture: picture("fix_tap") },
  vacuum_floor: { emoji: "🧹", tint: "#ffe2ea", label: "Пылесосить", picture: picture("vacuum_floor") },
  cook_food: { emoji: "🍳", tint: "#fff0c2", label: "Готовить", picture: picture("cook_food") },
  do_homework: { emoji: "📚", tint: "#e3ecff", label: "Сделать уроки", picture: picture("do_homework") },
  read_book: { emoji: "📖", tint: "#dcf3e2", label: "Почитать книгу", picture: picture("read_book") },
  pack_backpack: { emoji: "🎒", tint: "#ffe6d2", label: "Собрать рюкзак", picture: picture("pack_backpack") },
  play_ball: { emoji: "⚽", tint: "#dcf3e2", label: "Поиграть в мяч", picture: picture("play_ball") },
  play_music: { emoji: "🎹", tint: "#ece6ff", label: "Музыка", picture: picture("play_music") },
  wake_up: { emoji: "⏰", tint: "#fff0c2", label: "Проснуться", picture: picture("wake_up") },
  go_to_sleep: { emoji: "🌙", tint: "#ece6ff", label: "Лечь спать", picture: picture("go_to_sleep") },
  brush_teeth: { emoji: "🪥", tint: "#e3ecff", label: "Почистить зубы", picture: picture("brush_teeth") },
  go_walk: { emoji: "🌳", tint: "#dcf3e2", label: "Погулять", picture: picture("go_walk") },
  phone_call: { emoji: "📞", tint: "#ffe2ea", label: "Позвонить", picture: picture("phone_call") },
  help_baby: { emoji: "👶", tint: "#ffe6d2", label: "Помочь с малышом", picture: picture("help_baby") },
  walk_dog: { emoji: "🐕", tint: "#fff0c2", label: "Погулять с собакой", picture: picture("walk_dog") },
  sweep: { emoji: "🧹", tint: "#dcf3e2", label: "Подмести", picture: picture("sweep") },
  games: { emoji: "🎮", tint: "#ece6ff", label: "Поиграть", picture: picture("games") },
  meal: { emoji: "🍔", tint: "#ffe6d2", label: "Поесть", picture: picture("meal") },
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
