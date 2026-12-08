"use client";

import { useMemo, useSyncExternalStore } from "react";
import { apiClient, hasBackendToken, syncWithBackend } from "@/lib/api-client";
import { INITIAL_BOOKINGS } from "@/constants/dashboard-data";
import {
  DEFAULT_CHANNEL_COMMISSIONS,
  DEFAULT_PROPERTY_ID,
} from "@/constants/properties-data";
import {
  getActivePropertyState,
  useProperties,
} from "@/features/properties/hooks/useProperties";

export function parseBookingAmount(value) {
  if (typeof value === "number") return value;
  const digits = String(value || "").replace(/[^\d]/g, "");
  return Number(digits) || 0;
}

export function getCommissionRateForBooking(booking, channelCommissions = {}) {
  if (booking.commissionPct !== undefined && booking.commissionPct !== null) {
    return Number(booking.commissionPct) || 0;
  }
  if (booking.bookingType === "Walk-in") {
    return 0;
  }
  const sourceKey = booking.source || "Booking.com";
  return Number(
    channelCommissions[sourceKey] ??
      DEFAULT_CHANNEL_COMMISSIONS[sourceKey] ??
      0
  );
}

export function computePayoutBreakdown(booking, channelCommissions = {}) {
  const grossAmount = parseBookingAmount(booking.totalAmount);
  const commissionPct = getCommissionRateForBooking(booking, channelCommissions);
  const commissionAmount = Math.round((grossAmount * commissionPct) / 100);
  const netPayout =
    booking.netPayout !== undefined && booking.netPayout !== null
      ? Number(booking.netPayout)
      : Math.max(0, grossAmount - commissionAmount);

  return {
    grossAmount,
    commissionPct,
    commissionAmount,
    netPayout,
  };
}

const STORAGE_KEY = "resortia_bookings_v1";

const ROOM_CATALOG = {
  "suite-104": {
    roomNumber: "104",
    roomTier: "Lakeview",
    roomName: "104 · Lakeview",
    roomCategory: "Lakeview Suite",
    nightlyRate: 14500,
  },
  "villa-02": {
    roomNumber: "02",
    roomTier: "Heritage",
    roomName: "02 · Heritage",
    roomCategory: "Heritage Villa",
    nightlyRate: 22000,
  },
  "garden-06": {
    roomNumber: "06",
    roomTier: "Garden",
    roomName: "06 · Garden",
    roomCategory: "Garden Pavilion",
    nightlyRate: 9800,
  },
  "cottage-03": {
    roomNumber: "03",
    roomTier: "Poolside",
    roomName: "03 · Poolside",
    roomCategory: "Poolside Cottage",
    nightlyRate: 12200,
  },
};

const INCOMING_OTA_POOL = [
  {
    initials: "VG",
    guestName: "Vikram & Diya Gill",
    guestEmail: "vikram.gill@example.com",
    guestPhone: "+91 98114 55029",
    roomNumber: "104",
    roomTier: "Lakeview",
    roomName: "104 · Lakeview",
    roomCategory: "Lakeview Suite",
    dateRange: "Nov 30 – Dec 03",
    checkInDate: "2026-11-30",
    checkOutDate: "2026-12-03",
    guestsCount: 2,
    bookingType: "OTA",
    source: "Airbnb",
    otaReference: "AIR-993012",
    icalUid: "airbnb-993012@airbnb.com",
    syncMode: "Email + iCal",
    lastSyncedAt: "Just now",
    status: "Confirmed",
    paymentMethod: "Online",
    paymentReference: "AIR-PAYOUT-4412",
    totalAmount: "₹43,500",
    paymentStatus: "Paid",
    needsGuestInfo: false,
    reviewStatus: "Verified",
    notes: "Parsed from Airbnb confirmation email & .ics feed.",
  },
  {
    initials: "NS",
    guestName: "Neha Singhania",
    guestEmail: "neha.s@example.com",
    guestPhone: "+91 98760 11234",
    roomNumber: "209",
    roomTier: "Deluxe",
    roomName: "209 · Deluxe",
    roomCategory: "Deluxe Room",
    dateRange: "Nov 29 – Dec 01",
    checkInDate: "2026-11-29",
    checkOutDate: "2026-12-01",
    guestsCount: 2,
    bookingType: "OTA",
    source: "MakeMyTrip",
    otaReference: "MMT-642190",
    icalUid: "mmt-642190@makemytrip.com",
    syncMode: "Email + iCal",
    lastSyncedAt: "Just now",
    status: "Arriving",
    paymentMethod: "Online",
    paymentReference: "MMT-PREPAID-6421",
    totalAmount: "₹24,000",
    paymentStatus: "Paid",
    needsGuestInfo: false,
    reviewStatus: "Needs Review",
    syncNote: "Date amendment email detected — confirm revised check-out and net MMT payout.",
    notes: "MakeMyTrip amendment notification parsed; verify final nights.",
  },
];

