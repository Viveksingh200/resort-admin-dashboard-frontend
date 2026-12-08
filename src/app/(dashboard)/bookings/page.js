"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/ToastProvider";
import { useBookings } from "@/features/bookings/hooks/useBookings";
import BookingFilters from "@/features/bookings/components/BookingFilters";
import BookingTable from "@/features/bookings/components/BookingTable";
import BookingDetails from "@/features/bookings/components/BookingDetails";

export default function BookingsPage() {
  const toast = useToast();
  const { bookings, updateBooking, syncOtaChannels } = useBookings();
  const [status, setStatus] = useState("All");
  const [bookingType, setBookingType] = useState("All Types");
  const [paymentMethod, setPaymentMethod] = useState("All Payments");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [syncMessage, setSyncMessage] = useState("");

  const metrics = useMemo(() => {
    const otaCount = bookings.filter((b) => b.bookingType === "OTA").length;
    const walkInCount = bookings.filter((b) => b.bookingType === "Walk-in").length;
    const cashCount = bookings.filter((b) => b.paymentMethod === "Cash").length;
    const onlineCount = bookings.filter((b) => b.paymentMethod === "Online").length;
    const needsActionCount = bookings.filter(
      (b) => b.needsGuestInfo || b.reviewStatus === "Needs Review"
    ).length;
    return {
      total: bookings.length,
      otaCount,
      walkInCount,
      cashCount,
      onlineCount,
      needsActionCount,
    };
  }, [bookings]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return bookings.filter((item) => {
      const matchesStatus =
        status === "All" ||
        (status === "Needs Action"
          ? Boolean(item.needsGuestInfo) ||
            item.reviewStatus === "Needs Review"
          : item.status === status);
      const matchesType =
        bookingType === "All Types" || item.bookingType === bookingType;
      const matchesPayment =
        paymentMethod === "All Payments" || item.paymentMethod === paymentMethod;
      const matchesQuery =
        !query ||
        item.guestName.toLowerCase().includes(query) ||
        item.roomNumber.toLowerCase().includes(query) ||
        item.source.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query);

      return matchesStatus && matchesType && matchesPayment && matchesQuery;
    });
  }, [bookings, status, bookingType, paymentMethod, search]);

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.id === selectedId) || null,
    [bookings, selectedId]
  );

  function handleSyncOta() {
    const synced = syncOtaChannels();
    if (synced) {
      const msg = `Auto-synced ${synced.id} (${synced.guestName}) from ${synced.source}.`;
      setSyncMessage(msg);
      toast.success("OTA channel synced", msg);
    } else {
      setSyncMessage("All connected OTA channels are up to date.");
      toast.info("OTA channels synced", "All connected OTA calendars are up to date.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#8a908c]">
            OTA Auto-Sync · Walk-in Manual Desk
          </span>
          <h1 className="mt-0.5 text-lg font-semibold tracking-[-0.02em] text-[#181e1b]">
            Reservations &amp; Front Desk
          </h1>
          <p className="mt-0.5 text-xs text-[#7c837e]">
            OTA bookings sync automatically; walk-in entries and Cash / Online payments are managed manually.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center">
          <Link
            href="/calendar"
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[#eceae3] bg-[#faf9f6] px-3 text-xs font-medium text-[#181e1b] hover:bg-[#f2f0ea] sm:w-auto"
          >
            <Icon name="calendar" className="h-3.5 w-3.5 text-[#1b4332]" />
            <span>Calendar</span>
          </Link>
          <Button
            variant="outline"
            size="md"
            onClick={handleSyncOta}
            className="w-full sm:w-auto"
          >
            <span>Sync OTA</span>
          </Button>
          <Link
            href="/bookings/new"
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#1b4332] px-3.5 text-xs font-medium text-white hover:bg-[#143527] sm:w-auto"
          >
            <Icon name="plus" className="h-3.5 w-3.5" />
            <span>New walk-in</span>
          </Link>
        </div>
      </div>

      <section className="sm:hidden rounded-lg border border-[#143527] bg-gradient-to-br from-[#193d2e] via-[#1b4332] to-[#112a1f] p-4 text-white">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-mono uppercase tracking-[0.1em] text-[#a7c7b7]">
            Channel Mix · Live
          </span>
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[#d8ece2]">
            OTA Auto-Sync On
          </span>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {[
            { label: "Total", value: metrics.total, bar: "bg-[#88e2b2]" },
            { label: "OTA", value: metrics.otaCount, bar: "bg-[#88e2b2]" },
            { label: "Walk-in", value: metrics.walkInCount, bar: "bg-[#d8ab82]" },
            { label: "Cash", value: metrics.cashCount, bar: "bg-[#d8ab82]" },
          ].map((tile) => (
            <div
              key={tile.label}
              className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-2"
            >
              <span className="block font-mono text-[9px] uppercase text-[#9ec0af]">
                {tile.label}
              </span>
              <span className="mt-1 block text-base font-semibold tabular-nums">
                {tile.value}
              </span>
              <span className={`mt-1.5 block h-0.5 w-full rounded-full ${tile.bar}`} />
            </div>
          ))}
        </div>
      </section>

      <section className="hidden grid-cols-4 gap-4 sm:grid">
        {[
          {
            label: "Total Bookings",
            value: metrics.total,
            note: "Active resort list",
          },
          {
            label: "OTA Auto-Synced",
            value: metrics.otaCount,
            note: "Booking.com · MMT · Airbnb",
          },
          {
            label: "Walk-in Manual",
            value: metrics.walkInCount,
            note: "Admin-managed desk stays",
          },
          {
            label: "Payment Split",
            value: `${metrics.cashCount} / ${metrics.onlineCount}`,
            note: "Cash vs Online settled",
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
            <p className="mt-1 text-[11px] text-[#7c837e]">{card.note}</p>
          </article>
        ))}
      </section>

      {metrics.needsActionCount > 0 && status !== "Needs Action" ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e7d6c6] bg-[#faf5ef] px-4 py-2.5 text-xs text-[#84552f]">
          <span>
            <strong className="font-semibold">
              {metrics.needsActionCount} OTA email / .ics{" "}
              {metrics.needsActionCount === 1 ? "booking needs" : "bookings need"}
            </strong>{" "}
            guest phone or verification before check-in.
          </span>
          <button
            type="button"
            onClick={() => setStatus("Needs Action")}
            className="shrink-0 rounded-md bg-[#1b4332] px-3 py-1 text-[11px] font-medium text-white hover:bg-[#143527]"
          >
            Review ({metrics.needsActionCount})
          </button>
        </div>
      ) : null}

      {syncMessage ? (
        <div className="flex items-center justify-between rounded-lg border border-[#cfe0d5] bg-[#eaf1ec] px-3.5 py-2 text-xs text-[#1b4332]">
          <span>{syncMessage}</span>
          <button
            type="button"
            onClick={() => setSyncMessage("")}
            className="font-medium hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <section className="space-y-4 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5">
        <BookingFilters
          status={status}
          bookingType={bookingType}
          paymentMethod={paymentMethod}
          search={search}
          onStatusChange={setStatus}
          onBookingTypeChange={setBookingType}
          onPaymentMethodChange={setPaymentMethod}
          onSearchChange={setSearch}
          onReset={() => {
            setStatus("All");
            setBookingType("All Types");
            setPaymentMethod("All Payments");
            setSearch("");
          }}
        />
        <BookingTable
          bookings={filtered}
          embedded
          onSelectBooking={(booking) => setSelectedId(booking.id)}
        />
      </section>

      <Modal
        isOpen={Boolean(selectedBooking)}
        title={selectedBooking ? `Reservation ${selectedBooking.id}` : ""}
        onClose={() => setSelectedId(null)}
      >
        <BookingDetails
          key={selectedBooking?.id}
          booking={selectedBooking}
          onUpdateStatus={(id, nextStatus) => {
            updateBooking(id, { status: nextStatus });
            setSelectedId(null);
          }}
          onSaveWalkIn={(id, patch) => {
            updateBooking(id, patch);
          }}
          onVerifyOtaGuest={(id, patch) => {
            updateBooking(id, patch);
          }}
          onResyncOta={(id) => {
            updateBooking(id, { lastSyncedAt: "Just now" });
          }}
        />
      </Modal>
    </div>
  );
}
