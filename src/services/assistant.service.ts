/**
 * Rule-based mock assistant that answers only from the package data passed in.
 * For Gemini: replace askAssistant with fetch("/api/assistant", { method: "POST", body }) and keep
 * the API key on the Express server.
 */
import { delay } from "@/lib/mock-api";
import { taka } from "@/lib/formatters";
import type { CateringPackage } from "@/types";
import { isPublic } from "./package.service";

export interface Preferences { category?: string; guests?: number; budget?: number; food?: string }
export interface AssistantReply { text: string; packageIds: string[]; preferences: Preferences }

const CATEGORY_WORDS: Record<string, RegExp> = {
  wedding: /wedding|reception|holud|walima/, corporate: /corporate|office|conference|meeting/,
  birthday: /birthday/, outdoor: /outdoor|garden|picnic|bbq|grill/, family: /family|reunion|eid/,
};
const FOOD = /kacchi|biryani|kebab|chicken|beef|mutton|pasta|dessert|firni|salad|soup/;

export function readPreferences(message: string, prev: Preferences): Preferences {
  const m = message.toLowerCase().replace(/,/g, "");
  const next = { ...prev };
  for (const [id, re] of Object.entries(CATEGORY_WORDS)) if (re.test(m)) next.category = id;
  const guests = m.match(/(\d+)\s*(guests?|people|persons?|pax)/);
  if (guests) next.guests = Number(guests[1]);
  const budget = m.match(/(?:under|below|budget(?: of| is)?|within)\s*(?:৳|tk\.?|bdt)?\s*(\d+)(k)?/) ?? m.match(/(\d+)(k)?\s*(?:bdt|taka|tk)/);
  if (budget) next.budget = Number(budget[1]) * (budget[2] ? 1000 : 1);
  const food = m.match(FOOD);
  if (food) next.food = food[0];
  return next;
}

export async function askAssistant(message: string, prev: Preferences, all: CateringPackage[]): Promise<AssistantReply> {
  await delay(800);
  const m = message.toLowerCase();
  const reply = (text: string, preferences = prev, packageIds: string[] = []) => ({ text, packageIds, preferences });

  if (/pay|payment/.test(m)) return reply("You pay only after your caterer marks the event Completed. There is no advance or partial payment. A Pay Now button then appears on the booking.");
  if (/process|how.*book|booking work/.test(m)) return reply("1. Pick a package. 2. Send your event details. 3. The caterer accepts or rejects the request. 4. They run your event. 5. You pay after it is marked Completed.");
  if (/cancel/.test(m)) return reply("You can cancel a booking while it is still Pending, from My Bookings.");

  const p = readPreferences(message, prev);
  if (!p.category && !p.guests && !p.budget && !p.food)
    return reply("Tell me your event type, guest count, total budget in BDT or a favourite dish, and I will match it against our listed packages.", p);

  const matches = all.filter(isPublic).filter((pkg) => {
    const guests = p.guests ?? pkg.minGuests;
    return (
      (!p.category || pkg.categoryId === p.category) &&
      (!p.guests || pkg.minGuests <= p.guests) &&
      (!p.budget || pkg.price * guests <= p.budget) &&
      (!p.food || pkg.menu.some((i) => `${i.name} ${i.category}`.toLowerCase().includes(p.food!)))
    );
  }).sort((a, b) => a.price - b.price).slice(0, 3);

  const summary = [p.category, p.guests && `${p.guests} guests`, p.budget && `budget ${taka(p.budget)}`, p.food].filter(Boolean).join(", ");
  if (!matches.length) return reply(`No listed package matches ${summary}. Try a higher budget or fewer filters, or say "start over".`, /start over/.test(m) ? {} : p);
  const lines = matches.map((x) => `${x.name}: ${taka(x.price)} per person, minimum ${x.minGuests}${p.guests ? `, total ${taka(x.price * p.guests)}` : ""}`);
  return reply(`For ${summary}:\n${lines.join("\n")}\nA caterer still has to accept your date.`, p, matches.map((x) => x.id));
}
