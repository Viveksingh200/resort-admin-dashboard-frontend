export const DEFAULT_PROPERTY_ID = "PROP-01";

export const PROPERTY_TYPES = [
  "Luxury Resort",
  "Boutique Villa",
  "Heritage Haveli",
  "Hill Retreat",
  "Beach Resort",
  "Homestay",
];

export const PROPERTY_STATUSES = ["Active", "Seasonal", "Under Setup"];

export const SYNC_MODES = [
  {
    value: "ical_email",
    label: "Free iCal (.ics) + Filtered Email Webhook (₹0/yr)",
  },
  {
    value: "channel_manager_api",
    label: "Channel Manager API Adapter (Channex / Beds24 upgrade)",
  },
];

export const DEFAULT_CHANNEL_COMMISSIONS = {
  "Booking.com": 15,
  MakeMyTrip: 18,
  Airbnb: 3,
  Agoda: 15,
  "Walk-in Online": 0,
  "Walk-in Cash": 0,
};

export function createDefaultSyncConfig(shortName = "Resortia", propertyId = "PROP-01") {
  const slug = String(shortName || propertyId)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 14) || "property";

  return {
    syncMode: "ical_email",
    inboundForwardEmail: `${slug}.otas@inbound.resortia.in`,
    forwardingEmailVerified: propertyId === DEFAULT_PROPERTY_ID,
    icalPollIntervalMin: 15,
    lastSyncAt: propertyId === DEFAULT_PROPERTY_ID ? "4 mins ago" : "Not synced yet",
    holdLastRoomBuffer: false,
  };
}

export const INITIAL_PROPERTIES = [
  {
    id: DEFAULT_PROPERTY_ID,
    name: "Resortia Resort",
    shortName: "Resortia",
    location: "Udaipur, Rajasthan",
    propertyType: "Luxury Resort",
    status: "Active",
    totalRooms: 30,
    occupiedRooms: 22,
    maintenanceRooms: 2,
    reservedRooms: 1,
    restaurantTables: 12,
    checkInTime: "14:00",
    checkOutTime: "11:00",
    gstRate: 12,
    gstNumber: "08AABCR1234F1Z5",
    managerName: "Aarav Rao",
    phone: "+91 294 242 8800",
    email: "udaipur@resortia.in",
    createdAt: "2024-04-01",
    syncConfig: createDefaultSyncConfig("resortia", DEFAULT_PROPERTY_ID),
    channelCommissions: { ...DEFAULT_CHANNEL_COMMISSIONS },
    roomCategories: [
      {
        id: "suite-104",
        name: "Lakeview Suite",
        pluralName: "Lakeview Suites",
        tier: "Lakeview",
        sampleRoomNumber: "104",
        nightlyRate: 14500,
        rate: "₹14,500/nt",
        total: 10,
        occupied: 8,
        maintenance: 1,
        reserved: 1,
        isAvailableForBooking: true,
        otaRatePendingSync: false,
        lastRateUpdatedAt: "Synced Nov 28",
      },
      {
        id: "villa-02",
        name: "Heritage Villa",
        pluralName: "Heritage Villas",
        tier: "Heritage",
        sampleRoomNumber: "02",
        nightlyRate: 22000,
        rate: "₹22,000/nt",
        total: 8,
        occupied: 6,
        maintenance: 0,
        reserved: 0,
        isAvailableForBooking: true,
        otaRatePendingSync: false,
        lastRateUpdatedAt: "Synced Nov 28",
      },
      {
        id: "garden-06",
        name: "Garden Pavilion",
        pluralName: "Garden Pavilions",
        tier: "Garden",
        sampleRoomNumber: "06",
        nightlyRate: 9800,
        rate: "₹9,800/nt",
        total: 7,
        occupied: 5,
        maintenance: 1,
        reserved: 0,
        isAvailableForBooking: true,
        otaRatePendingSync: false,
        lastRateUpdatedAt: "Synced Nov 28",
      },
      {
        id: "cottage-03",
        name: "Poolside Cottage",
        pluralName: "Poolside Cottages",
        tier: "Poolside",
        sampleRoomNumber: "03",
        nightlyRate: 12200,
        rate: "₹12,200/nt",
        total: 5,
        occupied: 3,
        maintenance: 0,
        reserved: 0,
        isAvailableForBooking: true,
        otaRatePendingSync: false,
        lastRateUpdatedAt: "Synced Nov 28",
      },
    ],
  },
];

export function formatShortPropertyName(name = "") {
  const cleaned = name.trim();
  if (!cleaned) return "Property";
  if (cleaned.length <= 18) return cleaned;
  const words = cleaned.split(/\s+/);
  return words.slice(0, 2).join(" ");
}

