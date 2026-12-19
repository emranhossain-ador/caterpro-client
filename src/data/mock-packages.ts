import { IMG } from "@/lib/images";
import type { CateringPackage, FoodCategory, MenuItem } from "@/types";

const DISHES: Record<string, [string, FoodCategory, string, string]> = {
  salad: ["Garden Salad", "Appetizer", IMG.salad, "Seasonal greens with lemon dressing."],
  soup: ["Thai Soup", "Appetizer", IMG.soup, "Hot and sour broth with chicken."],
  kebab: ["Chicken Reshmi Kebab", "Appetizer", IMG.skewers, "Charcoal grilled, cream marinated."],
  kacchi: ["Mutton Kacchi Biryani", "Main Course", IMG.biryani, "Aromatic rice layered with tender mutton."],
  roast: ["Chicken Roast", "Main Course", IMG.curry, "Wedding-style roast in a rich gravy."],
  beef: ["Beef Rezala", "Main Course", IMG.grill, "Slow cooked in yoghurt and spices."],
  pasta: ["Creamy Herb Pasta", "Main Course", IMG.pasta, "Penne with a light herb sauce."],
  firni: ["Saffron Firni", "Dessert", IMG.sweets, "Set in clay cups with pistachio."],
  pastry: ["Assorted Pastries", "Dessert", IMG.dessert, "A selection of mini desserts."],
  borhani: ["Borhani", "Beverage", IMG.drink, "Spiced yoghurt drink."],
  coffee: ["Coffee and Tea", "Beverage", IMG.coffee, "Freshly brewed, served all session."],
};

const menu = (pkg: string, keys: string[]): MenuItem[] =>
  keys.map((k) => {
    const [name, category, image, description] = DISHES[k];
    return { id: `${pkg}-${k}`, name, category, image, description };
  });

type Row = [string, string, string, string, number, number, string, string[], string];
const rows: Row[] = [
  ["royal-wedding", "Royal Wedding Feast", "wedding", IMG.wedding, 1250, 150, "u-mgr1", ["salad", "kebab", "kacchi", "roast", "firni", "borhani"], "A full reception spread built around mutton kacchi, with uniformed servers and table setup."],
  ["emerald-reception", "Emerald Reception", "wedding", IMG.weddingTable, 950, 120, "u-mgr1", ["salad", "kacchi", "roast", "firni", "borhani"], "An elegant, classic reception menu for mid-sized weddings."],
  ["holud-evening", "Holud Evening Spread", "wedding", IMG.banquet, 650, 80, "u-mgr3", ["kebab", "beef", "firni", "borhani"], "A relaxed, colourful menu for gaye holud nights."],
  ["executive-lunch", "Executive Lunch", "corporate", IMG.corporate, 550, 30, "u-mgr2", ["salad", "soup", "roast", "pastry", "coffee"], "A tidy plated lunch for boardrooms and client visits."],
  ["conference-day", "Conference Day Package", "corporate", IMG.conference, 800, 60, "u-mgr2", ["soup", "kebab", "pasta", "pastry", "coffee"], "Lunch and refreshment breaks for a full-day conference."],
  ["office-party", "Office Celebration Box", "corporate", IMG.plated, 420, 25, "u-mgr2", ["kebab", "pasta", "pastry", "borhani"], "Individually packed meals for office celebrations."],
  ["little-stars", "Little Stars Birthday", "birthday", IMG.birthday, 450, 20, "u-mgr3", ["pasta", "kebab", "pastry", "borhani"], "Child-friendly dishes with a dessert table."],
  ["sweet-milestone", "Sweet Milestone", "birthday", IMG.cake, 700, 30, "u-mgr3", ["salad", "soup", "pasta", "pastry", "coffee"], "A grown-up birthday dinner with a generous dessert course."],
  ["garden-grill", "Garden Grill Night", "outdoor", IMG.outdoor, 900, 40, "u-mgr1", ["salad", "kebab", "beef", "pastry", "borhani"], "Live grill stations for rooftops and gardens."],
  ["riverside-picnic", "Riverside Picnic", "outdoor", IMG.spread, 500, 50, "u-mgr3", ["salad", "roast", "firni", "borhani"], "Portable service for day trips and company picnics."],
  ["family-table", "The Family Table", "family", IMG.family, 480, 15, "u-mgr1", ["salad", "roast", "beef", "firni"], "Homestyle favourites served family style."],
  ["eid-gathering", "Festive Reunion", "family", IMG.spread, 750, 25, "u-mgr1", ["kebab", "kacchi", "beef", "firni", "borhani"], "A festive menu for Eid and reunions."],
];

export const PACKAGES: CateringPackage[] = rows.map(
  ([id, name, categoryId, image, price, minGuests, managerId, keys, description]) => ({
    id, name, categoryId, image, price, minGuests, managerId, description,
    gallery: [image, IMG.spread, IMG.plated, IMG.weddingTable],
    info: "Includes crockery, serving staff and cleanup inside Dhaka city. Confirm your guest count at least 5 days before the event.",
    menu: menu(id, keys),
    available: true,
    visible: true,
  }),
);
