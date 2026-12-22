import { format, parseISO } from "date-fns";

export const taka = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;
export const day = (iso: string) => format(parseISO(iso), "d MMM yyyy");
/** Formats a 24-hour "HH:MM" time as 12-hour with AM/PM (e.g. "14:30" → "2:30 PM"). */
export const clock = (time: string) => {
  const [hours, minutes = "00"] = time.split(":");
  const hour = Number(hours);
  if (!/^\d{1,2}$/.test(hours) || Number.isNaN(hour)) return time;
  return `${hour % 12 || 12}:${minutes} ${hour >= 12 ? "PM" : "AM"}`;
};
/** Formats an event slot as a 12-hour range (e.g. "5:00 PM – 10:00 PM"); falls back to the start time. */
export const timeRange = (start: string, end?: string | null) =>
  end ? `${clock(start)} – ${clock(end)}` : clock(start);
export const titleCase = (s: string) =>
  s.split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
