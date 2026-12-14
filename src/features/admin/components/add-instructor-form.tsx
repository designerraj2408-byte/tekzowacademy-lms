"use client";

import { useActionState } from "react";
import { FormFooter, SaveButton, SelectField } from "@/features/teaching/components/form-kit";
import { IDLE } from "@/features/teaching/schemas";
import { setCourseInstructorAction } from "../actions";

export function AddInstructorForm({ courseId, teachers }: { courseId: string; teachers: { id: string; label: string }[] }) {
  const [state, action] = useActionState(setCourseInstructorAction, IDLE);
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="add" value="1" />
      <SelectField
        label="Teacher"
        name="userId"
        state={state}
        defaultValue=""
        options={[{ value: "", label: "Choose a teacher…" }, ...teachers.map((t) => ({ value: t.id, label: t.label }))]}
      />
      <FormFooter state={state}>
        <SaveButton>Assign teacher</SaveButton>
      </FormFooter>
    </form>
  );
}
