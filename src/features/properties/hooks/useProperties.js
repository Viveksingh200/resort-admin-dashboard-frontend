"use client";

import { useSyncExternalStore } from "react";
import { apiClient, hasBackendToken, syncWithBackend } from "@/lib/api-client";
import {
  DEFAULT_CHANNEL_COMMISSIONS,
  DEFAULT_PROPERTY_ID,
  INITIAL_PROPERTIES,
  buildRoomUnits,
  createDefaultSyncConfig,
  formatShortPropertyName,
  normalizeRoomCategories,
} from "@/constants/properties-data";

const PROPERTIES_STORAGE_KEY = "resortia_properties_v1";
const ACTIVE_PROPERTY_STORAGE_KEY = "resortia_active_property_v1";

const SERVER_SNAPSHOT = {
  properties: INITIAL_PROPERTIES,
  activePropertyId: DEFAULT_PROPERTY_ID,
};

let memoryState = SERVER_SNAPSHOT;
let hydratedFromStorage = false;
let hydratedFromApi = false;
const listeners = new Set();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function normalizePropertyRecord(prop) {
  const categories = normalizeRoomCategories(
    prop.id || DEFAULT_PROPERTY_ID,
    prop.roomCategories && prop.roomCategories.length > 0
      ? prop.roomCategories
      : [
          {
            name: "Deluxe Suite",
            nightlyRate: 9500,
            total: Math.max(1, Number(prop.totalRooms) || 8),
            occupied: Math.max(0, Number(prop.occupiedRooms) || 0),
            maintenance: Math.max(
              0,
              Number(prop.maintenanceRooms ?? prop.cleaningRooms) || 0
            ),
          },
        ]
  );

  const totalRooms = categories.reduce((sum, cat) => sum + cat.total, 0);
  const occupiedRooms = categories.reduce((sum, cat) => sum + cat.occupied, 0);
  const maintenanceRooms = categories.reduce(
    (sum, cat) => sum + cat.maintenance,
    0
  );
  const categoryReservedSum = categories.reduce(
    (sum, cat) => sum + (cat.reserved || 0),
    0
  );
  const hasExplicitReserved = categories.some((cat) => cat.reserved !== undefined);
  const reservedRooms = hasExplicitReserved
    ? categoryReservedSum
    : Math.max(0, Number(prop.reservedRooms) || 0);

  const defaultSync = createDefaultSyncConfig(
    prop.shortName || formatShortPropertyName(prop.name),
    prop.id || DEFAULT_PROPERTY_ID
  );

  return {
    ...prop,
    shortName:
      prop.shortName?.trim() || formatShortPropertyName(prop.name),
    totalRooms,
    occupiedRooms,
    maintenanceRooms,
    reservedRooms,
    restaurantTables: Math.max(0, Number(prop.restaurantTables) || 6),
    gstRate: Math.max(0, Number(prop.gstRate ?? 12)),
    syncConfig: {
      ...defaultSync,
      ...(prop.syncConfig || {}),
    },
    channelCommissions: {
      ...DEFAULT_CHANNEL_COMMISSIONS,
      ...(prop.channelCommissions || {}),
    },
    roomCategories: categories,
  };
}

function loadFromStorageOnce() {
  if (typeof window !== "undefined" && !hydratedFromApi && hasBackendToken()) {
    hydratedFromApi = true;
    syncWithBackend(() => apiClient.get("/property")).then((res) => {
      if (res?.data?.id) {
        const normalized = normalizePropertyRecord(res.data);
        persistAndUpdate({
          properties: [normalized],
          activePropertyId: normalized.id,
        });
      }
    });
  }
  if (hydratedFromStorage || typeof window === "undefined") return;
  hydratedFromStorage = true;

  try {
    const rawList = window.localStorage.getItem(PROPERTIES_STORAGE_KEY);

    let nextProperties = INITIAL_PROPERTIES;
    if (rawList) {
      const parsed = JSON.parse(rawList);
      if (Array.isArray(parsed) && parsed.length > 0) {
        nextProperties = parsed.map(normalizePropertyRecord);
      }
    }

    const primaryProperty =
      nextProperties.find((p) => p.id === DEFAULT_PROPERTY_ID) ||
      nextProperties[0];

    memoryState = {
      properties: [primaryProperty],
      activePropertyId: primaryProperty.id,
    };
  } catch {
    memoryState = SERVER_SNAPSHOT;
  }
}

