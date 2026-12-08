"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";
import { apiClient } from "@/lib/api-client";
import { signIn, useAuthSession } from "@/lib/auth";
import {
  loginFormSchema,
  validateWithYupSync,
} from "@/lib/validation/schemas";

export default function LoginPage() {
  const router = useRouter();
  const session = useAuthSession();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (session?.authenticated) {
      router.replace("/dashboard");
    }
  }, [session, router]);

  function enterDashboard(targetEmail, userData = null, token = "") {
    signIn({
      email: userData?.email || targetEmail?.trim() || "aarav@resortia.in",
      name: userData?.name,
      role: userData?.role,
      initials: userData?.initials,
      propertyId: userData?.propertyId,
      token,
    });
    router.push("/dashboard");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const result = validateWithYupSync(loginFormSchema, { email, password });
    if (!result.valid) {
      setErrors(result.errors);
      toast.error("Check sign-in details", result.firstMessage);
      return;
    }

    setErrors({});
    setSubmitting(true);

    if (process.env.NEXT_PUBLIC_API_URL) {
      try {
        const res = await apiClient.post("/auth/login", {
          email: result.value.email,
          password: result.value.password,
        });
        if (res?.data?.token) {
          toast.success(
            "Signed in",
            `Welcome back, ${res.data.user?.name || "Aarav"}`
          );
          enterDashboard(result.value.email, res.data.user, res.data.token);
          return;
        }
      } catch (err) {
        if (err?.status === 401 || err?.status === 400) {
          toast.error("Sign-in failed", err.message || "Invalid credentials");
          setErrors({ password: err.message || "Invalid email or password" });
          setSubmitting(false);
          return;
        }
      }
    }

    toast.success("Signed in", "Redirecting to Resortia console");
    enterDashboard(result.value.email);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f6f2] p-4 sm:p-6">
      <section className="w-full max-w-md rounded-[10px] border border-[#e8e6e0] bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1b4332] font-serif text-lg font-semibold italic text-white">
            R
          </span>
          <div>
            <h1 className="text-xl font-semibold text-[#181e1b]">Resortia</h1>
            <p className="text-xs text-[#6c736f]">
              Sign in to the resort management console
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            id="email"
            type="email"
            label="Work Email"
            placeholder="aarav@resortia.in"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            error={errors.email}
            autoComplete="email"
          />
          <Input
            id="password"
            type="password"
            label="Password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: undefined }));
              }
            }}
            error={errors.password}
            autoComplete="current-password"
          />
          <div className="flex items-center justify-between text-xs">
            <Link
              href="/forgot-password"
              className="font-medium text-[#1b4332] hover:underline"
            >
              Forgot password?
            </Link>
            <button
              type="button"
              onClick={() => enterDashboard(email)}
              className="text-[#6c736f] hover:text-[#181e1b]"
            >
              Continue to Overview →
            </button>
          </div>
          <Button type="submit" size="lg" disabled={submitting} className="w-full">
            {submitting ? "Signing In..." : "Sign In"}
          </Button>
        </form>
      </section>
    </main>
  );
}
