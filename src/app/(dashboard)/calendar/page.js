"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import BookingDetails from "@/features/bookings/components/BookingDetails";
import BookingForm from "@/features/bookings/components/BookingForm";
import { useBookings } from "@/features/bookings/hooks/useBookings";
import { useProperties } from "@/features/properties/hooks/useProperties";
import {
  CALENDAR_DEFAULT_START_ISO,
  CALENDAR_TODAY_ISO,
  addDaysIso,
  bookingMatchesUnit,
  buildDateColumns,
  doesBookingCoverDate,
  formatDayLabel,
  isBookingActive,
} from "@/features/calendar/utils/calendar-dates";

function formatCompactRate(amount) {
  const num = Number(amount) || 0;
  if (num >= 1000) {
    const k = num / 1000;
    return `₹${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `₹${num}`;
}

export default function CalendarPage() {
  const { activeProperty } = useProperties();
  const { bookings, updateBooking } = useBookings();

  const [startIso, setStartIso] = useState(CALENDAR_DEFAULT_START_ISO);
  const [daysCount, setDaysCount] = useState(14);
  const [selectedDateIso, setSelectedDateIso] = useState(CALENDAR_TODAY_ISO);
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [quickBookSlot, setQuickBookSlot] = useState(null);

  const dateColumns = useMemo(
    () => buildDateColumns(startIso, daysCount),
    [startIso, daysCount]
  );

  const activeBookings = useMemo(
    () => bookings.filter(isBookingActive),
    [bookings]
  );

  // Build room groups per category + include any pre-assigned/extra bookings not yet mapped to primary unit numbers
  const roomGroups = useMemo(() => {
    const matchedBookingIds = new Set();

    const categoryGroups = activeProperty.roomCategories.map((cat) => {
      const unitRows = (cat.units || []).map((unit) => {
        const unitBookings = activeBookings.filter((b) => {
          const matched = bookingMatchesUnit(b, unit, cat);
          if (matched) matchedBookingIds.add(b.id);
          return matched;
        });

        return {
          id: unit.id,
          roomNumber: unit.roomNumber,
          label: unit.label,
          unitStatus: unit.status,
          isMaintenance: unit.status === "Maintenance",
          categoryId: cat.id,
          categoryName: cat.name,
          nightlyRate: cat.nightlyRate,
          rateLabel: cat.rate,
          bookings: unitBookings,
        };
      });

      return {
        id: cat.id,
        name: cat.pluralName || cat.name,
        singularName: cat.name,
        rate: cat.rate,
        nightlyRate: cat.nightlyRate,
        isPaused: cat.isAvailableForBooking === false,
        rows: unitRows,
      };
    });

    const unmappedBookings = activeBookings.filter(
      (b) => !matchedBookingIds.has(b.id)
    );

    if (unmappedBookings.length > 0) {
      const extraRowsByRoom = new Map();
      for (const b of unmappedBookings) {
        const key = `${b.roomNumber}-${b.roomCategory || "Extra"}`;
        if (!extraRowsByRoom.has(key)) {
          extraRowsByRoom.set(key, {
            id: `extra-${key}`,
            roomNumber: b.roomNumber,
            label: `Room ${b.roomNumber}`,
            unitStatus: "Assigned",
            isMaintenance: false,
            categoryId: activeProperty.roomCategories[0]?.id || "suite-104",
            categoryName: b.roomCategory || "Assigned Room",
            nightlyRate: activeProperty.roomCategories[0]?.nightlyRate || 14500,
            rateLabel: b.roomCategory || "Assigned",
            bookings: [],
          });
        }
        extraRowsByRoom.get(key).bookings.push(b);
      }

      categoryGroups.push({
        id: "preassigned-rooms",
        name: "Other Assigned Rooms",
        singularName: "Assigned",
        rate: "Active stays",
        nightlyRate: 0,
        isPaused: false,
        rows: Array.from(extraRowsByRoom.values()),
      });
    }

    return categoryGroups;
  }, [activeProperty.roomCategories, activeBookings]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return roomGroups
      .filter((g) => categoryFilter === "ALL" || g.id === categoryFilter)
      .map((group) => ({
        ...group,
        rows: group.rows.filter((row) => {
          if (!q) return true;
          const roomHit =
            row.label.toLowerCase().includes(q) ||
            row.roomNumber.toLowerCase().includes(q) ||
            row.categoryName.toLowerCase().includes(q);
          const guestHit = row.bookings.some(
            (b) =>
              b.guestName.toLowerCase().includes(q) ||
              b.id.toLowerCase().includes(q)
          );
          return roomHit || guestHit;
        }),
      }))
      .filter((g) => g.rows.length > 0);
  }, [roomGroups, categoryFilter, searchQuery]);

  // All physical property units only (excluding synthetic "Other Assigned Rooms" duplicates) for capacity totals
  const primaryRows = useMemo(
    () =>
      roomGroups
        .filter((g) => g.id !== "preassigned-rooms")
        .flatMap((g) => g.rows),
    [roomGroups]
  );

  // Per-date global room counts across the resort
  const dailySummaryByIso = useMemo(() => {
    const totalPhysical = primaryRows.length;
    const maintenanceCount = primaryRows.filter((r) => r.isMaintenance).length;

    const map = {};
    for (const col of dateColumns) {
      let bookedCount = 0;
      for (const b of activeBookings) {
        if (doesBookingCoverDate(b, col.iso)) {
          bookedCount += 1;
        }
      }
      const availableCount = Math.max(
        0,
        totalPhysical - bookedCount - maintenanceCount
      );
      map[col.iso] = {
        total: totalPhysical,
        booked: bookedCount,
        maintenance: maintenanceCount,
        available: availableCount,
      };
    }

    // Ensure selectedDateIso is always computed even if scrolled outside current dateColumns
    if (!map[selectedDateIso]) {
      let bookedCount = 0;
      for (const b of activeBookings) {
        if (doesBookingCoverDate(b, selectedDateIso)) {
          bookedCount += 1;
        }
      }
      map[selectedDateIso] = {
        total: totalPhysical,
        booked: bookedCount,
        maintenance: maintenanceCount,
        available: Math.max(0, totalPhysical - bookedCount - maintenanceCount),
      };
    }

    return map;
  }, [primaryRows, dateColumns, activeBookings, selectedDateIso]);

  // Breakdown for the currently selected date (category availability + booked list + free room chips)
  const selectedDayDetails = useMemo(() => {
    const bookedItems = [];
    const freeUnits = [];
    const categoryCounts = [];

    for (const group of roomGroups) {
      if (group.id === "preassigned-rooms") continue;
      let bookedInCat = 0;
      let maintInCat = 0;
      const catFreeUnits = [];

      for (const row of group.rows) {
        const covering = row.bookings.find((b) =>
          doesBookingCoverDate(b, selectedDateIso)
        );
        if (covering) {
          bookedInCat += 1;
        } else if (row.isMaintenance) {
          maintInCat += 1;
        } else if (!group.isPaused) {
          catFreeUnits.push(row);
        }
      }

      // Also count active unmapped bookings belonging to this category name
      const extraBookedInCat = activeBookings.filter(
        (b) =>
          doesBookingCoverDate(b, selectedDateIso) &&
          !rowHasBooking(group.rows, b.id) &&
          (b.roomCategory || "")
            .toLowerCase()
            .includes(group.singularName.toLowerCase())
      ).length;

      const totalBookedCat = bookedInCat + extraBookedInCat;
      const adjustedFreeCat = Math.max(
        0,
        group.rows.length - totalBookedCat - maintInCat
      );

      categoryCounts.push({
        id: group.id,
        name: group.name,
        rate: group.rate,
        total: group.rows.length,
        booked: totalBookedCat,
        maintenance: maintInCat,
        available: group.isPaused ? 0 : adjustedFreeCat,
        isPaused: group.isPaused,
      });

      if (!group.isPaused && adjustedFreeCat > 0) {
        freeUnits.push(...catFreeUnits.slice(0, adjustedFreeCat));
      }
    }

    for (const b of activeBookings) {
      if (doesBookingCoverDate(b, selectedDateIso)) {
        bookedItems.push(b);
      }
    }

    const summary = dailySummaryByIso[selectedDateIso] || {
      total: primaryRows.length,
      booked: bookedItems.length,
      maintenance: 0,
      available: 0,
    };

    return {
      summary,
      categoryCounts,
      bookedItems,
      freeUnits: freeUnits.slice(0, summary.available),
    };
  }, [roomGroups, selectedDateIso, activeBookings, dailySummaryByIso, primaryRows.length]);

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.id === selectedBookingId) || null,
    [bookings, selectedBookingId]
  );

  function shiftWindow(daysDelta) {
    const nextStart = addDaysIso(startIso, daysDelta);
    setStartIso(nextStart);
    setSelectedDateIso(addDaysIso(selectedDateIso, daysDelta));
  }

  function jumpToToday() {
    setStartIso(CALENDAR_DEFAULT_START_ISO);
    setSelectedDateIso(CALENDAR_TODAY_ISO);
  }

  return (
    <div className="space-y-4">
      <section className="flex flex-col gap-3 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#8a908c]">
            {activeProperty.name} · Room Availability Tape Chart
          </span>
          <h1 className="mt-0.5 text-lg font-semibold tracking-[-0.02em] text-[#181e1b]">
            Room Calendar &amp; Availability
          </h1>
          <p className="mt-0.5 text-xs text-[#7c837e]">
            See which room is booked on every date, daily available room counts, and tap any booking or free date.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Link
            href="/rooms"
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[#eceae3] bg-[#faf9f6] px-3.5 text-xs font-medium text-[#181e1b] hover:bg-[#f2f0ea]"
          >
            Rooms &amp; .ics
          </Link>
          <Button
            variant="primary"
            size="md"
            onClick={() =>
              setQuickBookSlot({
                roomId: activeProperty.roomCategories[0]?.id || "",
                roomNumber: "",
                checkInDate: selectedDateIso,
                checkOutDate: addDaysIso(selectedDateIso, 1),
              })
            }
          >
            <Icon name="plus" className="h-3.5 w-3.5" />
            <span>New walk-in</span>
          </Button>
        </div>
      </section>

      <section className="sm:hidden rounded-lg border border-[#143527] bg-gradient-to-br from-[#193d2e] via-[#1b4332] to-[#112a1f] p-4 text-white">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-mono uppercase tracking-[0.1em] text-[#a7c7b7]">
            {formatDayLabel(selectedDateIso)}
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[#d8ece2]">
            {selectedDayDetails.summary.total} Total Rooms
          </span>
        </div>
        <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] tabular-nums">
          {selectedDayDetails.summary.available} available{" "}
          <span className="text-xs font-normal text-[#b4d0c2]">
            ({selectedDayDetails.summary.booked} booked ·{" "}
            {selectedDayDetails.summary.maintenance} maint.)
          </span>
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-2">
            <span className="block font-mono text-[9px] uppercase text-[#9ec0af]">
              Available
            </span>
            <span className="mt-0.5 block text-sm font-semibold tabular-nums">
              {selectedDayDetails.summary.available}
            </span>
          </div>
          <div className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-2">
            <span className="block font-mono text-[9px] uppercase text-[#9ec0af]">
              Booked
            </span>
            <span className="mt-0.5 block text-sm font-semibold tabular-nums">
              {selectedDayDetails.summary.booked}
            </span>
          </div>
          <div className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-2">
            <span className="block font-mono text-[9px] uppercase text-[#9ec0af]">
              Maintenance
            </span>
            <span className="mt-0.5 block text-sm font-semibold tabular-nums">
              {selectedDayDetails.summary.maintenance}
            </span>
          </div>
        </div>
      </section>

      <section className="hidden grid-cols-4 gap-4 sm:grid">
        {[
          {
            label: "Selected Date",
            value: formatDayLabel(selectedDateIso),
            note:
              selectedDateIso === CALENDAR_TODAY_ISO
                ? "Today (Resort Date)"
                : "Click any date header to inspect",
          },
          {
            label: "Available Rooms",
            value: `${selectedDayDetails.summary.available} of ${selectedDayDetails.summary.total}`,
            note: "Open for direct or OTA bookings",
            tone: "text-[#1b4332]",
          },
          {
            label: "Booked Rooms",
            value: String(selectedDayDetails.summary.booked),
            note: "Confirmed / Checked in / Arriving",
            tone: "text-[#9d6b43]",
          },
          {
            label: "Maintenance Hold",
            value: String(selectedDayDetails.summary.maintenance),
            note: "Excluded from sellable count",
            tone: "text-[#5a635e]",
          },
        ].map((card) => (
          <article
            key={card.label}
            className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
          >
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a908c]">
              {card.label}
            </p>
            <p
              className={`mt-2 text-2xl font-semibold tracking-[-0.03em] tabular-nums ${
                card.tone || "text-[#181e1b]"
              }`}
            >
              {card.value}
            </p>
            <p className="mt-1 text-xs text-[#7c837e]">{card.note}</p>
          </article>
        ))}
      </section>

      <div className="space-y-3 rounded-lg border border-[#eceae3] bg-white p-3.5 sm:p-4">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftWindow(-7)}
              className="h-9 rounded-lg border border-[#eceae3] bg-[#faf9f6] px-3 text-xs font-medium text-[#181e1b] hover:bg-[#f2f0ea] sm:h-8"
            >
              ‹ Prev 7d
            </button>
            <button
              type="button"
              onClick={jumpToToday}
              className="h-9 rounded-lg border border-[#cfe0d5] bg-[#eaf1ec] px-3 text-xs font-medium text-[#1b4332] hover:bg-[#dce9e0] sm:h-8"
            >
              Today (Nov 29)
            </button>
            <button
              type="button"
              onClick={() => shiftWindow(7)}
              className="h-9 rounded-lg border border-[#eceae3] bg-[#faf9f6] px-3 text-xs font-medium text-[#181e1b] hover:bg-[#f2f0ea] sm:h-8"
            >
              Next 7d ›
            </button>

            <input
              type="date"
              aria-label="Calendar start date"
              value={startIso}
              onChange={(e) => {
                if (e.target.value) {
                  setStartIso(e.target.value);
                  setSelectedDateIso(e.target.value);
                }
              }}
              className="h-9 rounded-lg border border-[#eceae3] bg-white px-2.5 text-base text-[#181e1b] outline-none focus:border-[#1b4332] sm:h-8 sm:text-xs"
            />

            <div className="inline-flex rounded-lg border border-[#eceae3] bg-[#faf9f6] p-0.5">
              {[7, 14].map((span) => (
                <button
                  key={span}
                  type="button"
                  onClick={() => setDaysCount(span)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    daysCount === span
                      ? "bg-[#1b4332] text-white"
                      : "text-[#5a635e] hover:text-[#181e1b]"
                  }`}
                >
                  {span} Days
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full lg:w-64">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a908c]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search room # or guest..."
              aria-label="Search room or guest on calendar"
              className="h-9 w-full rounded-lg border border-[#eceae3] bg-[#faf9f6] pl-8.5 pr-3 text-base text-[#181e1b] placeholder:text-[#8a908c] outline-none focus:border-[#1b4332] focus:bg-white sm:h-8 sm:text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f0eee8] pt-3">
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setCategoryFilter("ALL")}
              className={`shrink-0 rounded-md px-3 py-1 text-xs transition-colors ${
                categoryFilter === "ALL"
                  ? "bg-[#1b4332] font-medium text-white"
                  : "bg-[#faf9f6] text-[#5a635e] hover:bg-[#f2f0ea]"
              }`}
            >
              All Rooms ({primaryRows.length})
            </button>
            {activeProperty.roomCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`shrink-0 rounded-md px-3 py-1 text-xs transition-colors ${
                  categoryFilter === cat.id
                    ? "bg-[#1b4332] font-medium text-white"
                    : "bg-[#faf9f6] text-[#5a635e] hover:bg-[#f2f0ea]"
                }`}
              >
                {cat.pluralName || cat.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5a635e]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs border border-[#b9d4c4] bg-[#eaf1ec]" />
              OTA Synced
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs border border-[#e7d6c6] bg-[#f4ece4]" />
              Walk-in
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs border border-[#ebbdb2] bg-[#fcece8]" />
              Needs Phone
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs border border-[#e3e0d7] bg-[#f4f3ee]" />
              Maintenance
            </span>
          </div>
        </div>
      </div>

      <section className="overflow-hidden rounded-lg border border-[#eceae3] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#eceae3] bg-[#faf9f6]">
                <th className="sticky left-0 z-20 min-w-[144px] border-r border-[#eceae3] bg-[#faf9f6] px-3 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6c736f] sm:min-w-[180px]">
                  Room / Category
                </th>
                {dateColumns.map((col) => {
                  const isSelected = col.iso === selectedDateIso;
                  return (
                    <th
                      key={col.iso}
                      className={`min-w-[82px] border-r border-[#f0eee8] px-1.5 py-2 text-center last:border-r-0 ${
                        isSelected
                          ? "bg-[#eaf1ec]"
                          : col.isWeekend
                            ? "bg-[#f6f4ef]"
                            : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedDateIso(col.iso)}
                        className="flex w-full flex-col items-center rounded py-0.5 hover:bg-black/[0.03]"
                      >
                        <span
                          className={`font-mono text-[9.5px] uppercase ${
                            col.isToday || isSelected
                              ? "font-semibold text-[#1b4332]"
                              : "text-[#8a908c]"
                          }`}
                        >
                          {col.isToday ? "Today" : col.dayName}
                        </span>
                        <span
                          className={`text-xs font-semibold tabular-nums ${
                            isSelected ? "text-[#1b4332]" : "text-[#181e1b]"
                          }`}
                        >
                          {col.monthShort} {col.dayNum}
                        </span>
                      </button>
                    </th>
                  );
                })}
              </tr>

              <tr className="border-b border-[#eceae3] bg-[#fcfbf8]">
                <th className="sticky left-0 z-20 border-r border-[#eceae3] bg-[#fcfbf8] px-3 py-2 text-[11px] font-semibold text-[#1b4332]">
                  Available Across Resort
                </th>
                {dateColumns.map((col) => {
                  const sum = dailySummaryByIso[col.iso];
                  const pctLow = sum.available <= 2;
                  return (
                    <td
                      key={col.iso}
                      className={`border-r border-[#f0eee8] px-1.5 py-2 text-center last:border-r-0 ${
                        col.iso === selectedDateIso ? "bg-[#eaf1ec]/55" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedDateIso(col.iso)}
                        className={`inline-flex rounded-full px-2 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums ${
                          sum.available === 0
                            ? "bg-[#fcece8] text-[#b9503a]"
                            : pctLow
                              ? "bg-[#f4ece4] text-[#9d6b43]"
                              : "bg-[#eaf1ec] text-[#1b4332]"
                        }`}
                      >
                        {sum.available}/{sum.total}
                      </button>
                    </td>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {filteredGroups.map((group) => (
                <FragmentGroup
                  key={group.id}
                  group={group}
                  dateColumns={dateColumns}
                  selectedDateIso={selectedDateIso}
                  activeBookings={activeBookings}
                  onSelectBooking={(b) => setSelectedBookingId(b.id)}
                  onSelectFreeDate={(row, dateIso) =>
                    setQuickBookSlot({
                      roomId: row.categoryId,
                      roomNumber: row.roomNumber,
                      checkInDate: dateIso,
                      checkOutDate: addDaysIso(dateIso, 1),
                    })
                  }
                />
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#181e1b]">
              Daily Breakdown · {formatDayLabel(selectedDateIso)}
            </h2>
            <p className="text-xs text-[#7c837e]">
              {selectedDayDetails.summary.available} rooms available ·{" "}
              {selectedDayDetails.summary.booked} booked ·{" "}
              {selectedDayDetails.summary.maintenance} maintenance
            </p>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 max-w-full">
            {dateColumns.slice(0, 7).map((col) => (
              <button
                key={col.iso}
                type="button"
                onClick={() => setSelectedDateIso(col.iso)}
                className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium tabular-nums transition-colors ${
                  col.iso === selectedDateIso
                    ? "bg-[#1b4332] text-white"
                    : "border border-[#eceae3] bg-[#faf9f6] text-[#5a635e] hover:bg-[#f2f0ea]"
                }`}
              >
                {col.monthShort} {col.dayNum}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {selectedDayDetails.categoryCounts.map((cat) => (
            <div
              key={cat.id}
              className="rounded-lg border border-[#eceae3] bg-[#faf9f6] p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold text-[#181e1b]">
                  {cat.name}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                    cat.isPaused || cat.available === 0
                      ? "bg-[#fcece8] text-[#b9503a]"
                      : "bg-[#eaf1ec] text-[#1b4332]"
                  }`}
                >
                  {cat.isPaused
                    ? "Paused"
                    : `${cat.available}/${cat.total} free`}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#7c837e] tabular-nums">
                {cat.booked} booked · {cat.maintenance} maint · {cat.rate}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2 rounded-lg border border-[#eceae3] p-3.5">
            <h3 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#8a908c]">
              Booked Rooms on {formatDayLabel(selectedDateIso)} (
              {selectedDayDetails.bookedItems.length})
            </h3>
            {selectedDayDetails.bookedItems.length === 0 ? (
              <p className="py-3 text-xs text-[#7c837e]">
                All sellable rooms are free on this date.
              </p>
            ) : (
              <div className="divide-y divide-[#f2f0ea]">
                {selectedDayDetails.bookedItems.map((booking) => (
                  <button
                    key={booking.id}
                    type="button"
                    onClick={() => setSelectedBookingId(booking.id)}
                    className="flex w-full items-center justify-between gap-2 py-2.5 text-left transition-colors hover:bg-[#faf9f6]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#181e1b]">
                        Room {booking.roomNumber} · {booking.guestName}
                      </p>
                      <p className="text-[11px] text-[#7c837e] tabular-nums">
                        {booking.source} · {booking.dateRange}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        booking.needsGuestInfo
                          ? "bg-[#fcece8] text-[#b9503a]"
                          : booking.bookingType === "OTA"
                            ? "bg-[#eaf1ec] text-[#1b4332]"
                            : "bg-[#f4ece4] text-[#9d6b43]"
                      }`}
                    >
                      {booking.needsGuestInfo ? "Add guest" : booking.status}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2 rounded-lg border border-[#eceae3] p-3.5">
            <h3 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#8a908c]">
              Free Rooms Ready to Book ({selectedDayDetails.freeUnits.length})
            </h3>
            {selectedDayDetails.freeUnits.length === 0 ? (
              <p className="py-3 text-xs text-[#b9503a]">
                No free rooms left on {formatDayLabel(selectedDateIso)}.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selectedDayDetails.freeUnits.map((unit) => (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() =>
                      setQuickBookSlot({
                        roomId: unit.categoryId,
                        roomNumber: unit.roomNumber,
                        checkInDate: selectedDateIso,
                        checkOutDate: addDaysIso(selectedDateIso, 1),
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#cfe0d5] bg-[#eaf1ec]/65 px-2.5 py-1.5 text-[11px] font-medium text-[#1b4332] transition-colors hover:bg-[#dce9e0]"
                  >
                    <span className="font-semibold">{unit.label}</span>
                    <span className="text-[#4a6f5b]">
                      · {formatCompactRate(unit.nightlyRate)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <Modal
        isOpen={Boolean(selectedBooking)}
        title={selectedBooking ? `Reservation ${selectedBooking.id}` : ""}
        onClose={() => setSelectedBookingId(null)}
      >
        <BookingDetails
          key={selectedBooking?.id}
          booking={selectedBooking}
          onUpdateStatus={(id, nextStatus) => {
            updateBooking(id, { status: nextStatus });
            setSelectedBookingId(null);
          }}
          onSaveWalkIn={(id, patch) => updateBooking(id, patch)}
          onVerifyOtaGuest={(id, patch) => updateBooking(id, patch)}
          onResyncOta={(id) => updateBooking(id, { lastSyncedAt: "Just now" })}
        />
      </Modal>

      <Modal
        isOpen={Boolean(quickBookSlot)}
        title="Quick Walk-in Reservation"
        subtitle={
          quickBookSlot
            ? `Prefilled for ${
                quickBookSlot.roomNumber
                  ? `Room ${quickBookSlot.roomNumber} · `
                  : ""
              }${formatDayLabel(quickBookSlot.checkInDate)}`
            : ""
        }
        onClose={() => setQuickBookSlot(null)}
      >
        {quickBookSlot ? (
          <BookingForm
            key={`${quickBookSlot.roomId}-${quickBookSlot.roomNumber}-${quickBookSlot.checkInDate}`}
            initialRoomId={quickBookSlot.roomId}
            initialRoomNumber={quickBookSlot.roomNumber}
            initialCheckInDate={quickBookSlot.checkInDate}
            initialCheckOutDate={quickBookSlot.checkOutDate}
            onSubmit={() => setQuickBookSlot(null)}
          />
        ) : null}
      </Modal>
    </div>
  );
}

function rowHasBooking(rows, bookingId) {
  return rows.some((r) => r.bookings.some((b) => b.id === bookingId));
}

function FragmentGroup({
  group,
  dateColumns,
  selectedDateIso,
  activeBookings,
  onSelectBooking,
  onSelectFreeDate,
}) {
  const isSynthetic = group.id === "preassigned-rooms";

  return (
    <>
      <tr className="border-b border-[#eceae3] bg-[#faf9f6]">
        <td className="sticky left-0 z-10 border-r border-[#eceae3] bg-[#faf9f6] px-3 py-2">
          <p className="font-semibold text-[#181e1b]">{group.name}</p>
          <p className="text-[10.5px] text-[#7c837e]">
            {group.rows.length} units · {group.rate}
          </p>
        </td>
        {dateColumns.map((col) => {
          if (isSynthetic) {
            return (
              <td
                key={col.iso}
                className="border-r border-[#f0eee8] bg-[#faf9f6] last:border-r-0"
              />
            );
          }

          const maintCount = group.rows.filter((r) => r.isMaintenance).length;
          const bookedInsideRows = group.rows.filter((r) =>
            r.bookings.some((b) => doesBookingCoverDate(b, col.iso))
          ).length;
          const extraInCategory = activeBookings.filter(
            (b) =>
              doesBookingCoverDate(b, col.iso) &&
              !rowHasBooking(group.rows, b.id) &&
              (b.roomCategory || "")
                .toLowerCase()
                .includes(group.singularName.toLowerCase())
          ).length;
          const freeInCat = group.isPaused
            ? 0
            : Math.max(
                0,
                group.rows.length - bookedInsideRows - extraInCategory - maintCount
              );

          return (
            <td
              key={col.iso}
              className={`border-r border-[#f0eee8] px-1.5 py-2 text-center font-mono text-[10.5px] tabular-nums last:border-r-0 ${
                col.iso === selectedDateIso ? "bg-[#eaf1ec]/55" : ""
              }`}
            >
              <span
                className={
                  group.isPaused || freeInCat === 0
                    ? "font-semibold text-[#b9503a]"
                    : "font-medium text-[#1b4332]"
                }
              >
                {group.isPaused
                  ? "Paused"
                  : `${freeInCat}/${group.rows.length}`}
              </span>
            </td>
          );
        })}
      </tr>

      {group.rows.map((row) => (
        <tr
          key={row.id}
          className="border-b border-[#f2f0ea] transition-colors hover:bg-[#fcfbf8]"
        >
          <td className="sticky left-0 z-10 border-r border-[#eceae3] bg-white px-3 py-2">
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-mono text-xs font-medium text-[#181e1b]">
                {row.label}
              </span>
              {row.isMaintenance ? (
                <span className="rounded bg-[#fcece8] px-1.5 py-0.5 text-[9.5px] font-medium text-[#b9503a]">
                  Maint.
                </span>
              ) : null}
            </div>
            <span className="block truncate text-[10px] text-[#8a908c]">
              {row.categoryName}
            </span>
          </td>

          {dateColumns.map((col) => {
            const booking = row.bookings.find((b) =>
              doesBookingCoverDate(b, col.iso)
            );
            const isSelectedCol = col.iso === selectedDateIso;

            if (booking) {
              const isCheckIn = booking.checkInDate === col.iso;
              const isWalkIn = booking.bookingType !== "OTA";
              const cellStyle = booking.needsGuestInfo
                ? "border-[#ebbdb2] bg-[#fcece8] text-[#b9503a]"
                : isWalkIn
                  ? "border-[#e7d6c6] bg-[#f4ece4] text-[#84552f]"
                  : "border-[#b9d4c4] bg-[#eaf1ec] text-[#1b4332]";

              return (
                <td
                  key={col.iso}
                  className={`border-r border-[#f2f0ea] p-1 last:border-r-0 ${
                    isSelectedCol ? "bg-[#eaf1ec]/25" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectBooking(booking)}
                    title={`${booking.guestName} (${booking.source}) · ${booking.dateRange}`}
                    className={`flex h-9 w-full flex-col justify-center rounded border px-1.5 text-left transition-opacity hover:opacity-90 ${cellStyle}`}
                  >
                    <span className="truncate text-[10px] font-semibold leading-tight">
                      {isCheckIn ? booking.guestName.split(" ")[0] : booking.id}
                    </span>
                    <span className="truncate font-mono text-[9px] leading-tight opacity-85">
                      {booking.needsGuestInfo ? "Add guest" : booking.source}
                    </span>
                  </button>
                </td>
              );
            }

            if (row.isMaintenance) {
              return (
                <td
                  key={col.iso}
                  className={`border-r border-[#f2f0ea] p-1 text-center last:border-r-0 ${
                    isSelectedCol ? "bg-[#eaf1ec]/25" : ""
                  }`}
                >
                  <div className="flex h-9 items-center justify-center rounded bg-[#f4f3ee] font-mono text-[9.5px] text-[#8a908c]">
                    Maint.
                  </div>
                </td>
              );
            }

            if (group.isPaused) {
              return (
                <td
                  key={col.iso}
                  className="border-r border-[#f2f0ea] p-1 text-center last:border-r-0"
                >
                  <div className="flex h-9 items-center justify-center rounded bg-[#faf9f6] font-mono text-[9.5px] text-[#b2b7b4]">
                    Paused
                  </div>
                </td>
              );
            }

            return (
              <td
                key={col.iso}
                className={`border-r border-[#f2f0ea] p-1 last:border-r-0 ${
                  isSelectedCol ? "bg-[#eaf1ec]/25" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectFreeDate(row, col.iso)}
                  aria-label={`Book ${row.label} on ${col.iso}`}
                  className="group flex h-9 w-full items-center justify-center rounded border border-transparent text-[10px] text-[#9aa09c] transition-colors hover:border-[#cfe0d5] hover:bg-[#eaf1ec] hover:text-[#1b4332]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#cfe0d5] group-hover:hidden" />
                  <span className="hidden font-medium group-hover:inline">
                    + Book
                  </span>
                </button>
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}
