import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard, FormSkeleton } from "@/components/layout/auth-card";
import { RegisterForm } from "@/features/auth/components/auth-forms";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <AuthCard title="Create your account" description="Start learning with Tekzow Academy.">
      <Suspense fallback={<FormSkeleton fields={4} />}>
        <RegisterForm />
      </Suspense>
    </AuthCard>
  );
}
