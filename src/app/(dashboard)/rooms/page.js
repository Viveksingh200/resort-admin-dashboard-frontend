"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";
import RoomCategoryModal from "@/features/rooms/components/RoomCategoryModal";
import RoomIcalModal from "@/features/rooms/components/RoomIcalModal";
import { useProperties } from "@/features/properties/hooks/useProperties";

const ROOM_FILTERS = ["All", "Available", "Full / Sold Out", "Paused"];

const UNIT_STATUS_PILL = {
  Available: "bg-[#eaf1ec] text-[#1b4332]",
  Occupied: "bg-[#f2f1ec] text-[#424b47]",
  Reserved: "bg-[#f4ece4] text-[#9d6b43]",
  Maintenance: "bg-[#fcece8] text-[#b9503a]",
};

function formatInr(amount) {
  return `₹${(Number(amount) || 0).toLocaleString("en-IN")}`;
}

export default function RoomsPage() {
  const toast = useToast();
  const {
    activeProperty,
    updateRoomCategory,
    markOtaRateSynced,
    updateRoomUnit,
    addRoomCategory,
    removeRoomCategory,
  } = useProperties();

  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [cardDrafts, setCardDrafts] = useState({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [expandedUnitsCatId, setExpandedUnitsCatId] = useState(null);
  const [icalUnitTarget, setIcalUnitTarget] = useState(null);

  const summary = useMemo(() => {
    const categories = activeProperty.roomCategories;
    const totalRooms = activeProperty.totalRooms;
    const occupiedRooms = activeProperty.occupiedRooms;
    const maintenanceRooms = activeProperty.maintenanceRooms;
    const reservedRooms = activeProperty.reservedRooms || 0;
    const availableRooms = categories.reduce((sum, cat) => {
      if (cat.isAvailableForBooking === false) return sum;
      const free = Math.max(
        0,
        cat.total - cat.occupied - (cat.maintenance || 0) - (cat.reserved || 0)
      );
      return sum + free;
    }, 0);
    const rates = categories.map((c) => Number(c.nightlyRate) || 0);
    const minRate = rates.length > 0 ? Math.min(...rates) : 0;
    const maxRate = rates.length > 0 ? Math.max(...rates) : 0;
    const avgRate =
      rates.length > 0
        ? Math.round(rates.reduce((sum, r) => sum + r, 0) / rates.length)
        : 0;
    const occupancyPct =
      totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

    return {
      totalRooms,
      occupiedRooms,
      maintenanceRooms,
      reservedRooms,
      availableRooms,
      minRate,
      maxRate,
      avgRate,
      occupancyPct,
      categoriesCount: categories.length,
    };
  }, [activeProperty]);

  const enrichedCategories = useMemo(() => {
    const query = search.trim().toLowerCase();
    return activeProperty.roomCategories
      .map((cat) => {
        const reserved = cat.reserved || 0;
        const maintenance = cat.maintenance || 0;
        const physicalFree = Math.max(
          0,
          cat.total - cat.occupied - maintenance - reserved
        );
        const isPaused = cat.isAvailableForBooking === false;
        const bookableFree = isPaused ? 0 : physicalFree;

        return {
          ...cat,
          maintenance,
          reserved,
          physicalFree,
          bookableFree,
          isPaused,
        };
      })
      .filter((cat) => {
        const matchesFilter =
          statusFilter === "All" ||
          (statusFilter === "Available" && !cat.isPaused && cat.bookableFree > 0) ||
          (statusFilter === "Full / Sold Out" &&
            !cat.isPaused &&
            cat.bookableFree === 0) ||
          (statusFilter === "Paused" && cat.isPaused);

        const matchesQuery =
          !query ||
          cat.name.toLowerCase().includes(query) ||
          (cat.pluralName || "").toLowerCase().includes(query) ||
          (cat.sampleRoomNumber || "").toLowerCase().includes(query);

        return matchesFilter && matchesQuery;
      });
  }, [activeProperty.roomCategories, statusFilter, search]);

  const editingRoom = useMemo(
    () =>
      activeProperty.roomCategories.find((cat) => cat.id === editingRoomId) ||
      null,
    [activeProperty.roomCategories, editingRoomId]
  );

  function triggerToast(message) {
    toast.success("Rooms updated", message);
  }

  function updateDraftField(room, field, value) {
    setCardDrafts((prev) => ({
      ...prev,
      [room.id]: {
        nightlyRate: prev[room.id]?.nightlyRate ?? String(room.nightlyRate),
        total: prev[room.id]?.total ?? String(room.total),
        occupied: prev[room.id]?.occupied ?? String(room.occupied),
        maintenance: prev[room.id]?.maintenance ?? String(room.maintenance),
        reserved: prev[room.id]?.reserved ?? String(room.reserved),
        [field]: value,
      },
    }));
  }

  function handleSaveCard(room, parsedValues) {
    updateRoomCategory(activeProperty.id, room.id, parsedValues);
    setCardDrafts((prev) => {
      const next = { ...prev };
      delete next[room.id];
      return next;
    });
    triggerToast(
      `Updated ${room.name} · ${formatInr(parsedValues.nightlyRate)}/nt`
    );
  }

  function toggleBookingAvailability(room) {
    const willOpen = room.isAvailableForBooking === false;
    updateRoomCategory(activeProperty.id, room.id, {
      isAvailableForBooking: willOpen,
    });
    triggerToast(
      willOpen
        ? `${room.name} reopened for bookings`
        : `${room.name} paused from bookings`
    );
  }

  function openAddModal() {
    setEditingRoomId(null);
    setIsModalOpen(true);
  }

  function openEditModal(room) {
    setEditingRoomId(room.id);
    setIsModalOpen(true);
  }

  function handleSaveModal(payload) {
    if (editingRoom) {
      updateRoomCategory(activeProperty.id, editingRoom.id, payload);
      setCardDrafts((prev) => {
        const next = { ...prev };
        delete next[editingRoom.id];
        return next;
      });
      triggerToast(`Updated ${payload.name}`);
    } else {
      addRoomCategory(activeProperty.id, payload);
      triggerToast(`Added ${payload.name}`);
    }
    setIsModalOpen(false);
    setEditingRoomId(null);
  }

  function handleCopyIcalUrl(unit) {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(unit.exportIcalUrl).catch(() => {});
    }
    triggerToast(`Copied ${unit.label} master .ics URL`);
  }

  function handleSaveUnitIcal(unitId, patch) {
    if (!icalUnitTarget) return;
    updateRoomUnit(activeProperty.id, icalUnitTarget.categoryId, unitId, patch);
    setIcalUnitTarget(null);
    triggerToast(`Saved & synced .ics feeds for Room ${patch.roomNumber}`);
  }

  const activeIcalContext = useMemo(() => {
    if (!icalUnitTarget) return null;
    const category = activeProperty.roomCategories.find(
      (c) => c.id === icalUnitTarget.categoryId
    );
    const unit = category?.units?.find((u) => u.id === icalUnitTarget.unitId);
    if (!category || !unit) return null;
    return { category, unit };
  }, [icalUnitTarget, activeProperty.roomCategories]);

  const holdBufferEnabled = Boolean(activeProperty.syncConfig?.holdLastRoomBuffer);

  return (
    <div className="space-y-4">
      <section className="flex flex-col gap-3 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start justify-between gap-2 sm:block">
          <div className="min-w-0">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#8a908c]">
              {activeProperty.name} · {activeProperty.location}
            </span>
            <h1 className="mt-0.5 text-lg font-semibold tracking-[-0.02em] text-[#181e1b]">
              Rooms &amp; Tariffs
            </h1>
            <p className="mt-0.5 hidden text-xs text-[#7c837e] sm:block">
              Edit nightly room rates, room inventory, and live availability directly, or pause categories from sale.
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={openAddModal}
            className="shrink-0 touch-manipulation sm:hidden"
          >
            <Icon name="plus" className="h-3.5 w-3.5" />
            <span>Add room</span>
          </Button>
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          <Link
            href="/calendar"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#eceae3] bg-[#faf9f6] px-3.5 text-xs font-medium text-[#181e1b] hover:bg-[#f2f0ea]"
          >
            <Icon name="calendar" className="h-3.5 w-3.5 text-[#1b4332]" />
            <span>Calendar</span>
          </Link>
          <Link
            href="/bookings/new"
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[#eceae3] bg-[#faf9f6] px-3.5 text-xs font-medium text-[#181e1b] hover:bg-[#f2f0ea]"
          >
            New reservation
          </Link>
          <Button variant="primary" size="md" onClick={openAddModal}>
            <Icon name="plus" className="h-3.5 w-3.5" />
            <span>Add room type</span>
          </Button>
        </div>
      </section>

      <section className="sm:hidden rounded-lg border border-[#143527] bg-gradient-to-br from-[#193d2e] via-[#1b4332] to-[#112a1f] p-4 text-white shadow-[0_6px_18px_rgba(20,53,39,0.16)]">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-mono uppercase tracking-[0.1em] text-[#a7c7b7]">
            {activeProperty.shortName} · Tonight
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-medium tabular-nums text-[#d8ece2]">
            {summary.occupancyPct}% occupied
          </span>
        </div>

        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <p className="text-2xl font-semibold tracking-[-0.03em] tabular-nums">
            {summary.availableRooms} free{" "}
            <span className="text-xs font-normal text-[#b4d0c2]">
              of {summary.totalRooms} rooms
            </span>
          </p>
          <Link
            href="/bookings/new"
            className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white"
          >
            <span>Book</span>
            <Icon name="arrowUpRight" className="h-3 w-3" />
          </Link>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {[
            { label: "Occupied", value: summary.occupiedRooms },
            { label: "Maint.", value: summary.maintenanceRooms },
            { label: "Reserved", value: summary.reservedRooms },
            { label: "Avg Rate", value: `₹${Math.round(summary.avgRate / 1000)}k` },
          ].map((tile) => (
            <div
              key={tile.label}
              className="rounded-md border border-white/10 bg-white/[0.06] px-2 py-1.5"
            >
              <span className="block font-mono text-[8.5px] uppercase text-[#9ec0af]">
                {tile.label}
              </span>
              <span className="mt-0.5 block text-xs font-semibold tabular-nums text-white">
                {tile.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="hidden grid-cols-4 gap-4 sm:grid">
        {[
          {
            label: "Total Rooms",
            value: String(summary.totalRooms),
            note: `Across ${summary.categoriesCount} room categories`,
          },
          {
            label: "Bookable Available",
            value: String(summary.availableRooms),
            note: "Ready for immediate check-in",
          },
          {
            label: "Occupied / Maintenance",
            value: `${summary.occupiedRooms} / ${summary.maintenanceRooms}`,
            note: `${summary.reservedRooms} reserved arrival (${summary.occupancyPct}% occ)`,
          },
          {
            label: "Avg Nightly Tariff",
            value: formatInr(summary.avgRate),
            note: `${formatInr(summary.minRate)} – ${formatInr(summary.maxRate)}/nt`,
          },
        ].map((card) => (
          <article
            key={card.label}
            className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
          >
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a908c]">
              {card.label}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] tabular-nums text-[#181e1b]">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-[#7c837e]">{card.note}</p>
          </article>
        ))}
      </section>

      <div className="flex flex-col gap-2.5 rounded-lg border border-[#eceae3] bg-white p-3 sm:flex-row sm:items-center sm:justify-between sm:p-3.5">
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:pb-0">
          {ROOM_FILTERS.map((tab) => {
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs transition-colors touch-manipulation ${
                  active
                    ? "bg-[#1b4332] font-medium text-white"
                    : "bg-[#faf9f6] text-[#5a635e] hover:bg-[#f2f0ea] hover:text-[#181e1b]"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Icon
            name="search"
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a908c]"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search room category or #..."
            aria-label="Search room categories"
            className="h-9 w-full rounded-lg border border-[#eceae3] bg-[#faf9f6] pl-8.5 pr-3 text-base text-[#181e1b] placeholder:text-[#8a908c] outline-none focus:border-[#1b4332] focus:bg-white sm:text-xs"
          />
        </div>
      </div>

      {enrichedCategories.length === 0 ? (
        <div className="rounded-lg border border-[#eceae3] bg-white p-8 text-center">
          <p className="text-sm font-medium text-[#181e1b]">
            No matching room categories
          </p>
          <p className="mt-1 text-xs text-[#7c837e]">
            Try another filter or add a new room type for {activeProperty.name}.
          </p>
        </div>
      ) : (
        <section
          className="grid grid-cols-1 gap-3.5 sm:gap-4 xl:grid-cols-2"
          style={{ overflowAnchor: "none" }}
        >
          {enrichedCategories.map((room) => {
            const draft = cardDrafts[room.id];
            const rateStr = draft?.nightlyRate ?? String(room.nightlyRate);
            const totalStr = draft?.total ?? String(room.total);
            const occStr = draft?.occupied ?? String(room.occupied);
            const maintStr = draft?.maintenance ?? String(room.maintenance);
            const resStr = draft?.reserved ?? String(room.reserved);

            const parsedRate = Math.round(Number(rateStr));
            const parsedTotal = Math.round(Number(totalStr));
            const parsedOcc = Math.round(Number(occStr));
            const parsedMaint = Math.round(Number(maintStr));
            const parsedRes = Math.round(Number(resStr));

            const validRate =
              rateStr !== "" && Number.isFinite(parsedRate) && parsedRate >= 500;
            const validTotal =
              totalStr !== "" && Number.isFinite(parsedTotal) && parsedTotal >= 1;
            const validOcc =
              occStr !== "" && Number.isFinite(parsedOcc) && parsedOcc >= 0;
            const validMaint =
              maintStr !== "" && Number.isFinite(parsedMaint) && parsedMaint >= 0;
            const validRes =
              resStr !== "" && Number.isFinite(parsedRes) && parsedRes >= 0;

            const safeTotal = validTotal ? parsedTotal : room.total;
            const safeOcc = validOcc ? parsedOcc : 0;
            const safeMaint = validMaint ? parsedMaint : 0;
            const safeRes = validRes ? parsedRes : 0;

            const allocated = safeOcc + safeMaint + safeRes;
            const overAllocated = allocated > safeTotal;
            const previewFree = Math.max(0, safeTotal - allocated);

            const isDirty = Boolean(
              draft &&
                (parsedRate !== room.nightlyRate ||
                  parsedTotal !== room.total ||
                  parsedOcc !== room.occupied ||
                  parsedMaint !== room.maintenance ||
                  parsedRes !== room.reserved)
            );

            const canSave =
              isDirty &&
              validRate &&
              validTotal &&
              validOcc &&
              validMaint &&
              validRes &&
              !overAllocated;

            const occWidth =
              safeTotal > 0
                ? Math.min(100, Math.round((safeOcc / safeTotal) * 100))
                : 0;
            const resWidth =
              safeTotal > 0
                ? Math.min(
                    Math.max(0, 100 - occWidth),
                    Math.round((safeRes / safeTotal) * 100)
                  )
                : 0;
            const maintWidth =
              safeTotal > 0
                ? Math.min(
                    Math.max(0, 100 - occWidth - resWidth),
                    Math.round((safeMaint / safeTotal) * 100)
                  )
                : 0;

            function submitIfValid(event) {
              event?.preventDefault();
              if (!canSave) return;
              handleSaveCard(room, {
                nightlyRate: parsedRate,
                total: parsedTotal,
                occupied: parsedOcc,
                maintenance: parsedMaint,
                reserved: parsedRes,
              });
            }

            return (
              <form
                key={room.id}
                onSubmit={submitIfValid}
                className={`flex flex-col justify-between rounded-lg border bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5 ${
                  room.isPaused ? "border-[#e6d5cf]" : "border-[#eceae3]"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate text-[15px] font-semibold text-[#181e1b] sm:text-base">
                        {room.pluralName || room.name}
                      </h2>
                      <p className="mt-0.5 text-[11px] tabular-nums text-[#7c837e]">
                        Room #{room.sampleRoomNumber} · Saved:{" "}
                        <span className="font-medium text-[#181e1b]">
                          {room.rate}
                        </span>
                      </p>
                    </div>

                    <span
                      className={`inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[11px] font-medium tabular-nums ${
                        overAllocated
                          ? "bg-[#fcece8] text-[#b9503a]"
                          : room.isPaused
                            ? "bg-[#fcece8] text-[#b9503a]"
                            : previewFree > 0
                              ? "bg-[#eaf1ec] text-[#1b4332]"
                              : "bg-[#f4ece4] text-[#9d6b43]"
                      }`}
                    >
                      {overAllocated
                        ? "Over total"
                        : room.isPaused
                          ? "Paused"
                          : previewFree > 0
                            ? `${previewFree} free`
                            : "Sold out"}
                    </span>
                  </div>

                  <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[#eceae3]">
                    <div
                      style={{ width: `${occWidth}%` }}
                      className="h-full bg-[#1b4332] transition-[width] duration-200"
                    />
                    <div
                      style={{ width: `${resWidth}%` }}
                      className="h-full bg-[#dcc5b1] transition-[width] duration-200"
                    />
                    <div
                      style={{ width: `${maintWidth}%` }}
                      className="h-full bg-[#c2956e] transition-[width] duration-200"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor={`rate-${room.id}`}
                        className="mb-1 block font-mono text-[9.5px] font-medium uppercase tracking-[0.08em] text-[#7c837e]"
                      >
                        Price (₹/night)
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[#7c837e]">
                          ₹
                        </span>
                        <input
                          id={`rate-${room.id}`}
                          type="number"
                          inputMode="numeric"
                          min="500"
                          step="100"
                          value={rateStr}
                          onChange={(e) =>
                            updateDraftField(room, "nightlyRate", e.target.value)
                          }
                          className={`h-10 w-full rounded-md border bg-[#faf9f6] pl-6 pr-2.5 text-base font-semibold tabular-nums text-[#181e1b] outline-none transition-colors focus:bg-white sm:h-9 sm:text-sm ${
                            !validRate
                              ? "border-[#b9503a] focus:border-[#b9503a]"
                              : "border-[#e3e0d7] focus:border-[#1b4332]"
                          }`}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor={`total-${room.id}`}
                        className="mb-1 block font-mono text-[9.5px] font-medium uppercase tracking-[0.08em] text-[#7c837e]"
                      >
                        Total Rooms
                      </label>
                      <input
                        id={`total-${room.id}`}
                        type="number"
                        inputMode="numeric"
                        min="1"
                        value={totalStr}
                        onChange={(e) =>
                          updateDraftField(room, "total", e.target.value)
                        }
                        className={`h-10 w-full rounded-md border bg-[#faf9f6] px-2.5 text-base font-semibold tabular-nums text-[#181e1b] outline-none transition-colors focus:bg-white sm:h-9 sm:text-sm ${
                          !validTotal
                            ? "border-[#b9503a] focus:border-[#b9503a]"
                            : "border-[#e3e0d7] focus:border-[#1b4332]"
                        }`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      {
                        key: "occupied",
                        label: "Occupied",
                        value: occStr,
                        valid: validOcc,
                        dot: "bg-[#1b4332]",
                      },
                      {
                        key: "maintenance",
                        label: "Maintenance",
                        value: maintStr,
                        valid: validMaint,
                        dot: "bg-[#c2956e]",
                      },
                      {
                        key: "reserved",
                        label: "Reserved",
                        value: resStr,
                        valid: validRes,
                        dot: "bg-[#dcc5b1]",
                      },
                    ].map((field) => (
                      <div key={field.key}>
                        <label
                          htmlFor={`${field.key}-${room.id}`}
                          className="mb-1 flex items-center gap-1 font-mono text-[9.5px] uppercase text-[#7c837e]"
                        >
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${field.dot}`}
                          />
                          <span className="truncate">{field.label}</span>
                        </label>
                        <input
                          id={`${field.key}-${room.id}`}
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={field.value}
                          onChange={(e) =>
                            updateDraftField(room, field.key, e.target.value)
                          }
                          className={`h-10 w-full rounded-md border bg-white px-2.5 text-base font-semibold tabular-nums text-[#181e1b] outline-none transition-colors focus:bg-white sm:h-9 sm:text-sm ${
                            !field.valid || overAllocated
                              ? "border-[#b9503a] focus:border-[#b9503a]"
                              : "border-[#e3e0d7] focus:border-[#1b4332]"
                          }`}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex h-5 items-center justify-between text-[11px]">
                    {overAllocated ? (
                      <span className="font-medium text-[#b9503a]">
                        Occupied + Maintenance + Reserved ({allocated}) exceeds {safeTotal} rooms
                      </span>
                    ) : !validRate ? (
                      <span className="font-medium text-[#b9503a]">
                        Minimum nightly rate is ₹500
                      </span>
                    ) : (
                      <span className="text-[#6c736f] tabular-nums">
                        Bookable free:{" "}
                        <strong className="font-semibold text-[#1b4332]">
                          {room.isPaused ? "0 (Paused)" : `${previewFree} of ${safeTotal}`}
                        </strong>
                        {holdBufferEnabled && !room.isPaused && previewFree === 1
                          ? " · Hold 1 iCal buffer"
                          : ""}
                      </span>
                    )}
                  </div>

                  {room.otaRatePendingSync ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e7d6c6] bg-[#faf5ef] px-3 py-2 text-[11px] text-[#84552f]">
                      <span className="min-w-0">
                        <strong className="font-semibold">Direct rate updated</strong> — .ics syncs dates only, update {room.rate} on OTAs.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          markOtaRateSynced(activeProperty.id, room.id);
                          triggerToast(`${room.name} marked synced on OTAs`);
                        }}
                        className="shrink-0 rounded-md border border-[#d9bfa7] bg-white px-2 py-1 text-[10.5px] font-medium text-[#84552f] hover:bg-[#f4ece4] touch-manipulation"
                      >
                        Mark OTAs updated
                      </button>
                    </div>
                  ) : null}

                  <div className="rounded-lg border border-[#eceae3] bg-[#faf9f6]">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedUnitsCatId((prev) =>
                          prev === room.id ? null : room.id
                        )
                      }
                      aria-expanded={expandedUnitsCatId === room.id}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[11px] transition-colors hover:bg-[#f2f0ea] touch-manipulation"
                    >
                      <span className="flex items-center gap-1.5 font-medium text-[#181e1b]">
                        <Icon name="link" className="h-3.5 w-3.5 text-[#1b4332]" />
                        <span>
                          1-to-1 Room Units &amp; .ics Feeds ({room.units?.length || room.total})
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5 text-[10.5px] text-[#6c736f]">
                        <span>
                          {room.units?.filter((u) => u.syncStatus === "Healthy").length || 0} linked
                        </span>
                        <Icon
                          name="chevronDown"
                          className={`h-3.5 w-3.5 transition-transform ${
                            expandedUnitsCatId === room.id ? "rotate-180" : ""
                          }`}
                        />
                      </span>
                    </button>

                    {expandedUnitsCatId === room.id && room.units ? (
                      <div className="divide-y divide-[#eceae3] border-t border-[#eceae3] bg-white px-3 py-1">
                        {room.units.map((unit) => {
                          const linkedCount = [
                            unit.icalFeeds?.bookingCom,
                            unit.icalFeeds?.airbnb,
                            unit.icalFeeds?.makemytrip,
                          ].filter(Boolean).length;

                          return (
                            <div
                              key={unit.id}
                              className="flex flex-wrap items-center justify-between gap-2 py-2 text-[11px]"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <span className="font-mono font-semibold text-[#181e1b]">
                                  {unit.label}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                    UNIT_STATUS_PILL[unit.status] ||
                                    UNIT_STATUS_PILL.Available
                                  }`}
                                >
                                  {unit.status}
                                </span>
                                <span className="hidden text-[#8a908c] sm:inline">
                                  · {linkedCount}/3 OTA .ics ({unit.lastIcalSyncAt})
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleCopyIcalUrl(unit)}
                                  className="inline-flex h-7 items-center gap-1 rounded border border-[#e3e0d7] bg-[#faf9f6] px-2 text-[10.5px] font-medium text-[#5a635e] hover:bg-[#f2f0ea] hover:text-[#181e1b] touch-manipulation"
                                >
                                  <Icon name="copy" className="h-3 w-3" />
                                  <span>Copy .ics</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setIcalUnitTarget({
                                      categoryId: room.id,
                                      unitId: unit.id,
                                    })
                                  }
                                  className="inline-flex h-7 items-center gap-1 rounded border border-[#cfe0d5] bg-[#eaf1ec] px-2 text-[10.5px] font-medium text-[#1b4332] hover:bg-[#dce9e0] touch-manipulation"
                                >
                                  <Icon name="settings" className="h-3 w-3" />
                                  <span>Setup ({linkedCount}/3)</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#f0eee8] pt-3">
                  <button
                    type="button"
                    onClick={() => toggleBookingAvailability(room)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium transition-colors touch-manipulation sm:h-8 ${
                      room.isPaused
                        ? "border-[#cfe0d5] bg-[#eaf1ec] text-[#1b4332] hover:bg-[#dce9e0]"
                        : "border-[#e6d5cf] bg-[#faf9f6] text-[#9d6b43] hover:bg-[#fcece8] hover:text-[#b9503a]"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        room.isPaused ? "bg-[#1b4332]" : "bg-[#b9503a]"
                      }`}
                    />
                    <span>{room.isPaused ? "Reopen" : "Pause sale"}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="submit"
                      disabled={!canSave}
                      className={`inline-flex h-9 min-w-[74px] items-center justify-center gap-1 rounded-md px-3 text-xs font-medium transition-colors touch-manipulation sm:h-8 ${
                        canSave
                          ? "bg-[#1b4332] text-white hover:bg-[#143527]"
                          : "border border-[#e3e0d7] bg-[#faf9f6] text-[#8a908c]"
                      }`}
                    >
                      {canSave ? "Save" : "Synced"}
                    </button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Edit ${room.name} details`}
                      onClick={() => openEditModal(room)}
                      className="h-9 touch-manipulation sm:h-8"
                    >
                      <Icon name="edit" className="h-3 w-3" />
                      <span className="hidden sm:inline">Edit</span>
                    </Button>

                    {activeProperty.roomCategories.length > 1 ? (
                      confirmDeleteId === room.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              removeRoomCategory(activeProperty.id, room.id);
                              setConfirmDeleteId(null);
                              triggerToast(`Removed ${room.name}`);
                            }}
                            className="h-9 rounded-md bg-[#b9503a] px-2 text-[11px] font-medium text-white touch-manipulation sm:h-8"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-9 rounded-md border border-[#e3e0d7] px-2 text-[11px] text-[#5a635e] touch-manipulation sm:h-8"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(room.id)}
                          aria-label={`Remove ${room.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#eceae3] text-[#8a908c] hover:border-[#ebd0ca] hover:bg-[#fcece8] hover:text-[#b9503a] touch-manipulation sm:h-8 sm:w-8"
                        >
                          <Icon name="trash" className="h-3.5 w-3.5" />
                        </button>
                      )
                    ) : null}
                  </div>
                </div>
              </form>
            );
          })}
        </section>
      )}

      <RoomCategoryModal
        isOpen={isModalOpen}
        room={editingRoom}
        propertyName={activeProperty.name}
        onClose={() => {
          setIsModalOpen(false);
          setEditingRoomId(null);
        }}
        onSave={handleSaveModal}
      />

      <RoomIcalModal
        isOpen={Boolean(activeIcalContext)}
        roomCategory={activeIcalContext?.category || null}
        unit={activeIcalContext?.unit || null}
        onClose={() => setIcalUnitTarget(null)}
        onSave={handleSaveUnitIcal}
        onCopyExport={handleCopyIcalUrl}
      />
    </div>
  );
}
