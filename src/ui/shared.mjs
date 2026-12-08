import { Bookmark, Play, Check, X } from "lucide-react";
export const statuses = {
  planned: "Буду смотреть",
  watching: "Смотрю",
  completed: "Просмотрено",
  dropped: "Не досмотрел",
};
export const statusIcons = {
  planned: Bookmark,
  watching: Play,
  completed: Check,
  dropped: X,
};
export const plural = (n, one, two, many) =>
  `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? two : many}`;
export const routeNow = () => location.hash.slice(1) || "catalog";
export const go = (route) => {
  location.hash = route;
};