function persistAndUpdate(nextState) {
  memoryState = nextState;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        PROPERTIES_STORAGE_KEY,
        JSON.stringify(memoryState.properties)
      );
      window.localStorage.setItem(
        ACTIVE_PROPERTY_STORAGE_KEY,
        memoryState.activePropertyId
      );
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
  return memoryState;
}

function getServerSnapshot() {
  return SERVER_SNAPSHOT;
}

export function getActivePropertyState() {
  loadFromStorageOnce();
  const active =
    memoryState.properties.find(
      (p) => p.id === memoryState.activePropertyId
    ) || memoryState.properties[0];

  return {
    properties: memoryState.properties,
    activePropertyId: active?.id || DEFAULT_PROPERTY_ID,
    activeProperty: active || INITIAL_PROPERTIES[0],
  };
}

export function useProperties() {
  const state = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const activeProperty =
    state.properties.find((p) => p.id === state.activePropertyId) ||
    state.properties[0];

  function switchProperty(propertyId) {
    loadFromStorageOnce();
    const target = memoryState.properties.find((p) => p.id === propertyId);
    if (!target) return;
    persistAndUpdate({
      ...memoryState,
      activePropertyId: target.id,
    });
  }

  function addProperty(formData, { switchImmediately = true } = {}) {
    loadFromStorageOnce();
    const nextNum =
      Math.max(
        1,
        ...memoryState.properties.map(
          (p) => Number(p.id.replace("PROP-", "")) || 1
        )
      ) + 1;
    const id = `PROP-${String(nextNum).padStart(2, "0")}`;

    const cleanName = formData.name.trim();
    const normalizedCategories = normalizeRoomCategories(
      id,
      formData.roomCategories && formData.roomCategories.length > 0
        ? formData.roomCategories
        : [
            {
              name: "Deluxe Suite",
              nightlyRate: Number(formData.baseRate) || 9500,
              total: Math.max(1, Number(formData.totalRooms) || 10),
              occupied: 0,
              maintenance: 0,
            },
          ]
    );

    const newProperty = normalizePropertyRecord({
      id,
      name: cleanName,
      shortName:
        formData.shortName?.trim() || formatShortPropertyName(cleanName),
      location: formData.location.trim(),
      propertyType: formData.propertyType || "Boutique Villa",
      status: formData.status || "Active",
      restaurantTables: Math.max(0, Number(formData.restaurantTables) || 6),
      checkInTime: formData.checkInTime || "14:00",
      checkOutTime: formData.checkOutTime || "11:00",
      gstRate: Number(formData.gstRate ?? 12),
      gstNumber: formData.gstNumber?.trim().toUpperCase() || "08AABCR1234F1Z5",
      managerName: formData.managerName?.trim() || "Property Manager",
      phone: formData.phone?.trim() || "+91 98000 00000",
      email:
        formData.email?.trim() ||
        `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "")}@resortia.in`,
      createdAt: "2026-11-29",
      reservedRooms: 0,
      syncConfig: createDefaultSyncConfig(
        formData.shortName?.trim() || formatShortPropertyName(cleanName),
        id
      ),
      channelCommissions: { ...DEFAULT_CHANNEL_COMMISSIONS },
      roomCategories: normalizedCategories,
    });

    persistAndUpdate({
      properties: [...memoryState.properties, newProperty],
      activePropertyId: switchImmediately ? id : memoryState.activePropertyId,
    });

    return newProperty;
  }

  function updateProperty(id, patch) {
    loadFromStorageOnce();
    const updatedList = memoryState.properties.map((prop) => {
      if (prop.id !== id) return prop;
      const nextName =
        patch.name !== undefined ? patch.name.trim() : prop.name;
      const merged = {
        ...prop,
        ...patch,
        name: nextName,
        shortName:
          patch.shortName !== undefined
            ? patch.shortName.trim() || formatShortPropertyName(nextName)
            : patch.name !== undefined
              ? formatShortPropertyName(nextName)
              : prop.shortName,
        gstNumber:
          patch.gstNumber !== undefined
            ? patch.gstNumber.trim().toUpperCase()
            : prop.gstNumber,
        roomCategories: patch.roomCategories
          ? normalizeRoomCategories(id, patch.roomCategories)
          : prop.roomCategories,
      };
      return normalizePropertyRecord(merged);
    });

    persistAndUpdate({
      ...memoryState,
      properties: updatedList,
    });

    const backendPatch = { ...patch };
    delete backendPatch.roomCategories;
    syncWithBackend(() => {
      if (patch.syncConfig || patch.channelCommissions) {
        return apiClient.patch("/property/sync-config", {
          syncConfig: patch.syncConfig,
          channelCommissions: patch.channelCommissions,
        });
      }
      return apiClient.patch("/property", backendPatch);
    });
  }

  function removeProperty(id) {
    loadFromStorageOnce();
    if (memoryState.properties.length <= 1) return false;

    const remaining = memoryState.properties.filter((p) => p.id !== id);
    if (remaining.length === 0) return false;

    const nextActiveId =
      memoryState.activePropertyId === id
        ? remaining[0].id
        : memoryState.activePropertyId;

    persistAndUpdate({
      properties: remaining,
      activePropertyId: nextActiveId,
    });
    return true;
  }

  function updateRoomCategory(propertyId, categoryId, patch) {
    loadFromStorageOnce();
    const updatedList = memoryState.properties.map((prop) => {
      if (prop.id !== propertyId) return prop;
      const nextCategories = prop.roomCategories.map((cat) => {
        if (cat.id !== categoryId) return cat;
        const priceChanged =
          patch.nightlyRate !== undefined &&
          Number(patch.nightlyRate) !== Number(cat.nightlyRate);

        return {
          ...cat,
          ...patch,
          otaRatePendingSync:
            patch.otaRatePendingSync !== undefined
              ? patch.otaRatePendingSync
              : priceChanged
                ? true
                : cat.otaRatePendingSync,
          lastRateUpdatedAt: priceChanged ? "Just now" : cat.lastRateUpdatedAt,
          ...(patch.name !== undefined
            ? {
                pluralName:
                  patch.pluralName ||
                  (patch.name.trim().endsWith("s")
                    ? patch.name.trim()
                    : `${patch.name.trim()}s`),
                tier:
                  patch.tier ||
                  patch.name.trim().split(/\s+/)[0] ||
                  cat.tier,
              }
            : {}),
        };
      });
      return normalizePropertyRecord({
        ...prop,
        roomCategories: normalizeRoomCategories(propertyId, nextCategories),
      });
    });

    persistAndUpdate({
      ...memoryState,
      properties: updatedList,
    });

    syncWithBackend(() =>
      patch.otaRatePendingSync === false
        ? apiClient.post(`/rooms/categories/${categoryId}/mark-ota-synced`, {})
        : apiClient.patch(`/rooms/categories/${categoryId}`, patch)
    );
  }

  function markOtaRateSynced(propertyId, categoryId) {
    updateRoomCategory(propertyId, categoryId, {
      otaRatePendingSync: false,
      lastRateUpdatedAt: "Marked synced just now",
    });
  }

  function updateRoomUnit(propertyId, categoryId, unitId, patch) {
    loadFromStorageOnce();
    const updatedList = memoryState.properties.map((prop) => {
      if (prop.id !== propertyId) return prop;
      const nextCategories = prop.roomCategories.map((cat, catIdx) => {
        if (cat.id !== categoryId) return cat;
        const currentUnits =
          Array.isArray(cat.units) && cat.units.length > 0
            ? cat.units
            : buildRoomUnits(propertyId, cat, catIdx);
        const nextUnits = currentUnits.map((unit) => {
          if (unit.id !== unitId) return unit;
          const nextFeeds = patch.icalFeeds
            ? { ...unit.icalFeeds, ...patch.icalFeeds }
            : unit.icalFeeds;
          const linkedCount = [
            nextFeeds.bookingCom,
            nextFeeds.airbnb,
            nextFeeds.makemytrip,
          ].filter(Boolean).length;

          return {
            ...unit,
            ...patch,
            label: patch.roomNumber
              ? `Room ${patch.roomNumber.trim()}`
              : unit.label,
            icalFeeds: nextFeeds,
            lastIcalSyncAt:
              patch.lastIcalSyncAt ||
              (linkedCount > 0 ? "Synced just now" : "No OTA URLs"),
            syncStatus: linkedCount > 0 ? "Healthy" : "Needs URLs",
          };
        });
        return {
          ...cat,
          units: nextUnits,
        };
      });

      return normalizePropertyRecord({
        ...prop,
        syncConfig: {
          ...prop.syncConfig,
          lastSyncAt: "Just now",
        },
        roomCategories: normalizeRoomCategories(propertyId, nextCategories),
      });
    });

    persistAndUpdate({
      ...memoryState,
      properties: updatedList,
    });

    syncWithBackend(() =>
      apiClient.patch(`/rooms/categories/${categoryId}/units/${unitId}`, patch)
    );
  }

  function addRoomCategory(propertyId, categoryData) {
    loadFromStorageOnce();
    const updatedList = memoryState.properties.map((prop) => {
      if (prop.id !== propertyId) return prop;
      const nextCategories = normalizeRoomCategories(propertyId, [
        ...prop.roomCategories,
        {
          ...categoryData,
          id: `${propertyId.toLowerCase()}-cat-${Date.now()}`,
        },
      ]);
      return normalizePropertyRecord({
        ...prop,
        roomCategories: nextCategories,
      });
    });

    persistAndUpdate({
      ...memoryState,
      properties: updatedList,
    });

    syncWithBackend(async () => {
      await apiClient.post("/rooms/categories", categoryData);
      const res = await apiClient.get("/property");
      if (res?.data?.id) {
        const normalized = normalizePropertyRecord(res.data);
        persistAndUpdate({
          properties: [normalized],
          activePropertyId: normalized.id,
        });
      }
    });
  }

  function removeRoomCategory(propertyId, categoryId) {
    loadFromStorageOnce();
    let removed = false;
    const updatedList = memoryState.properties.map((prop) => {
      if (prop.id !== propertyId || prop.roomCategories.length <= 1) {
        return prop;
      }
      const nextCategories = prop.roomCategories.filter(
        (cat) => cat.id !== categoryId
      );
      if (nextCategories.length === prop.roomCategories.length) {
        return prop;
      }
      removed = true;
      return normalizePropertyRecord({
        ...prop,
        roomCategories: nextCategories,
      });
    });

    if (removed) {
      persistAndUpdate({
        ...memoryState,
        properties: updatedList,
      });
      syncWithBackend(() =>
        apiClient.delete(`/rooms/categories/${categoryId}`)
      );
    }
    return removed;
  }

  return {
    properties: state.properties,
    activePropertyId: activeProperty?.id || DEFAULT_PROPERTY_ID,
    activeProperty: activeProperty || INITIAL_PROPERTIES[0],
    switchProperty,
    addProperty,
    updateProperty,
    removeProperty,
    updateRoomCategory,
    markOtaRateSynced,
    updateRoomUnit,
    addRoomCategory,
    removeRoomCategory,
  };
}
