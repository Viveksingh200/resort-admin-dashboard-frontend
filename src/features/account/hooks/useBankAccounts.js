"use client";

import { useMemo, useSyncExternalStore } from "react";
import { apiClient, hasBackendToken, syncWithBackend } from "@/lib/api-client";
import { INITIAL_BANK_ACCOUNTS } from "@/constants/account-data";
import { DEFAULT_PROPERTY_ID } from "@/constants/properties-data";
import {
  getActivePropertyState,
  useProperties,
} from "@/features/properties/hooks/useProperties";

const STORAGE_KEY = "resortia_bank_accounts_v1";

let memoryAccounts = INITIAL_BANK_ACCOUNTS;
let hydrated = false;
let hydratedFromApi = false;
const listeners = new Set();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function loadFromStorageOnce() {
  if (typeof window !== "undefined" && !hydratedFromApi && hasBackendToken()) {
    hydratedFromApi = true;
    syncWithBackend(() => apiClient.get("/accounts")).then((res) => {
      if (Array.isArray(res?.data?.accounts)) {
        setAccountsStore(res.data.accounts);
      }
    });
  }
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        memoryAccounts = parsed;
      }
    }
  } catch {
    memoryAccounts = INITIAL_BANK_ACCOUNTS;
  }
}

function setAccountsStore(updater) {
  loadFromStorageOnce();
  memoryAccounts =
    typeof updater === "function" ? updater(memoryAccounts) : updater;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryAccounts));
    } catch {
      // Ignore storage errors
    }
  }
  emitChange();
}

function subscribe(listener) {
  loadFromStorageOnce();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  loadFromStorageOnce();
  return memoryAccounts;
}

function getServerSnapshot() {
  return INITIAL_BANK_ACCOUNTS;
}

export function parseInrAmount(value) {
  if (typeof value === "number") return value;
  const digits = String(value || "").replace(/[^\d]/g, "");
  return Number(digits) || 0;
}

export function formatInr(value) {
  return `₹${(Number(value) || 0).toLocaleString("en-IN")}`;
}

export function getBookingChannelKey(booking) {
  if (booking.bookingType === "Walk-in") {
    return booking.paymentMethod === "Cash"
      ? "Walk-in Cash"
      : "Walk-in Online";
  }
  return booking.source || "Booking.com";
}

export function useBankAccounts() {
  const allAccounts = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  const { activePropertyId } = useProperties();

  const accounts = useMemo(
    () =>
      allAccounts.filter(
        (acc) => (acc.propertyId || DEFAULT_PROPERTY_ID) === activePropertyId
      ),
    [allAccounts, activePropertyId]
  );

  function addBankAccount(formData) {
    const { activePropertyId: currentPropId, activeProperty } =
      getActivePropertyState();
    const nextNum =
      Math.max(
        0,
        ...allAccounts.map((a) => Number(a.id.replace("BNK-", "")) || 0)
      ) + 1;

    const newApps = formData.attachedApps || [];

    const newAccount = {
      id: `BNK-${String(nextNum).padStart(2, "0")}`,
      propertyId: currentPropId,
      bankName: formData.bankName.trim(),
      accountHolder:
        formData.accountHolder.trim() ||
        activeProperty.name ||
        "Resortia Hospitality",
      accountLast4: formData.accountLast4.trim().slice(-4) || "0000",
      ifsc: formData.ifsc.trim().toUpperCase(),
      upiId: formData.upiId.trim(),
      accountType: formData.accountType.trim() || "Current A/C",
      attachedApps: newApps,
      priorSettledByApp: {},
      isPrimary: Boolean(formData.isPrimary),
    };

    setAccountsStore((prev) => {
      const stripped = prev.map((acc) => {
        if ((acc.propertyId || DEFAULT_PROPERTY_ID) !== currentPropId) {
          return acc;
        }
        return {
          ...acc,
          isPrimary: newAccount.isPrimary ? false : acc.isPrimary,
          attachedApps: acc.attachedApps.filter((app) => !newApps.includes(app)),
        };
      });
      return [newAccount, ...stripped];
    });
    syncWithBackend(() => apiClient.post("/accounts", newAccount));
    return newAccount;
  }

  function updateBankAccount(id, patch) {
    const nextApps = patch.attachedApps;

    setAccountsStore((prev) => {
      const target = prev.find((acc) => acc.id === id);
      const targetPropId = target?.propertyId || DEFAULT_PROPERTY_ID;

      return prev.map((acc) => {
        if (acc.id === id) {
          return {
            ...acc,
            ...patch,
            isPrimary:
              patch.isPrimary !== undefined ? patch.isPrimary : acc.isPrimary,
          };
        }
        if ((acc.propertyId || DEFAULT_PROPERTY_ID) !== targetPropId) {
          return acc;
        }
        return {
          ...acc,
          isPrimary: patch.isPrimary ? false : acc.isPrimary,
          attachedApps: nextApps
            ? acc.attachedApps.filter((app) => !nextApps.includes(app))
            : acc.attachedApps,
        };
      });
    });
    syncWithBackend(() => apiClient.patch(`/accounts/${id}`, patch));
  }

  function removeBankAccount(id) {
    setAccountsStore((prev) => prev.filter((acc) => acc.id !== id));
    syncWithBackend(() => apiClient.delete(`/accounts/${id}`));
  }

  return {
    accounts,
    allAccounts,
    addBankAccount,
    updateBankAccount,
    removeBankAccount,
  };
}
