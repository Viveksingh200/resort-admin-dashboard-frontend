"use client";

import { useMemo, useSyncExternalStore } from "react";
import { apiClient, hasBackendToken, syncWithBackend } from "@/lib/api-client";
import { INITIAL_EXPENSES } from "@/constants/expenses-data";
import { DEFAULT_PROPERTY_ID } from "@/constants/properties-data";
import {
  getActivePropertyState,
  useProperties,
} from "@/features/properties/hooks/useProperties";

const STORAGE_KEY = "resortia_expenses_v1";

let memoryExpenses = INITIAL_EXPENSES;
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
    syncWithBackend(() => apiClient.get("/expenses")).then((res) => {
      if (Array.isArray(res?.data?.expenses)) {
        setExpensesStore(res.data.expenses);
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
        memoryExpenses = parsed;
      }
    }
  } catch {
    memoryExpenses = INITIAL_EXPENSES;
  }
}

function setExpensesStore(updater) {
  loadFromStorageOnce();
  memoryExpenses =
    typeof updater === "function" ? updater(memoryExpenses) : updater;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryExpenses));
    } catch {
      // Ignore storage quota errors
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
  return memoryExpenses;
}

function getServerSnapshot() {
  return INITIAL_EXPENSES;
}

function nextExpenseId(rows) {
  const maxNum = Math.max(
    100,
    ...rows.map((e) => Number(String(e.id).replace("EXP-", "")) || 100)
  );
  return `EXP-${maxNum + 1}`;
}

export function createExpenseRecord(payload, { syncApi = true } = {}) {
  loadFromStorageOnce();
  const { activePropertyId: currentPropId } = getActivePropertyState();
  const qty = Math.max(0, Number(payload.qtyPurchased) || 0);
  const amount = Math.max(0, Number(payload.amount) || 0);
  const newExpense = {
    id: payload.id || nextExpenseId(memoryExpenses),
    propertyId: payload.propertyId || currentPropId || DEFAULT_PROPERTY_ID,
    title: String(payload.title || "").trim(),
    department: payload.department === "Restaurant" ? "Restaurant" : "Hotel",
    category: String(payload.category || "General").trim(),
    entryType: payload.entryType || "Operational Bill",
    stockItemId: payload.stockItemId || null,
    qtyPurchased: qty,
    unit: payload.unit || "",
    unitCost:
      Number(payload.unitCost) > 0
        ? Number(payload.unitCost)
        : qty > 0
          ? Math.round(amount / qty)
          : 0,
    amount,
    date: payload.date || "2026-11-29",
    supplier: String(payload.supplier || "Local Vendor").trim(),
    billRef: String(payload.billRef || "").trim(),
    paymentMethod: payload.paymentMethod || "Cash",
    paymentStatus: payload.paymentStatus || "Paid",
    receiptUrl: String(payload.receiptUrl || "").trim(),
    receiptName: String(payload.receiptName || "").trim(),
    notes: String(payload.notes || "").trim(),
  };

  setExpensesStore((prev) => [newExpense, ...prev]);

  if (syncApi) {
    syncWithBackend(async () => {
      const res = await apiClient.post("/expenses", newExpense);
      if (res?.data?.id && res.data.id !== newExpense.id) {
        setExpensesStore((prev) =>
          prev.map((row) => (row.id === newExpense.id ? res.data : row))
        );
      }
    });
  }
  return newExpense;
}

export function useExpenses() {
  const allExpenses = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  const { activePropertyId } = useProperties();

  const expenses = useMemo(
    () =>
      allExpenses.filter(
        (exp) => (exp.propertyId || DEFAULT_PROPERTY_ID) === activePropertyId
      ),
    [allExpenses, activePropertyId]
  );

  const summary = useMemo(() => {
    const restaurantRows = expenses.filter((e) => e.department === "Restaurant");
    const hotelRows = expenses.filter((e) => e.department === "Hotel");
    const sumAmount = (rows) =>
      rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

    const restaurantSpend = sumAmount(restaurantRows);
    const hotelSpend = sumAmount(hotelRows);
    const inventoryRestaurantSpend = sumAmount(
      restaurantRows.filter((e) => e.entryType === "Inventory Purchase")
    );
    const inventoryHotelSpend = sumAmount(
      hotelRows.filter((e) => e.entryType === "Inventory Purchase")
    );
    const pendingRows = expenses.filter((e) => e.paymentStatus === "Pending");

    return {
      totalSpend: restaurantSpend + hotelSpend,
      restaurantSpend,
      hotelSpend,
      restaurantCount: restaurantRows.length,
      hotelCount: hotelRows.length,
      inventoryTotalSpend: inventoryRestaurantSpend + inventoryHotelSpend,
      inventoryRestaurantSpend,
      inventoryHotelSpend,
      pendingBillsCount: pendingRows.length,
      pendingBillsAmount: sumAmount(pendingRows),
    };
  }, [expenses]);

  function addExpense(formData) {
    return createExpenseRecord(formData, { syncApi: true });
  }

  function updateExpense(id, patch) {
    setExpensesStore((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const qty =
          patch.qtyPurchased !== undefined
            ? Number(patch.qtyPurchased) || 0
            : item.qtyPurchased;
        const amount =
          patch.amount !== undefined ? Number(patch.amount) || 0 : item.amount;
        return {
          ...item,
          ...patch,
          qtyPurchased: qty,
          amount,
          unitCost: qty > 0 ? Math.round(amount / qty) : item.unitCost,
        };
      })
    );
    syncWithBackend(() => apiClient.patch(`/expenses/${id}`, patch));
  }

  function togglePaymentStatus(id) {
    setExpensesStore((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              paymentStatus: item.paymentStatus === "Paid" ? "Pending" : "Paid",
            }
          : item
      )
    );
    syncWithBackend(() => apiClient.patch(`/expenses/${id}/toggle-paid`, {}));
  }

  function removeExpense(id) {
    setExpensesStore((prev) => prev.filter((item) => item.id !== id));
    syncWithBackend(() => apiClient.delete(`/expenses/${id}`));
  }

  return {
    expenses,
    allExpenses,
    summary,
    addExpense,
    updateExpense,
    togglePaymentStatus,
    removeExpense,
  };
}
