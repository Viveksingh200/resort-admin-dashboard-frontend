"use client";

import { useSyncExternalStore } from "react";

const AUTH_STORAGE_KEY = "resortia_auth_session_v1";

const DEFAULT_UNAUTHENTICATED = { authenticated: false, user: null };
let currentSession = DEFAULT_UNAUTHENTICATED;
let hydrated = false;
const listeners = new Set();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function hydrateSession() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.authenticated && parsed.user) {
        currentSession = parsed;
      }
    }
  } catch {
    currentSession = DEFAULT_UNAUTHENTICATED;
  }
}

function subscribe(listener) {
  hydrateSession();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  hydrateSession();
  return currentSession;
}

function getServerSnapshot() {
  return null;
}

export function signIn({
  email,
  name = "Aarav Rao",
  role = "Owner & manager",
  initials: explicitInitials,
  propertyId = "PROP-01",
  token = "",
} = {}) {
  const cleanEmail = (email || "aarav@resortia.in").trim();
  const initials =
    explicitInitials ||
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");

  currentSession = {
    authenticated: true,
    ...(token ? { token } : {}),
    user: {
      name,
      role,
      email: cleanEmail,
      initials: initials || "AR",
      propertyId,
    },
  };
  hydrated = true;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify(currentSession)
      );
    } catch {
      // Ignore storage quota errors
    }
  }
  emit();
  return currentSession;
}

export function signOut() {
  currentSession = DEFAULT_UNAUTHENTICATED;
  hydrated = true;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  emit();
}

export function useAuthSession() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