let memoryBookings = INITIAL_BOOKINGS;
let hydratedFromStorage = false;
let hydratedFromApi = false;
const listeners = new Set();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function normalizeBookings(list) {
  return list.map((item) => ({
    ...item,
    propertyId: item.propertyId || DEFAULT_PROPERTY_ID,
    needsGuestInfo: Boolean(item.needsGuestInfo),
    reviewStatus:
      item.reviewStatus ||
      (item.needsGuestInfo ? "Needs Guest Info" : "Verified"),
    ...(item.bookingType === "OTA"
      ? {
          paymentMethod: "Online",
          syncMode: item.syncMode || "Email + iCal",
        }
      : {}),
  }));
}

function loadFromStorageOnce() {
  if (typeof window !== "undefined" && !hydratedFromApi && hasBackendToken()) {
    hydratedFromApi = true;
    syncWithBackend(() => apiClient.get("/bookings")).then((res) => {
      if (Array.isArray(res?.data)) {
        setBookingsStore(res.data);
      }
    });
  }
  if (hydratedFromStorage || typeof window === "undefined") return;
  hydratedFromStorage = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        memoryBookings = normalizeBookings(parsed);
      }
    }
  } catch {
    memoryBookings = INITIAL_BOOKINGS;
  }
}

function setBookingsStore(updater) {
  loadFromStorageOnce();
  const next = typeof updater === "function" ? updater(memoryBookings) : updater;
  memoryBookings = normalizeBookings(next);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryBookings));
    } catch {
      // Ignore storage quota errors in restricted environments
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
  return memoryBookings;
}

function getServerSnapshot() {
  return INITIAL_BOOKINGS;
}

function formatShortDate(isoDate) {
  if (!isoDate) return "";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
  });
}

function resolvePropertyRoom(roomId, property) {
  const fromProperty = property?.roomCategories?.find(
    (cat) => cat.id === roomId
  );
  if (fromProperty) {
    return {
      roomNumber: fromProperty.sampleRoomNumber || "101",
      roomTier: fromProperty.tier || "Suite",
      roomName: `${fromProperty.sampleRoomNumber || "101"} · ${
        fromProperty.tier || fromProperty.name
      }`,
      roomCategory: fromProperty.name,
      nightlyRate: fromProperty.nightlyRate || 9500,
    };
  }

  if (ROOM_CATALOG[roomId]) {
    return ROOM_CATALOG[roomId];
  }

  const firstCategory = property?.roomCategories?.[0];
  if (firstCategory) {
    return {
      roomNumber: firstCategory.sampleRoomNumber || "101",
      roomTier: firstCategory.tier || "Suite",
      roomName: `${firstCategory.sampleRoomNumber || "101"} · ${
        firstCategory.tier || firstCategory.name
      }`,
      roomCategory: firstCategory.name,
      nightlyRate: firstCategory.nightlyRate || 9500,
    };
  }

  return ROOM_CATALOG["suite-104"];
}

function computeTotalAmount(room, checkInDate, checkOutDate) {
  const start = new Date(`${checkInDate}T00:00:00`);
  const end = new Date(`${checkOutDate}T00:00:00`);
  const diffDays = Math.max(
    1,
    Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) || 1
  );
  return `₹${(diffDays * room.nightlyRate).toLocaleString("en-IN")}`;
}

