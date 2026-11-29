"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icons";
import { NAV_GROUPS } from "@/constants/navigation";
import { signOut, useAuthSession } from "@/lib/auth";
import { useProperties } from "@/features/properties/hooks/useProperties";
import PropertyFormModal from "@/features/properties/components/PropertyFormModal";

function SidebarContent({ onNavigate, showCloseButton, onOpenAddProperty }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useAuthSession();
  const { properties, activeProperty, activePropertyId, switchProperty } =
    useProperties();
  const [showPropertyMenu, setShowPropertyMenu] = useState(false);

  const user = session?.user || {
    name: "Aarav Rao",
    role: "Owner & manager",
    initials: "AR",
  };

  function handleSignOut() {
    signOut();
    onNavigate?.();
    router.push("/login");
  }

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#1b4332] font-serif text-base font-semibold italic text-white">
            R
          </span>
          <div>
            <span className="block text-sm font-semibold leading-tight tracking-tight text-[#181e1b]">
              Resortia
            </span>
            <span className="block font-mono text-[8.5px] font-medium uppercase tracking-[0.14em] text-[#8a908c]">
              Resort Management
            </span>
          </div>
        </Link>

        {showCloseButton ? (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#6c736f] hover:bg-[#f7f6f2] hover:text-[#181e1b] lg:hidden"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="relative px-3.5 pb-2">
        <button
          type="button"
          onClick={() => setShowPropertyMenu((prev) => !prev)}
          aria-expanded={showPropertyMenu}
          aria-label="Switch active property"
          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
            showPropertyMenu
              ? "border-[#1b4332] bg-[#f3f5f3]"
              : "border-[#eceae3] bg-[#faf9f6] hover:bg-[#f3f1eb]"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#eaf1ec] text-[#1b4332]">
              <Icon name="resort" className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[#181e1b]">
                {activeProperty.name}
              </p>
              <p className="truncate text-[10.5px] text-[#8a908c]">
                {activeProperty.location}
              </p>
            </div>
          </div>
          <Icon
            name="chevronDown"
            className={`h-3.5 w-3.5 shrink-0 text-[#8a908c] transition-transform ${
              showPropertyMenu ? "rotate-180 text-[#1b4332]" : ""
            }`}
          />
        </button>

        {showPropertyMenu ? (
          <>
            <div
              className="fixed inset-0 z-20"
              onClick={() => setShowPropertyMenu(false)}
              aria-hidden="true"
            />
            <div className="absolute left-3.5 right-3.5 top-full z-30 mt-1 overflow-hidden rounded-lg border border-[#eceae3] bg-white shadow-[0_12px_28px_rgba(24,30,27,0.12)]">
              <div className="flex items-center justify-between border-b border-[#f0eee8] bg-[#faf9f6] px-3 py-2">
                <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-[#7c837e]">
                  Properties ({properties.length})
                </span>
                <Link
                  href="/properties"
                  onClick={() => {
                    setShowPropertyMenu(false);
                    onNavigate?.();
                  }}
                  className="text-[10.5px] font-medium text-[#1b4332] hover:underline"
                >
                  Manage
                </Link>
              </div>

              <div className="max-h-56 divide-y divide-[#f5f3ee] overflow-y-auto p-1">
                {properties.map((prop) => {
                  const isCurrent = prop.id === activePropertyId;
                  return (
                    <button
                      key={prop.id}
                      type="button"
                      onClick={() => {
                        switchProperty(prop.id);
                        setShowPropertyMenu(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left transition-colors ${
                        isCurrent
                          ? "bg-[#eaf1ec]/70 text-[#1b4332]"
                          : "text-[#181e1b] hover:bg-[#faf9f6]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium">
                          {prop.name}
                        </p>
                        <p className="truncate text-[10px] text-[#7c837e]">
                          {prop.location} · {prop.totalRooms} rooms
                        </p>
                      </div>
                      {isCurrent ? (
                        <Icon
                          name="check"
                          className="h-3.5 w-3.5 shrink-0 text-[#1b4332]"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-[#f0eee8] bg-[#faf9f6] p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowPropertyMenu(false);
                    onNavigate?.();
                    onOpenAddProperty?.();
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-md bg-[#1b4332] px-2.5 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-[#143527]"
                >
                  <Icon name="plus" className="h-3 w-3" />
                  <span>Add new property</span>
                </button>
              </div>
            </div>
          </>
        ) : null}
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-3">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[#9aa09c]">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" &&
                    pathname.startsWith(`${item.href}/`));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={`flex h-9 items-center justify-between gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors ${
                      isActive
                        ? "bg-[#eaf1ec] font-medium text-[#1b4332]"
                        : "font-normal text-[#5a635e] hover:bg-[#f7f6f2] hover:text-[#181e1b]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon
                        name={item.icon}
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? "text-[#1b4332]" : "text-[#7c837e]"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge ? (
                      <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#fcece8] px-1 text-[10px] font-semibold text-[#b9503a]">
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-2.5 border-t border-[#f0eee8] p-3.5">
        <Link
          href="/settings"
          onClick={onNavigate}
          className="flex items-center justify-between rounded-lg border border-[#eceae3] bg-white px-3 py-2.5 transition-colors hover:bg-[#faf9f6]"
        >
          <div className="flex items-center gap-2.5">
            <Icon name="help" className="h-4 w-4 text-[#7c837e]" />
            <div>
              <p className="text-xs font-medium text-[#181e1b]">Need a hand?</p>
              <p className="text-[10.5px] text-[#8a908c]">
                Visit our help center
              </p>
            </div>
          </div>
          <Icon name="arrowUpRight" className="h-3.5 w-3.5 text-[#8a908c]" />
        </Link>

        <div className="flex items-center justify-between gap-2 px-1 pt-1">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f4ece4] text-[11px] font-semibold text-[#9d6b43]">
              {user.initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[#181e1b]">
                {user.name}
              </p>
              <p className="truncate text-[10.5px] text-[#8a908c]">
                {user.role}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign out"
            aria-label="Sign out"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#8a908c] transition-colors hover:bg-[#fcece8] hover:text-[#b9503a]"
          >
            <Icon name="logOut" className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Sidebar({ isOpen = false, onClose }) {
  const { addProperty } = useProperties();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  function handleSaveNewProperty(formData, options) {
    addProperty(formData, options);
    setIsAddModalOpen(false);
  }

  return (
    <>
      <aside className="hidden w-[228px] shrink-0 border-r border-[#eceae3] bg-white lg:block print:hidden">
        <div className="sticky top-0 h-screen">
          <SidebarContent onOpenAddProperty={() => setIsAddModalOpen(true)} />
        </div>
      </aside>

      {isOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#181e1b]/35 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-64 max-w-[82vw] border-r border-[#eceae3] bg-white shadow-xl">
            <SidebarContent
              onNavigate={onClose}
              showCloseButton
              onOpenAddProperty={() => setIsAddModalOpen(true)}
            />
          </aside>
        </div>
      ) : null}

      <PropertyFormModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleSaveNewProperty}
      />
    </>
  );
}
