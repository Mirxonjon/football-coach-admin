import type { DrillDiagram } from "@/lib/api-types";

/** Qualities a drill develops — same keys and labels as the user site (ProFootball/skills.ts). */
export const PF_SKILLS: Record<string, readonly [string, string]> = {
  drib: ["To'p bilan yurish va dribling", 'Ведение и дриблинг'],
  pass: ['Pas berish', 'Передача мяча'],
  touch: ["To'pni qabul qilish", 'Приём мяча'],
  shoot: ['Zarba va yakunlash', 'Удар и завершение'],
  cross: ['Oshirma va uzun pas', 'Навес и длинная передача'],
  head: ["Bosh bilan o'yin", 'Игра головой'],
  duel: ['Yakkama-yakka kurash (1×1)', 'Единоборство 1×1'],
  vision: ["Atrofni ko'rish (skanerlash)", 'Обзор (сканирование)'],
  decide: ['Tez qaror qabul qilish', 'Быстрые решения'],
  position: ['Joy tanlash', 'Выбор позиции'],
  support: ['Ochilish va yordam', 'Открывание и поддержка'],
  team: ["Jamoaviy o'yin", 'Командная игра'],
  press: ['Pressing', 'Прессинг'],
  defend: ['Himoya', 'Оборона'],
  trans: ["Hujum va himoyaga tez o'tish", 'Быстрый переход атака–оборона'],
  speed: ['Tezlik', 'Скорость'],
  agil: ['Chaqqonlik', 'Ловкость'],
  coord: ['Koordinatsiya va muvozanat', 'Координация и баланс'],
  react: ['Reaksiya', 'Реакция'],
  endur: ['Chidamlilik', 'Выносливость'],
  power: ['Kuch va sakrash', 'Сила и прыгучесть'],
  focus: ['Diqqat', 'Внимание'],
  joy: ["Zavq va o'ziga ishonch", 'Удовольствие и уверенность'],
  comm: ['Muloqot', 'Общение на поле'],
  gk: ['Darvozabon texnikasi', 'Техника вратаря'],
  core: ['Tana (korpus) mushaklari', 'Мышцы корпуса'],
  flex: ['Egiluvchanlik', 'Гибкость'],
  injury: ['Jarohatlar profilaktikasi', 'Профилактика травм'],
};

/** PF static diagram types (the user site draws a picture for each). */
export const PF_DIAGRAMS: { key: DrillDiagram; uz: string; ru: string }[] = [
  { key: "pass", uz: "Pas", ru: "Пас" },
  { key: "dribble", uz: "Dribling", ru: "Дриблинг" },
  { key: "rondo", uz: "Rondo", ru: "Рондо" },
  { key: "smallgame", uz: "Kichik o'yin", ru: "Малая игра" },
  { key: "shoot", uz: "Zarba", ru: "Удар" },
  { key: "duel", uz: "Yakkama-yakka", ru: "Единоборство" },
  { key: "overload", uz: "Ko'pchilik (overload)", ru: "Численное большинство" },
  { key: "sprint", uz: "Sprint", ru: "Спринт" },
  { key: "warmup", uz: "Badan qizdirish", ru: "Разминка" },
  { key: "gk", uz: "Darvozabon", ru: "Вратарь" },
];

export const MAX_POINTS = 30;
export const MAX_BENEFIT_SKILLS = 6;
