import { IMG } from "@/lib/images";
import type { Category } from "@/types";

export const CATEGORIES: Category[] = [
  { id: "wedding", name: "Wedding Catering", description: "Holud, reception and walima menus with full service.", image: IMG.wedding },
  { id: "corporate", name: "Corporate Catering", description: "Meetings, launches and conferences, served on time.", image: IMG.conference },
  { id: "birthday", name: "Birthday Catering", description: "Party food and cakes for every age.", image: IMG.birthday },
  { id: "outdoor", name: "Outdoor Event Catering", description: "Live grills and stations for gardens and rooftops.", image: IMG.outdoor },
  { id: "family", name: "Family Gathering Catering", description: "Homestyle spreads for dinners and reunions.", image: IMG.family },
];
