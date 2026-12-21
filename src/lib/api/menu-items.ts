import { apiRequest } from "./client";

export type MenuCategory = "APPETIZER" | "MAIN_COURSE" | "DESSERT" | "BEVERAGE";

export const MENU_CATEGORY_OPTIONS: { value: MenuCategory; label: string }[] = [
  { value: "APPETIZER", label: "Appetizer" },
  { value: "MAIN_COURSE", label: "Main Course" },
  { value: "DESSERT", label: "Dessert" },
  { value: "BEVERAGE", label: "Beverage" },
];

export type MenuItemRecord = {
  _id: string;
  manager: string;
  name: string;
  description?: string;
  image?: string;
  category: MenuCategory;
  isAvailable?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateMenuItemInput = {
  /** ManagerProfile _id */
  manager: string;
  name: string;
  description?: string;
  image?: string;
  category: MenuCategory;
  isAvailable?: boolean;
};

export type UpdateMenuItemInput = Partial<Omit<CreateMenuItemInput, "manager">>;

export function getMenuItems(managerId?: string) {
  const query = managerId ? `?manager=${encodeURIComponent(managerId)}` : "";
  return apiRequest<MenuItemRecord[]>(`/menu-items${query}`);
}

export function getMenuItemById(id: string) {
  return apiRequest<MenuItemRecord>(`/menu-items/${encodeURIComponent(id)}`);
}

export function createMenuItem(input: CreateMenuItemInput) {
  return apiRequest<MenuItemRecord>("/menu-items", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateMenuItem(id: string, input: UpdateMenuItemInput) {
  return apiRequest<MenuItemRecord>(`/menu-items/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteMenuItem(id: string) {
  return apiRequest<MenuItemRecord>(`/menu-items/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
