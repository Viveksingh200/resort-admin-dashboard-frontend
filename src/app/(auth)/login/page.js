"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { signIn, useAuthSession } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const session = useAuthSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (session?.authenticated) {
      router.replace("/dashboard");
    }
  }, [session, router]);

  function enterDashboard(targetEmail) {
    signIn({
      email: targetEmail?.trim() || "aarav@resortia.in",
    });
    router.push("/dashboard");
  }

  function handleSubmit(event) {
    event.preventDefault();
    enterDashboard(email);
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="email"
            type="email"
            label="Work Email"
            placeholder="aarav@resortia.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          <Input
            id="password"
            type="password"
            label="Password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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
          <Button type="submit" size="lg" className="w-full">
            Sign In
          </Button>
        </form>
      </section>
    </main>
  );
}
