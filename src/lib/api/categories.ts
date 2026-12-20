import { apiRequest } from "./client";

export type Category = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateCategoryInput = {
  name: string;
  description?: string;
  image?: string;
};

export type UpdateCategoryInput = Partial<CreateCategoryInput> & {
  isActive?: boolean;
};

export function getCategories() {
  return apiRequest<Category[]>("/categories");
}

export function createCategory(input: CreateCategoryInput) {
  return apiRequest<Category>("/categories", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateCategory(id: string, input: UpdateCategoryInput) {
  return apiRequest<Category>(`/categories/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteCategory(id: string) {
  return apiRequest<Category>(`/categories/${id}`, {
    method: "DELETE",
  });
}
