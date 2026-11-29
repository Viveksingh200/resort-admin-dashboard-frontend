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

      return {
        id:
          cat.id ||
          `${slugify(propertyId)}-${slugify(cleanName)}-${index + 1}`,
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
      };
    });
}
