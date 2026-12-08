"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { useToast } from "@/components/ui/ToastProvider";
import Select from "@/components/ui/Select";
import { useProperties } from "@/features/properties/hooks/useProperties";
import { computePayoutBreakdown } from "../hooks/useBookings";
import {
  bookingDetailsEditSchema,
  validateWithYupSync,
} from "@/lib/validation/schemas";
import {
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from "../schemas/booking.schema";
import { getBookingStatusTokens } from "../utils/booking-status";

function formatInr(amount) {
  return `₹${(Number(amount) || 0).toLocaleString("en-IN")}`;
}

export default function BookingDetails({
  booking,
  onUpdateStatus,
  onSaveWalkIn,
  onVerifyOtaGuest,
  onResyncOta,
}) {
  const toast = useToast();
  const { activeProperty } = useProperties();
  const [isEditing, setIsEditing] = useState(false);
  const [isCompletingGuest, setIsCompletingGuest] = useState(false);

  const [draft, setDraft] = useState(() => ({
    roomNumber: booking?.roomNumber || "",
    checkInDate: booking?.checkInDate || "",
    checkOutDate: booking?.checkOutDate || "",
    paymentMethod: booking?.paymentMethod || "Cash",
    paymentStatus: booking?.paymentStatus || "Paid",
    paymentReference: booking?.paymentReference || "",
    notes: booking?.notes || "",
  }));

  const [guestDraft, setGuestDraft] = useState(() => ({
    guestName: booking?.needsGuestInfo ? "" : booking?.guestName || "",
    guestPhone: booking?.guestPhone || "",
    guestEmail: booking?.guestEmail || "",
    notes: booking?.notes || "",
  }));

  if (!booking) {
    return (
      <p className="text-sm text-[#6c736f]">
        Select a reservation to inspect guest and room details.
      </p>
    );
  }

  const tokens = getBookingStatusTokens(booking.status);
  const isOta = booking.bookingType === "OTA";
  const isCheckedIn =
    booking.status === "Checked in" || booking.status === "Checked In";
  const needsVerification =
    Boolean(booking.needsGuestInfo) ||
    booking.reviewStatus === "Needs Review";

  const payout = computePayoutBreakdown(
    booking,
    activeProperty.channelCommissions
  );

  function handleSaveWalkIn(event) {
    event.preventDefault();
    const validation = validateWithYupSync(bookingDetailsEditSchema, {
      guestName: booking.guestName,
      guestPhone: booking.guestPhone || "",
      roomNumber: draft.roomNumber,
      checkInDate: draft.checkInDate,
      checkOutDate: draft.checkOutDate,
    });
    if (!validation.valid) {
      toast.error("Invalid reservation changes", validation.firstMessage);
      return;
    }
    if (draft.checkOutDate < draft.checkInDate) {
      toast.error("Invalid stay dates", "Check-out must be on or after check-in");
      return;
    }
    onSaveWalkIn?.(booking.id, {
      ...draft,
      roomName: `${draft.roomNumber} · ${booking.roomTier || "Suite"}`,
    });
    setIsEditing(false);
    toast.success("Reservation updated", `${booking.guestName} · Room ${draft.roomNumber}`);
  }

  function handleSaveGuestVerification(event) {
    event.preventDefault();
    if (!guestDraft.guestName.trim()) {
      toast.error("Guest name required", "Enter the guest full name before verifying");
      return;
    }
    onVerifyOtaGuest?.(booking.id, {
      guestName: guestDraft.guestName.trim() || booking.guestName,
      guestPhone: guestDraft.guestPhone.trim(),
      guestEmail: guestDraft.guestEmail.trim(),
      notes: guestDraft.notes.trim(),
      needsGuestInfo: false,
      reviewStatus: "Verified",
    });
    setIsCompletingGuest(false);
    toast.success("OTA guest verified", `${guestDraft.guestName.trim()} marked verified`);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-[#eceae3] bg-[#faf9f6] p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10.5px] font-medium uppercase tracking-wider text-[#8a908c]">
              {booking.id}
            </span>
            <span
              className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-medium ${
                isOta
                  ? "bg-[#eaf1ec] text-[#1b4332]"
                  : "bg-[#f4ece4] text-[#9d6b43]"
              }`}
            >
              {isOta
                ? `${booking.syncMode || "Email + iCal"} · ${booking.source}`
                : "Walk-in · Manual"}
            </span>
            {needsVerification ? (
              <span className="rounded-full bg-[#fcece8] px-2 py-0.5 text-[10px] font-medium text-[#b9503a]">
                {booking.reviewStatus}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-base font-semibold text-[#181e1b]">
            {booking.guestName}
          </p>
          <p className="text-xs text-[#5a635e]">
            {booking.guestEmail || "No email captured"} •{" "}
            {booking.guestPhone || "Phone missing (Extranet / check-in needed)"}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${tokens.pill}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${tokens.dot}`} />
          {booking.status}
        </span>
      </div>

      {isOta && needsVerification ? (
        <div className="rounded-lg border border-[#e7d6c6] bg-[#faf5ef] p-3.5 text-xs text-[#84552f] space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-semibold">
                {booking.needsGuestInfo
                  ? "Masked OTA Guest Contact — Complete Details"
                  : "OTA Amendment Detected — Please Verify"}
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed">
                {booking.syncNote ||
                  "Room dates are already blocked in the CRM & master .ics feed. Confirm guest phone or revised payout when ready."}
              </p>
            </div>
            {!isCompletingGuest ? (
              <button
                type="button"
                onClick={() => setIsCompletingGuest(true)}
                className="shrink-0 rounded-md bg-[#1b4332] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-[#143527]"
              >
                {booking.needsGuestInfo ? "Add guest details" : "Review & verify"}
              </button>
            ) : null}
          </div>

          {isCompletingGuest ? (
            <form
              onSubmit={handleSaveGuestVerification}
              className="space-y-3 rounded-lg border border-[#e7d6c6] bg-white p-3 text-[#181e1b]"
            >
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Input
                  id="verify-guest-name"
                  label="Guest Full Name"
                  placeholder="e.g. Aarav & Meera"
                  value={guestDraft.guestName}
                  onChange={(e) =>
                    setGuestDraft((prev) => ({
                      ...prev,
                      guestName: e.target.value,
                    }))
                  }
                  className="!text-base sm:!text-sm"
                />
                <Input
                  id="verify-guest-phone"
                  type="tel"
                  label="Guest Phone"
                  placeholder="+91 98201 44120"
                  value={guestDraft.guestPhone}
                  onChange={(e) =>
                    setGuestDraft((prev) => ({
                      ...prev,
                      guestPhone: e.target.value,
                    }))
                  }
                  className="!text-base sm:!text-sm"
                />
              </div>
              <Input
                id="verify-guest-email"
                type="email"
                label="Guest Email (Optional)"
                placeholder="guest@example.com"
                value={guestDraft.guestEmail}
                onChange={(e) =>
                  setGuestDraft((prev) => ({
                    ...prev,
                    guestEmail: e.target.value,
                  }))
                }
                className="!text-base sm:!text-sm"
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsCompletingGuest(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save &amp; Mark Verified
                </Button>
              </div>
            </form>
          ) : null}
        </div>
      ) : null}

      {isOta ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#cfe0d5] bg-[#eaf1ec]/70 px-3.5 py-2.5 text-xs text-[#1b4332]">
          <div>
            <p className="font-medium">
              Managed via {booking.source} (Online only)
            </p>
            <p className="text-[11px] text-[#3f6452]">
              Ref #{booking.otaReference || "SYNC"} ·{" "}
              {booking.icalUid ? `UID ${booking.icalUid} · ` : ""}
              Last synced {booking.lastSyncedAt || "just now"}
            </p>
          </div>
          {onResyncOta ? (
            <button
              type="button"
              onClick={() => onResyncOta(booking.id)}
              className="rounded-md border border-[#b9d4c4] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1b4332] hover:bg-[#faf9f6]"
            >
              Re-sync
            </button>
          ) : null}
        </div>
      ) : null}

      {!isOta ? (
        <div className="rounded-lg border border-[#eceae3] bg-[#faf9f6] px-3.5 py-2 text-[11px] text-[#5a635e]">
          Added to master CRM .ics feed ({booking.icalUid || `RESORTIA-${booking.id}`}). Note: OTAs refresh .ics every 30–120 mins—block manually on OTA apps for urgent same-day peak sellouts.
        </div>
      ) : null}

      {isEditing && !isOta ? (
        <form
          onSubmit={handleSaveWalkIn}
          className="space-y-3 rounded-lg border border-[#eceae3] p-3.5"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#6c736f]">
              Update Walk-in Reservation
            </span>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="text-xs text-[#7c837e] hover:text-[#181e1b]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              id="edit-room"
              label="Room Number"
              value={draft.roomNumber}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, roomNumber: e.target.value }))
              }
            />
            <Select
              id="edit-payment-method"
              label="Payment Method"
              value={draft.paymentMethod}
              options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, paymentMethod: e.target.value }))
              }
            />
            <Input
              id="edit-checkin"
              type="date"
              label="Check-in Date"
              value={draft.checkInDate}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, checkInDate: e.target.value }))
              }
            />
            <Input
              id="edit-checkout"
              type="date"
              label="Check-out Date"
              value={draft.checkOutDate}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, checkOutDate: e.target.value }))
              }
            />
            <Select
              id="edit-payment-status"
              label="Payment Status"
              value={draft.paymentStatus}
              options={PAYMENT_STATUSES.map((s) => ({ value: s, label: s }))}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, paymentStatus: e.target.value }))
              }
            />
            <Input
              id="edit-payment-ref"
              label={
                draft.paymentMethod === "Cash" ? "Receipt No." : "UPI / Txn ID"
              }
              value={draft.paymentReference}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  paymentReference: e.target.value,
                }))
              }
            />
          </div>

          <Input
            id="edit-notes"
            label="Desk Notes"
            value={draft.notes}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, notes: e.target.value }))
            }
          />

          <div className="flex justify-end gap-2 pt-1">
            <Button type="submit" variant="primary" size="md">
              Save walk-in changes
            </Button>
          </div>
        </form>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg border border-[#eceae3] p-3">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[#8a908c]">
                Room
              </dt>
              <dd className="mt-0.5 font-medium text-[#181e1b]">
                {booking.roomName}
              </dd>
            </div>
            <div className="rounded-lg border border-[#eceae3] p-3">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[#8a908c]">
                Payment ({isOta ? "Online" : booking.paymentMethod || "Cash"})
              </dt>
              <dd className="mt-0.5 font-semibold tabular-nums text-[#181e1b]">
                {booking.totalAmount}{" "}
                <span className="text-xs font-normal text-[#8a908c]">
                  ({booking.paymentStatus})
                </span>
              </dd>
            </div>
            <div className="rounded-lg border border-[#eceae3] p-3">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[#8a908c]">
                Check-in
              </dt>
              <dd className="mt-0.5 font-medium tabular-nums text-[#181e1b]">
                {booking.checkInDate}
              </dd>
            </div>
            <div className="rounded-lg border border-[#eceae3] p-3">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[#8a908c]">
                Check-out
              </dt>
              <dd className="mt-0.5 font-medium tabular-nums text-[#181e1b]">
                {booking.checkOutDate}
              </dd>
            </div>
          </dl>

          {isOta ? (
            <div className="grid grid-cols-3 gap-2 rounded-lg border border-[#eceae3] bg-[#faf9f6] p-3 text-xs">
              <div>
                <p className="font-mono text-[9.5px] uppercase text-[#8a908c]">
                  Gross Tariff
                </p>
                <p className="mt-0.5 font-semibold tabular-nums text-[#181e1b]">
                  {formatInr(payout.grossAmount)}
                </p>
              </div>
              <div>
                <p className="font-mono text-[9.5px] uppercase text-[#8a908c]">
                  OTA Fee ({payout.commissionPct}%)
                </p>
                <p className="mt-0.5 font-medium tabular-nums text-[#b9503a]">
                  -{formatInr(payout.commissionAmount)}
                </p>
              </div>
              <div>
                <p className="font-mono text-[9.5px] uppercase text-[#8a908c]">
                  Est. Bank Payout
                </p>
                <p className="mt-0.5 font-semibold tabular-nums text-[#1b4332]">
                  {formatInr(payout.netPayout)}
                </p>
              </div>
            </div>
          ) : null}

          {booking.paymentReference ? (
            <div className="flex items-center justify-between rounded-lg border border-[#eceae3] bg-[#faf9f6] px-3 py-2 text-xs">
              <span className="text-[#6c736f]">
                {!isOta && booking.paymentMethod === "Cash"
                  ? "Cash Receipt"
                  : "Online Payment Ref"}
              </span>
              <span className="font-mono font-medium text-[#181e1b]">
                {booking.paymentReference}
              </span>
            </div>
          ) : null}

          {booking.notes ? (
            <div className="rounded-lg border border-[#eceae3] bg-[#faf9f6] p-3 text-xs text-[#5a635e]">
              <span className="font-semibold text-[#181e1b]">
                Concierge Notes:{" "}
              </span>
              {booking.notes}
            </div>
          ) : null}
        </>
      )}

      <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
        {!isOta && !isEditing && onSaveWalkIn ? (
          <Button
            variant="outline"
            onClick={() => setIsEditing(true)}
            className="w-full sm:w-auto"
          >
            Edit walk-in &amp; payment
          </Button>
        ) : (
          <span className="text-[11px] text-[#8a908c]">
            {isOta
              ? "OTA bookings stay Online and update via email & .ics sync."
              : ""}
          </span>
        )}

        {onUpdateStatus ? (
          !isCheckedIn ? (
            <Button
              variant="primary"
              onClick={() => onUpdateStatus(booking.id, "Checked in")}
              className="w-full sm:w-auto"
            >
              Mark Checked in
            </Button>
          ) : (
            <Button
              variant="secondary"
              onClick={() => onUpdateStatus(booking.id, "Checked Out")}
              className="w-full sm:w-auto"
            >
              Complete Check-out
            </Button>
          )
        ) : null}
      </div>
    </div>
  );
}
