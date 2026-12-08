"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icons";
import { getPageTitle } from "@/constants/navigation";
import { signOut, useAuthSession } from "@/lib/auth";
import { useProperties } from "@/features/properties/hooks/useProperties";

const ALERTS = [
  {
    id: "alert-0",
    title: "Missed call recording · Sanjay Rana",
    detail: "0:42 voicemail — Dec 5 suite availability inquiry",
    time: "4m ago",
    href: "/calls",
    icon: "phoneMissed",
    iconClass: "bg-[#fcece8] text-[#b9503a]",
  },
  {
    id: "alert-1",
    title: "VIP Check-in pending",
    detail: "Suite 312 — Priya Sharma arriving shortly",
    time: "10m ago",
    href: "/bookings",
    icon: "bookings",
    iconClass: "bg-[#f4ece4] text-[#9d6b43]",
  },
  {
    id: "alert-2",
    title: "Kitchen Queue #QR-2048",
    detail: "2 items · Paneer tikka, Naan",
    time: "2m ago",
    href: "/restaurant",
    icon: "restaurant",
    iconClass: "bg-[#eaf1ec] text-[#1b4332]",
  },
];

export default function Header({ onOpenMenu }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useAuthSession();
  const { activeProperty } = useProperties();
  const title = getPageTitle(pathname);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const user = session?.user || {
    name: "Aarav Rao",
    role: "Owner & manager",
    email: "aarav@resortia.in",
    initials: "AR",
  };

  useEffect(() => {
    if (!showAlerts && !showProfileMenu) return undefined;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setShowAlerts(false);
        setShowProfileMenu(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showAlerts, showProfileMenu]);

  function handleSignOut() {
    setShowProfileMenu(false);
    signOut();
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#eceae3] bg-[#f7f6f2]/95 backdrop-blur-xs print:hidden">
      {showAlerts || showProfileMenu ? (
        <div
          className="fixed inset-0 z-40 bg-[#181e1b]/15 sm:bg-transparent"
          onClick={() => {
            setShowAlerts(false);
            setShowProfileMenu(false);
          }}
          aria-hidden="true"
        />
      ) : null}

      <div className="relative z-50 flex h-14 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e8e6e0] bg-white text-[#181e1b] hover:bg-[#faf9f6] lg:hidden"
          >
            <Icon name="menu" className="h-4 w-4" />
          </button>

          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-1.5 text-xs"
          >
            <Link
              href="/dashboard"
              className="hidden truncate text-[#8a908c] hover:text-[#181e1b] sm:inline"
            >
              {activeProperty.shortName || activeProperty.name}
            </Link>
            <Icon
              name="chevronRight"
              className="hidden h-3 w-3 shrink-0 text-[#b2b7b4] sm:inline"
            />
            <span className="truncate font-medium text-[#181e1b]">{title}</span>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden h-8 items-center gap-2 rounded-lg border border-[#eceae3] bg-white px-3 text-[11.5px] text-[#5a635e] md:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#1b4332]" />
            <span>Sunday, November 29, 2026</span>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowMobileSearch((prev) => !prev);
              setShowAlerts(false);
              setShowProfileMenu(false);
            }}
            aria-label="Toggle quick search"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#eceae3] bg-white text-[#5a635e] hover:bg-[#faf9f6] hover:text-[#181e1b]"
          >
            <Icon name="search" className="h-3.5 w-3.5" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowAlerts((prev) => !prev);
                setShowProfileMenu(false);
              }}
              aria-label="Notifications"
              aria-expanded={showAlerts}
              className={`relative inline-flex h-8 w-8 items-center justify-center rounded-lg border bg-white text-[#5a635e] transition-colors hover:bg-[#faf9f6] hover:text-[#181e1b] ${
                showAlerts ? "border-[#1b4332] text-[#1b4332]" : "border-[#eceae3]"
              }`}
            >
              <Icon name="bell" className="h-3.5 w-3.5" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#b9503a]" />
            </button>

            {showAlerts ? (
              <div
                role="region"
                aria-label="Resort alerts"
                className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-lg border border-[#eceae3] bg-white shadow-[0_12px_32px_rgba(24,30,27,0.12)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80"
              >
                <div className="flex items-center justify-between border-b border-[#f0eee8] bg-[#faf9f6] px-3.5 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#7c837e]">
                      Resort Alerts
                    </span>
                    <span className="rounded-full bg-[#fcece8] px-1.5 py-0.5 text-[10px] font-semibold text-[#b9503a]">
                      {ALERTS.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAlerts(false)}
                    aria-label="Close notifications"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[#7c837e] hover:bg-[#efede6] hover:text-[#181e1b]"
                  >
                    <Icon name="close" className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="max-h-[65vh] divide-y divide-[#f0eee8] overflow-y-auto">
                  {ALERTS.map((alert) => (
                    <Link
                      key={alert.id}
                      href={alert.href}
                      onClick={() => setShowAlerts(false)}
                      className="flex items-start gap-3 px-3.5 py-3 transition-colors hover:bg-[#faf9f6] active:bg-[#f2f0ea]"
                    >
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${alert.iconClass}`}
                      >
                        <Icon name={alert.icon} className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-medium leading-snug text-[#181e1b]">
                            {alert.title}
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-[#8a908c]">
                            {alert.time}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[#6c736f]">
                          {alert.detail}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-[#f0eee8] bg-[#faf9f6] px-3.5 py-2 text-[11px]">
                  <Link
                    href="/calls"
                    onClick={() => setShowAlerts(false)}
                    className="font-medium text-[#1b4332] hover:underline"
                  >
                    View missed calls
                  </Link>
                  <Link
                    href="/bookings"
                    onClick={() => setShowAlerts(false)}
                    className="text-[#6c736f] hover:text-[#181e1b]"
                  >
                    All reservations
                  </Link>
                </div>
              </div>
            ) : null}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowProfileMenu((prev) => !prev);
                setShowAlerts(false);
              }}
              aria-label="Account menu"
              aria-expanded={showProfileMenu}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f4ece4] text-[11px] font-semibold text-[#9d6b43] transition-colors hover:bg-[#eadbcc]"
            >
              {user.initials}
            </button>

            {showProfileMenu ? (
              <div className="absolute right-0 z-50 mt-2 w-56 rounded-lg border border-[#eceae3] bg-white p-2 shadow-[0_12px_32px_rgba(24,30,27,0.12)]">
                <div className="border-b border-[#f0eee8] px-2.5 py-2">
                  <p className="truncate text-xs font-semibold text-[#181e1b]">
                    {user.name}
                  </p>
                  <p className="truncate text-[11px] text-[#7c837e]">
                    {user.email}
                  </p>
                </div>
                <div className="space-y-0.5 pt-1.5">
                  <Link
                    href="/settings"
                    onClick={() => setShowProfileMenu(false)}
                    className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-[#5a635e] hover:bg-[#faf9f6] hover:text-[#181e1b]"
                  >
                    <Icon name="settings" className="h-3.5 w-3.5" />
                    <span>Resort Settings</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-[#b9503a] hover:bg-[#fcece8]"
                  >
                    <Icon name="logOut" className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {showMobileSearch ? (
        <div className="relative z-50 border-t border-[#eceae3] bg-white px-4 py-2 sm:px-6 lg:px-8">
          <div className="relative mx-auto max-w-xl">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a908c]"
            />
            <input
              type="search"
              placeholder="Search reservations, rooms, guests, or orders..."
              aria-label="Search resort records"
              className="h-9 w-full rounded-lg border border-[#eceae3] bg-[#faf9f6] pl-8.5 pr-3 text-xs text-[#181e1b] placeholder:text-[#8a908c] outline-none focus:border-[#1b4332] focus:bg-white"
            />
          </div>
        </div>
      ) : null}
    </header>
  );
}
