"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "./Sidebar";
import Header from "./Header";
import { Icon } from "@/components/ui/Icons";
import { MOBILE_QUICK_NAV } from "@/constants/navigation";
import { useAuthSession } from "@/lib/auth";

export default function DashboardLayout({ children }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const session = useAuthSession();

  useEffect(() => {
    if (session && !session.authenticated) {
      router.replace("/login");
    }
  }, [session, router]);

  useEffect(() => {
    if (!isSidebarOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsSidebarOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSidebarOpen]);

  const isAuthenticated = Boolean(session?.authenticated);

  return (
    <div className="flex min-h-screen bg-[#f7f6f2]">
      {!isAuthenticated ? (
        <div
          aria-live="polite"
          className="fixed inset-0 z-50 flex min-h-screen items-center justify-center bg-[#f7f6f2] px-4"
        >
          <div className="flex items-center gap-2.5 text-xs text-[#6c736f]">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#1b4332] font-serif text-sm font-semibold italic text-white">
              R
            </span>
            <span>
              {session ? "Redirecting to sign in..." : "Loading Resortia..."}
            </span>
          </div>
        </div>
      ) : null}

      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div
        className="flex min-w-0 flex-1 flex-col"
        aria-hidden={!isAuthenticated}
      >
        <Header onOpenMenu={() => setIsSidebarOpen(true)} />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-4 pb-24 sm:px-6 sm:py-5 lg:px-8 lg:py-6 lg:pb-10">
          {children}
        </main>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex justify-center px-4 lg:hidden print:hidden">
        <nav
          aria-label="Mobile quick navigation"
          className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-1 rounded-full border border-white/10 bg-[#163829]/95 p-1.5 shadow-[0_10px_28px_rgba(20,42,32,0.28)] backdrop-blur-md"
        >
          {MOBILE_QUICK_NAV.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" &&
                pathname.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-full transition-all ${
                  isActive
                    ? "bg-white px-3.5 text-xs font-semibold text-[#163829] shadow-xs"
                    : "w-10 text-[#b7cfc2] hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon name={item.icon} className="h-4 w-4 shrink-0" />
                {isActive ? <span>{item.label}</span> : null}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="More navigation"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#b7cfc2] transition-colors hover:bg-white/10 hover:text-white"
          >
            <Icon name="menu" className="h-4 w-4" />
          </button>
        </nav>
      </div>
    </div>
  );
}
