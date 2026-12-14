"use client";

import { useActionState, useState } from "react";
import { CheckboxField, FormFooter, SaveButton, TextAreaField, TextField } from "@/features/teaching/components/form-kit";
import { IDLE } from "@/features/teaching/schemas";
import { createCategoryAction, updateCategoryAction } from "../actions";

type Category = { id: string; name: string; slug: string; description: string | null; sort_order: number; is_active: boolean };

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function CategoryForm({ category }: { category?: Category }) {
  const [state, action] = useActionState(category ? updateCategoryAction : createCategoryAction, IDLE);
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(category));
  // After a successful create the form is cleared (new key); clear the slug too.
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    if (!category && state.status === "success") {
      setSlug("");
      setSlugTouched(false);
    }
  }
  return (
    <form action={action} className="grid gap-3" key={category ? undefined : state.status === "success" ? state.message : "new"}>
      {category ? <input type="hidden" name="categoryId" value={category.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label="Name"
          name="name"
          state={state}
          required
          maxLength={80}
          defaultValue={category?.name}
          onChange={(e) => {
            if (!slugTouched) setSlug(slugify(e.target.value));
          }}
        />
        <TextField
          label="URL slug"
          name="slug"
          state={state}
          required
          maxLength={80}
          value={slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(e.target.value);
          }}
          hint={category ? "Changing it breaks old links to this category." : undefined}
        />
      </div>
      <TextAreaField label="Description" name="description" state={state} rows={2} maxLength={1000} defaultValue={category?.description ?? ""} />
      <div className="grid items-end gap-3 sm:grid-cols-[160px_1fr]">
        <TextField label="Sort order" name="sortOrder" type="number" state={state} defaultValue={category?.sort_order ?? 0} min={-1000} max={1000} />
        <CheckboxField label="Visible on the site" name="isActive" defaultChecked={category?.is_active ?? true} />
      </div>
      <FormFooter state={state}>
        <SaveButton>{category ? "Save" : "Create category"}</SaveButton>
      </FormFooter>
    </form>
  );
}
