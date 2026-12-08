"use client";

import { useMemo, useSyncExternalStore } from "react";
import { apiClient, hasBackendToken, syncWithBackend } from "@/lib/api-client";
import { INITIAL_STOCK_ITEMS } from "@/constants/inventory-data";
import { DEFAULT_PROPERTY_ID } from "@/constants/properties-data";
import { createExpenseRecord } from "@/features/expenses/hooks/useExpenses";
import {
  getActivePropertyState,
  useProperties,
} from "@/features/properties/hooks/useProperties";

const STORAGE_KEY = "resortia_inventory_v1";

let memoryItems = INITIAL_STOCK_ITEMS;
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
    syncWithBackend(() => apiClient.get("/inventory")).then((res) => {
      if (Array.isArray(res?.data?.items)) {
        setItemsStore(res.data.items);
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
        memoryItems = parsed;
      }
    }
  } catch {
    memoryItems = INITIAL_STOCK_ITEMS;
  }
}

function setItemsStore(updater) {
  loadFromStorageOnce();
  memoryItems = typeof updater === "function" ? updater(memoryItems) : updater;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryItems));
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
  return memoryItems;
}

function getServerSnapshot() {
  return INITIAL_STOCK_ITEMS;
}

export function getStockStatus(item) {
  if (item.currentStock <= 0) {
    return {
      label: "Out of stock",
      pill: "bg-[#fcece8] text-[#b9503a]",
      dot: "bg-[#b9503a]",
      needsOrder: true,
    };
  }
  if (item.currentStock < item.requiredQty) {
    return {
      label: `Need ${item.requiredQty - item.currentStock} ${item.unit}`,
      pill: "bg-[#f4ece4] text-[#9d6b43]",
      dot: "bg-[#b68964]",
      needsOrder: true,
    };
  }
  return {
    label: "In stock",
    pill: "bg-[#eaf1ec] text-[#1b4332]",
    dot: "bg-[#1b4332]",
    needsOrder: false,
  };
}

export function useInventory() {
  const allItems = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  const { activePropertyId } = useProperties();

  const items = useMemo(
    () =>
      allItems.filter(
        (item) => (item.propertyId || DEFAULT_PROPERTY_ID) === activePropertyId
      ),
    [allItems, activePropertyId]
  );

  function addItem(formData) {
    const { activePropertyId: currentPropId } = getActivePropertyState();
    const nextNum =
      Math.max(
        100,
        ...allItems.map((item) => Number(item.id.replace("STK-", "")) || 100)
      ) + 1;
    const newItem = {
      id: `STK-${nextNum}`,
      propertyId: currentPropId,
      name: formData.name.trim(),
      department: formData.department || "Restaurant",
      category: formData.category || "Vegetables",
      currentStock: Math.max(0, Number(formData.currentStock) || 0),
      requiredQty: Math.max(1, Number(formData.requiredQty) || 1),
      unit: formData.unit || "kg",
      supplier: formData.supplier?.trim() || "Local Vendor",
      estimatedCost: formData.estimatedCost?.trim() || "—",
      notes: formData.notes?.trim() || "",
    };

    setItemsStore((prev) => [newItem, ...prev]);
    syncWithBackend(() => apiClient.post("/inventory", newItem));
    return newItem;
  }

  function updateItem(id, patch) {
    setItemsStore((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
    syncWithBackend(() => apiClient.patch(`/inventory/${id}`, patch));
  }

  function adjustStock(id, delta) {
    setItemsStore((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, currentStock: Math.max(0, item.currentStock + delta) }
          : item
      )
    );
    syncWithBackend(() => apiClient.patch(`/inventory/${id}`, { delta }));
  }

  function markRestocked(id, purchaseDetails = null) {
    const existingItem = memoryItems.find((item) => item.id === id);
    const hasCustomQty =
      purchaseDetails?.qtyPurchased !== undefined &&
      Number(purchaseDetails.qtyPurchased) > 0;
    const addedQty = existingItem
      ? hasCustomQty
        ? Number(purchaseDetails.qtyPurchased)
        : Math.max(0, existingItem.requiredQty - existingItem.currentStock)
      : 0;

    setItemsStore((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextStock = hasCustomQty
          ? item.currentStock + Number(purchaseDetails.qtyPurchased)
          : item.requiredQty;
        return {
          ...item,
          currentStock: nextStock,
          ...(purchaseDetails?.supplier
            ? { supplier: purchaseDetails.supplier }
            : {}),
        };
      })
    );

    let loggedExpense = null;
    if (
      existingItem &&
      purchaseDetails &&
      Number(purchaseDetails.totalAmount) > 0 &&
      purchaseDetails.logExpense !== false
    ) {
      loggedExpense = createExpenseRecord(
        {
          propertyId: existingItem.propertyId || DEFAULT_PROPERTY_ID,
          title: `${existingItem.name} (${addedQty || existingItem.requiredQty} ${existingItem.unit})`,
          department:
            existingItem.department === "Restaurant" ? "Restaurant" : "Hotel",
          category: existingItem.category,
          entryType: "Inventory Purchase",
          stockItemId: existingItem.id,
          qtyPurchased: addedQty || existingItem.requiredQty,
          unit: existingItem.unit,
          amount: Number(purchaseDetails.totalAmount),
          date: purchaseDetails.date || "2026-11-29",
          supplier:
            purchaseDetails.supplier || existingItem.supplier || "Local Vendor",
          billRef: purchaseDetails.billRef || "",
          paymentMethod: purchaseDetails.paymentMethod || "Cash",
          paymentStatus: purchaseDetails.paymentStatus || "Paid",
          receiptUrl: purchaseDetails.receiptUrl || "",
          receiptName: purchaseDetails.receiptName || "",
          notes: purchaseDetails.notes || "Logged from Inventory add stock",
        },
        { syncApi: false }
      );
    }

    syncWithBackend(() =>
      apiClient.post(`/inventory/${id}/restock`, purchaseDetails || {})
    );

    return loggedExpense;
  }

  function removeItem(id) {
    setItemsStore((prev) => prev.filter((item) => item.id !== id));
    syncWithBackend(() => apiClient.delete(`/inventory/${id}`));
  }

  return {
    items,
    allItems,
    addItem,
    updateItem,
    adjustStock,
    markRestocked,
    removeItem,
  };
}
