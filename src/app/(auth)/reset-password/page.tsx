import type { Metadata } from "next";
import { AuthCard } from "@/components/layout/auth-card";
import { ResetPasswordForm } from "@/features/auth/components/auth-forms";

export const metadata: Metadata = { title: "Set a new password", robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Set a new password" description="Choose a new password for your account.">
      <ResetPasswordForm />
    </AuthCard>
  );
}
