"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { z } from "zod";
import { ConfirmDialog, EmptyState, Field } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { useStore } from "@/hooks/use-store";
import { FOOD_CATEGORIES } from "@/lib/constants";
import { uid } from "@/lib/utils";
import type { CateringPackage, FoodCategory, MenuItem } from "@/types";
import { ImageUpload } from "./image-upload";

const schema = z.object({
  name: z.string().trim().min(3, "Enter a package name"),
  description: z.string().trim().min(10, "Write at least 10 characters"),
  categoryId: z.string().min(1, "Choose a category"),
  price: z.coerce.number().int("Whole taka only").min(50, "At least ৳50").max(100000, "Too high"),
  minGuests: z.coerce.number().int("Whole numbers only").min(1, "At least 1").max(5000, "Too high"),
  info: z.string().max(600, "Keep it under 600 characters"),
});
type Values = { name: string; description: string; categoryId: string; price: number; minGuests: number; info: string };

function MenuItemEditor({ item, onSave }: { item: MenuItem; onSave: (m: MenuItem) => void }) {
  const [draft, setDraft] = useState(item);
  const [error, setError] = useState("");
  return (
    <form noValidate className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      e.stopPropagation();
      if (draft.name.trim().length < 2) return setError("Enter the item name");
      onSave({ ...draft, name: draft.name.trim() });
    }}>
      <Field label="Item name" htmlFor="m-name" error={error}><Input id="m-name" value={draft.name} aria-invalid={!!error} onChange={(e) => { setDraft({ ...draft, name: e.target.value }); setError(""); }} /></Field>
      <Field label="Food category" htmlFor="m-cat"><NativeSelect id="m-cat" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as FoodCategory })}>{FOOD_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</NativeSelect></Field>
      <Field label="Description" htmlFor="m-desc"><Textarea id="m-desc" maxLength={200} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></Field>
      <ImageUpload label="Item image" value={draft.image} onChange={(image) => setDraft((d) => ({ ...d, image }))} />
      <Button type="submit" className="w-full">Save item</Button>
    </form>
  );
}

export function PackageForm({ initial, managerId, returnTo }: { initial?: CateringPackage; managerId: string; returnTo: string }) {
  const { categories, savePackage } = useStore();
  const router = useRouter();
  const [image, setImage] = useState(initial?.image ?? "");
  const [available, setAvailable] = useState(initial?.available ?? true);
  const [menu, setMenu] = useState<MenuItem[]>(initial?.menu ?? []);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [problems, setProblems] = useState({ image: "", menu: "" });
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema) as never,
    defaultValues: initial
      ? { name: initial.name, description: initial.description, categoryId: initial.categoryId, price: initial.price, minGuests: initial.minGuests, info: initial.info }
      : { name: "", description: "", categoryId: "", price: 500, minGuests: 20, info: "" },
  });
  const props = (k: keyof Values) => ({ id: k, "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-error` : undefined, ...register(k) });

  const submit = handleSubmit((values) => {
    const next = { image: image ? "" : "Add a package image", menu: menu.length ? "" : "Add at least one menu item" };
    setProblems(next);
    if (next.image || next.menu) return void toast.error(next.image || next.menu);
    const gallery = [image, ...(initial?.gallery.filter((g) => g !== initial.image && g !== image) ?? [])];
    savePackage({ ...values, id: initial?.id ?? uid("PKG"), image, gallery, menu, available, visible: initial?.visible ?? true, managerId });
    toast.success(initial ? "Package updated" : "Package created");
    router.push(returnTo);
  });

  return (
    <>
      <form noValidate onSubmit={submit} className="max-w-4xl space-y-5">
        <Card>
          <CardTitle>1. Basics</CardTitle>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Package name" htmlFor="name" error={errors.name?.message}><Input {...props("name")} /></Field>
            <Field label="Category" htmlFor="categoryId" error={errors.categoryId?.message}><NativeSelect {...props("categoryId")}><option value="">Select…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</NativeSelect></Field>
            <Field label="Description" htmlFor="description" error={errors.description?.message} className="sm:col-span-2"><Textarea {...props("description")} /></Field>
            <div className="sm:col-span-2"><ImageUpload label="Package image" value={image} onChange={(v) => { setImage(v); setProblems((p) => ({ ...p, image: "" })); }} />{problems.image && <p role="alert" className="mt-1 text-xs text-danger">{problems.image}</p>}</div>
          </div>
        </Card>
        <Card>
          <CardTitle>2. Pricing and capacity</CardTitle>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Price per person (৳)" htmlFor="price" error={errors.price?.message}><Input type="number" {...props("price")} /></Field>
            <Field label="Minimum guest count" htmlFor="minGuests" error={errors.minGuests?.message}><Input type="number" {...props("minGuests")} /></Field>
            <Field label="Additional information" htmlFor="info" error={errors.info?.message} className="sm:col-span-2"><Textarea {...props("info")} /></Field>
            <label className="flex items-center gap-3 text-sm"><Switch checked={available} onCheckedChange={setAvailable} /> Available for booking</label>
          </div>
          {initial && <p className="mt-3 text-xs text-muted-foreground">A price change applies to new requests only. Existing bookings keep their price.</p>}
        </Card>
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="mb-0">3. Menu ({menu.length})</CardTitle>
            <Button size="sm" onClick={() => setEditing({ id: uid("M"), name: "", description: "", image: "", category: "Appetizer" })}><Plus /> Add menu item</Button>
          </div>
          {problems.menu && !menu.length && <p role="alert" className="mb-3 text-xs text-danger">{problems.menu}</p>}
          {!menu.length ? <EmptyState title="No menu items yet" text="Add the dishes and drinks included in this package." /> : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {menu.map((m) => (
                <li key={m.id} className="flex gap-3 rounded-xl border p-3 animate-[rise_.25s_ease]">
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-lg"><SafeImage src={m.image} alt={m.name} sizes="64px" /></div>
                  <div className="min-w-0 flex-1"><p className="truncate font-medium">{m.name}</p><p className="text-xs text-gold-ink">{m.category}</p><p className="line-clamp-2 text-xs text-muted-foreground">{m.description}</p></div>
                  <div className="flex flex-col">
                    <Button size="icon" variant="ghost" aria-label={`Edit ${m.name}`} onClick={() => setEditing(m)}><Pencil /></Button>
                    <ConfirmDialog destructive title={`Remove ${m.name}?`} description="The change applies when you save the package." confirmLabel="Remove"
                      trigger={<Button size="icon" variant="ghost" aria-label={`Remove ${m.name}`}><Trash2 /></Button>}
                      onConfirm={() => setMenu((list) => list.filter((x) => x.id !== m.id))} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <div className="flex gap-2">
          <Button type="submit" size="lg">{initial ? "Save changes" : "Create package"}</Button>
          <Button asChild size="lg" variant="outline"><Link href={returnTo}>Cancel</Link></Button>
        </div>
      </form>
      <Dialog open={!!editing} onOpenChange={(open: boolean) => { if (!open) setEditing(null); }}>
        {editing && (
          <DialogContent title={menu.some((m) => m.id === editing.id) ? "Edit menu item" : "Add menu item"}>
            <MenuItemEditor item={editing} onSave={(item) => {
              setMenu((list) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]));
              setEditing(null);
            }} />
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
