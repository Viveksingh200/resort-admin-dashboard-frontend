"use client";

import { useState } from "react";
import Link from "next/link";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";
import { apiClient } from "@/lib/api-client";
import {
  forgotPasswordFormSchema,
  validateWithYupSync,
} from "@/lib/validation/schemas";

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState("aarav@resortia.in");
  const [emailError, setEmailError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const result = validateWithYupSync(forgotPasswordFormSchema, { email });
    if (!result.valid) {
      setEmailError(result.errors.email || result.firstMessage);
      toast.error("Invalid email", result.firstMessage);
      return;
    }

    setEmailError("");
    if (process.env.NEXT_PUBLIC_API_URL) {
      try {
        await apiClient.post("/auth/forgot-password", {
          email: result.value.email,
        });
      } catch {
        // Offline UI still shows prepared instructions
      }
    }
    setSent(true);
    toast.success("Recovery link prepared", `Checked ${result.value.email}`);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f6f2] p-4 sm:p-6">
      <section className="w-full max-w-md space-y-5 rounded-lg border border-[#eceae3] bg-white p-6 shadow-xs sm:p-8">
        <div>
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#8a908c]">
            Account Recovery
          </span>
          <h1 className="mt-1 text-xl font-semibold tracking-[-0.025em] text-[#181e1b]">
            Reset Password
          </h1>
          <p className="mt-1 text-xs text-[#6c736f]">
            Enter your work email and we will send a recovery link.
          </p>
        </div>

        {sent ? (
          <div className="rounded-lg border border-[#cfe0d5] bg-[#eaf1ec] px-3.5 py-3 text-xs text-[#1b4332]">
            Recovery instructions prepared for{" "}
            <span className="font-semibold">{email}</span>.
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            id="reset-email"
            type="email"
            label="Work Email"
            placeholder="aarav@resortia.in"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError("");
            }}
            error={emailError}
          />
          <Button type="submit" size="lg" className="w-full">
            Send Reset Link
          </Button>
        </form>

        <div className="text-center text-xs">
          <Link href="/login" className="font-medium text-[#1b4332] hover:underline">
            Back to Sign In
          </Link>
        </div>
      </section>
    </main>
  );
}
