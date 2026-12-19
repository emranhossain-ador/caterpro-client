import { format, parseISO } from "date-fns";

export const taka = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;
export const day = (iso: string) => format(parseISO(iso), "d MMM yyyy");
export const titleCase = (s: string) =>
  s.split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