function slugify(value) {
  return String(value || "room")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function computeUnitStatus(index, { occupied, maintenance, reserved }) {
  if (index < occupied) return "Occupied";
  if (index < occupied + reserved) return "Reserved";
  if (index < occupied + reserved + maintenance) return "Maintenance";
  return "Available";
}

function getBackendOrigin() {
  const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  return api.replace(/\/api\/?$/, "");
}

function resolveExportIcalUrl(existingUrl, propSlug, unitId) {
  const liveUrl = `${getBackendOrigin()}/api/ical/${propSlug}/${unitId}.ics`;
  if (!existingUrl || existingUrl.startsWith("https://crm.resortia.in")) {
    return liveUrl;
  }
  return existingUrl;
}

export function buildRoomUnits(propertyId, cat, categoryIndex = 0) {
  const propSlug = slugify(propertyId || DEFAULT_PROPERTY_ID);
  const existingUnits = Array.isArray(cat.units) ? cat.units : [];
  const total = Math.max(1, Number(cat.total) || 1);
  const occupied = Math.min(total, Math.max(0, Number(cat.occupied) || 0));
  const maintenance = Math.min(
    Math.max(0, total - occupied),
    Math.max(0, Number(cat.maintenance ?? cat.cleaning) || 0)
  );
  const reserved = Math.min(
    Math.max(0, total - occupied - maintenance),
    Math.max(0, Number(cat.reserved) || 0)
  );

  const baseRaw = cat.sampleRoomNumber?.trim() || String((categoryIndex + 1) * 100 + 1);
  const baseNumeric = parseInt(baseRaw, 10);
  const padWidth = baseRaw.length;
  const isDefaultProp = (propertyId || DEFAULT_PROPERTY_ID) === DEFAULT_PROPERTY_ID;

  return Array.from({ length: total }, (_, idx) => {
    const existing = existingUnits[idx];
    const derivedNum = Number.isFinite(baseNumeric)
      ? String(baseNumeric + idx).padStart(padWidth, "0")
      : `${baseRaw}-${idx + 1}`;
    const roomNumber = existing?.roomNumber?.trim() || derivedNum;
    const unitId = existing?.id || `${propSlug}-u-${slugify(cat.id || cat.name)}-${idx + 1}`;
    const defaultBookingUrl =
      isDefaultProp && idx < 2
        ? `https://admin.booking.com/hotel/extranet/ical/${propSlug}-${roomNumber}.ics`
        : "";
    const defaultAirbnbUrl =
      isDefaultProp && idx < 2
        ? `https://www.airbnb.com/calendar/ical/${categoryIndex + 1}0${idx + 4}91.ics`
        : "";

    const icalFeeds = existing?.icalFeeds
      ? {
          bookingCom: existing.icalFeeds.bookingCom || "",
          airbnb: existing.icalFeeds.airbnb || "",
          makemytrip: existing.icalFeeds.makemytrip || "",
        }
      : {
          bookingCom: defaultBookingUrl,
          airbnb: defaultAirbnbUrl,
          makemytrip: "",
        };

    const linkedCount = [
      icalFeeds.bookingCom,
      icalFeeds.airbnb,
      icalFeeds.makemytrip,
    ].filter(Boolean).length;

    return {
      id: unitId,
      roomNumber,
      label: `Room ${roomNumber}`,
      status:
        existing?.status ||
        computeUnitStatus(idx, { occupied, maintenance, reserved }),
      exportIcalUrl: resolveExportIcalUrl(existing?.exportIcalUrl, propSlug, unitId),
      icalFeeds,
      lastIcalSyncAt:
        existing?.lastIcalSyncAt ||
        (linkedCount > 0 ? "6 mins ago" : "No OTA URLs"),
      syncStatus: linkedCount > 0 ? "Healthy" : "Needs URLs",
    };
  });
}

export function normalizeRoomCategories(propertyId, rawCategories = []) {
  return rawCategories
    .filter((cat) => cat?.name?.trim())
    .map((cat, index) => {
      const nightlyRate = Math.max(500, Number(cat.nightlyRate) || 8500);
      const total = Math.max(1, Number(cat.total) || 1);
      const occupied = Math.min(total, Math.max(0, Number(cat.occupied) || 0));
      const maintenance = Math.min(
        Math.max(0, total - occupied),
        Math.max(0, Number(cat.maintenance ?? cat.cleaning) || 0)
      );
      const reserved = Math.min(
        Math.max(0, total - occupied - maintenance),
        Math.max(0, Number(cat.reserved) || 0)
      );
      const isAvailableForBooking = cat.isAvailableForBooking !== false;
      const roomNum =
        cat.sampleRoomNumber?.trim() || String((index + 1) * 100 + 1);
      const cleanName = cat.name.trim();
      const tier =
        cat.tier?.trim() || cleanName.split(/\s+/)[0] || "Signature";
      const categoryId =
        cat.id || `${slugify(propertyId)}-${slugify(cleanName)}-${index + 1}`;

      const baseCategory = {
        id: categoryId,
        name: cleanName,
        pluralName:
          cat.pluralName?.trim() ||
          (cleanName.endsWith("s") ? cleanName : `${cleanName}s`),
        tier,
        sampleRoomNumber: roomNum,
        nightlyRate,
        rate: `₹${nightlyRate.toLocaleString("en-IN")}/nt`,
        total,
        occupied,
        maintenance,
        reserved,
        isAvailableForBooking,
        otaRatePendingSync: Boolean(cat.otaRatePendingSync),
        lastRateUpdatedAt: cat.lastRateUpdatedAt || "Synced",
      };

      return {
        ...baseCategory,
        units: buildRoomUnits(propertyId, { ...baseCategory, units: cat.units }, index),
      };
    });
}
