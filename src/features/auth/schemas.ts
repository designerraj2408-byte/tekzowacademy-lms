import { z } from "zod";

// Trim/lowercase first, then validate, so pasted addresses with spaces work.
const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, { error: "Use 254 characters or fewer." })
  .pipe(z.email({ error: "Enter a valid email address." }));

// Mirrors supabase/config.jsonc: minimum 8 characters, letters and digits.
export const passwordSchema = z
  .string()
  .min(8, { error: "Use at least 8 characters." })
  .max(72, { error: "Use 72 characters or fewer." })
  .regex(/[A-Za-z]/, { error: "Include at least one letter." })
  .regex(/[0-9]/, { error: "Include at least one number." });

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, { error: "Enter your full name." })
      .max(120, { error: "Use 120 characters or fewer." }),
    email,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    error: "Passwords don't match.",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { error: "Enter your password." }).max(72),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    error: "Passwords don't match.",
    path: ["confirmPassword"],
  });

export type FieldErrors = Partial<Record<string, string[]>>;

export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: FieldErrors;
  /** Echo of non-secret inputs so the form keeps them after an error. */
  values?: Record<string, string>;
};

export const initialFormState: FormState = { status: "idle" };