export function useBookings() {
  const allBookings = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  const { activePropertyId } = useProperties();

  const bookings = useMemo(
    () =>
      allBookings.filter(
        (b) => (b.propertyId || DEFAULT_PROPERTY_ID) === activePropertyId
      ),
    [allBookings, activePropertyId]
  );

  function addBooking(formData) {
    const { activePropertyId: currentPropId, activeProperty } =
      getActivePropertyState();
    const room = resolvePropertyRoom(formData.roomId, activeProperty);
    const initials = formData.guestName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");

    const paymentMethod = formData.paymentMethod === "Online" ? "Online" : "Cash";
    const nextNum = 2045 + allBookings.length;
    const assignedRoomNumber = formData.roomNumber?.trim() || room.roomNumber;

    const newId = `RES-${nextNum}`;
    const newRecord = {
      id: newId,
      propertyId: currentPropId,
      initials: initials || "G",
      guestName: formData.guestName.trim(),
      guestEmail: formData.guestEmail || activeProperty.email || "guest@resortia.in",
      guestPhone: formData.guestPhone || "+91 98000 00000",
      unitId: formData.unitId || null,
      roomNumber: assignedRoomNumber,
      roomTier: room.roomTier,
      roomName: `${assignedRoomNumber} · ${room.roomTier}`,
      roomCategory: room.roomCategory,
      dateRange: `${formatShortDate(formData.checkInDate)} – ${formatShortDate(
        formData.checkOutDate
      )}`,
      checkInDate: formData.checkInDate,
      checkOutDate: formData.checkOutDate,
      guestsCount: Number(formData.guestsCount) || 2,
      bookingType: "Walk-in",
      source: "Walk-in",
      otaReference: null,
      icalUid: `RESORTIA-${newId}`,
      syncMode: "Manual",
      lastSyncedAt: null,
      needsGuestInfo: false,
      reviewStatus: "Verified",
      status: formData.status || "Confirmed",
      paymentMethod,
      paymentReference:
        formData.paymentReference ||
        (paymentMethod === "Online"
          ? `TXN-${1040 + allBookings.length}`
          : `CASH-${1040 + allBookings.length}`),
      totalAmount:
        formData.totalAmount ||
        computeTotalAmount(
          room,
          formData.checkInDate,
          formData.checkOutDate
        ),
      paymentStatus: formData.paymentStatus || "Paid",
      notes: formData.notes || "",
    };

    setBookingsStore((prev) => [newRecord, ...prev]);
    syncWithBackend(async () => {
      const res = await apiClient.post("/bookings", {
        ...formData,
        roomNumber: assignedRoomNumber,
      });
      if (res?.data?.id) {
        setBookingsStore((prev) =>
          prev.map((item) => (item.id === newId ? res.data : item))
        );
      }
    });
    return newRecord;
  }

  function updateBooking(id, patch) {
    setBookingsStore((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const safePatch =
          item.bookingType === "OTA"
            ? { ...patch, paymentMethod: "Online" }
            : patch;
        const updated = { ...item, ...safePatch };
        if (safePatch.guestName) {
          updated.initials = safePatch.guestName
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() || "")
            .join("");
        }
        if (safePatch.checkInDate || safePatch.checkOutDate) {
          updated.dateRange = `${formatShortDate(
            updated.checkInDate
          )} – ${formatShortDate(updated.checkOutDate)}`;
        }
        return updated;
      })
    );
    syncWithBackend(() => apiClient.patch(`/bookings/${id}`, patch));
  }

  function syncOtaChannels() {
    const { activePropertyId: currentPropId, activeProperty } =
      getActivePropertyState();
    let syncedBooking = null;

    setBookingsStore((prev) => {
      const propBookings = prev.filter(
        (b) => (b.propertyId || DEFAULT_PROPERTY_ID) === currentPropId
      );
      const propertyRefs = new Set(
        propBookings.map((b) => b.otaReference).filter(Boolean)
      );
      const propertyUids = new Set(
        propBookings.map((b) => b.icalUid).filter(Boolean)
      );

      // Ignore RESORTIA-* outbound event UIDs to avoid iCal echo loops
      const nextIncoming = INCOMING_OTA_POOL.find(
        (candidate) =>
          !candidate.icalUid?.startsWith("RESORTIA-") &&
          !propertyRefs.has(candidate.otaReference) &&
          (!candidate.icalUid || !propertyUids.has(candidate.icalUid))
      );

      const refreshed = prev.map((item) =>
        item.bookingType === "OTA" &&
        (item.propertyId || DEFAULT_PROPERTY_ID) === currentPropId
          ? { ...item, lastSyncedAt: "Just now", paymentMethod: "Online" }
          : item
      );

      if (nextIncoming) {
        const propRoom = resolvePropertyRoom(null, activeProperty);
        const isDefaultProp = currentPropId === DEFAULT_PROPERTY_ID;
        syncedBooking = {
          ...nextIncoming,
          id: `RES-${2045 + prev.length}`,
          propertyId: currentPropId,
          ...(isDefaultProp
            ? {}
            : {
                roomNumber: propRoom.roomNumber,
                roomTier: propRoom.roomTier,
                roomName: propRoom.roomName,
                roomCategory: propRoom.roomCategory,
                totalAmount: `₹${(propRoom.nightlyRate * 2).toLocaleString("en-IN")}`,
              }),
        };
        return [syncedBooking, ...refreshed];
      }

      return refreshed;
    });
    syncWithBackend(() => apiClient.post("/bookings/sync-ota", {}));
    return syncedBooking;
  }

  return {
    bookings,
    allBookings,
    addBooking,
    updateBooking,
    syncOtaChannels,
  };
}
