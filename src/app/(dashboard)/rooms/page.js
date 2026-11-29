"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import RoomCategoryModal from "@/features/rooms/components/RoomCategoryModal";
import { useProperties } from "@/features/properties/hooks/useProperties";

const ROOM_FILTERS = ["All", "Available", "Full / Sold Out", "Paused"];

function formatInr(amount) {
  return `₹${(Number(amount) || 0).toLocaleString("en-IN")}`;
}

export default function RoomsPage() {
  const {
    activeProperty,
    updateRoomCategory,
    addRoomCategory,
    removeRoomCategory,
  } = useProperties();

  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [cardDrafts, setCardDrafts] = useState({});
  const [toastMessage, setToastMessage] = useState("");
  const toastTimerRef = useRef(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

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
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage("");
    }, 2000);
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
                      </span>
                    )}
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

      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-4 bottom-20 z-40 flex justify-center lg:bottom-6 lg:left-auto lg:right-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#143527] bg-[#1b4332] px-3.5 py-2 text-xs font-medium text-white shadow-[0_10px_24px_rgba(20,42,32,0.28)]">
            <Icon name="check" className="h-3.5 w-3.5 text-[#88e2b2]" />
            <span>{toastMessage}</span>
          </div>
        </div>
      ) : null}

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
    </div>
  );
}
