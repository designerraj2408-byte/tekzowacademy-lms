"use client";

import { useActionState } from "react";
import { createCourseAction } from "../actions";
import { IDLE } from "../schemas";
import { FormFooter, SaveButton, SelectField, TextField } from "./form-kit";

export function NewCourseForm({ categories }: { categories: { id: string; name: string }[] }) {
  const [state, action] = useActionState(createCourseAction, IDLE);
  return (
    <form action={action} className="grid gap-4">
      <TextField label="Course title" name="title" state={state} required minLength={3} maxLength={160} placeholder="e.g. Full-Stack Web Development" />
      <SelectField
        label="Category"
        name="categoryId"
        state={state}
        required
        defaultValue=""
        options={[{ value: "", label: "Choose a category…" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
      />
      <FormFooter state={state}>
        <SaveButton>Create draft</SaveButton>
      </FormFooter>
    </form>
  );
}
