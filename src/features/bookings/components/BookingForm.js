"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";
import { useProperties } from "@/features/properties/hooks/useProperties";
import { useBookings } from "../hooks/useBookings";
import {
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  validateBooking,
} from "../schemas/booking.schema";

export default function BookingForm({
  onSubmit,
  initialRoomId = "",
  initialRoomNumber = "",
  initialCheckInDate = "2026-11-29",
  initialCheckOutDate = "2026-12-01",
}) {
  const toast = useToast();
  const { activeProperty } = useProperties();
  const { addBooking } = useBookings();

  const roomOptions = useMemo(
    () =>
      activeProperty.roomCategories.map((cat) => {
        const freeCount = Math.max(
          0,
          cat.total - cat.occupied - (cat.maintenance || 0) - (cat.reserved || 0)
        );
        const isPaused = cat.isAvailableForBooking === false;
        const availabilityLabel = isPaused
          ? "Paused"
          : freeCount > 0
            ? `${freeCount} free`
            : "Full";

        return {
          value: cat.id,
          label: `${cat.name} (${cat.rate} · ${availabilityLabel})`,
          disabled: isPaused,
        };
      }),
    [activeProperty.roomCategories]
  );

  const [formData, setFormData] = useState({
    guestName: "",
    guestEmail: "",
    guestPhone: "",
    roomId: initialRoomId,
    roomNumber: initialRoomNumber,
    checkInDate: initialCheckInDate,
    checkOutDate: initialCheckOutDate,
    guestsCount: "2",
    paymentMethod: "Cash",
    paymentStatus: "Paid",
    paymentReference: "",
    notes: "",
  });
  const [errors, setErrors] = useState({});
  const [createdRecord, setCreatedRecord] = useState(null);

  const selectedRoomId = roomOptions.some(
    (opt) => opt.value === formData.roomId && !opt.disabled
  )
    ? formData.roomId
    : (roomOptions.find((opt) => !opt.disabled) || roomOptions[0])?.value || "";

  const selectedCategory = useMemo(
    () =>
      activeProperty.roomCategories.find((c) => c.id === selectedRoomId) ||
      activeProperty.roomCategories[0],
    [activeProperty.roomCategories, selectedRoomId]
  );

  const unitOptions = useMemo(() => {
    const units = selectedCategory?.units || [];
    if (units.length === 0 && selectedCategory) {
      return [
        {
          value: selectedCategory.sampleRoomNumber,
          label: `Room ${selectedCategory.sampleRoomNumber}`,
        },
      ];
    }
    return units.map((u) => ({
      value: u.roomNumber,
      label: `${u.label} (${u.status})`,
    }));
  }, [selectedCategory]);

  const selectedRoomNumber = unitOptions.some(
    (u) => u.value === formData.roomNumber
  )
    ? formData.roomNumber
    : (
        selectedCategory?.units?.find((u) => u.status === "Available")
          ?.roomNumber || unitOptions[0]?.value || ""
      );

  function handleChange(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const matchedUnit = selectedCategory?.units?.find(
      (u) => u.roomNumber === selectedRoomNumber
    );
    const payload = {
      ...formData,
      roomId: selectedRoomId,
      unitId: matchedUnit?.id || null,
      roomNumber: selectedRoomNumber,
      guestsCount: Number(formData.guestsCount),
    };
    const validation = validateBooking(payload);

    if (!validation.valid) {
      setErrors(validation.errors);
      toast.error(
        "Check booking inputs",
        validation.firstMessage || "Please fill all required fields"
      );
      return;
    }

    const saved = addBooking(payload);
    setCreatedRecord(saved);
    toast.success(
      `Booking ${saved.id} created`,
      `${saved.guestName} · Room ${saved.roomNumber}`
    );
    onSubmit?.(saved);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {createdRecord ? (
        <div className="flex flex-col justify-between gap-2 rounded-lg border border-[#cfe0d5] bg-[#eaf1ec] px-4 py-3 text-xs text-[#1b4332] sm:flex-row sm:items-center">
          <div>
            <p className="font-semibold">
              {createdRecord.id} saved (Walk-in · {createdRecord.paymentMethod})
            </p>
            <p className="mt-0.5 text-[#365c49]">
              {createdRecord.guestName} assigned to {createdRecord.roomName} ·{" "}
              {createdRecord.totalAmount}
            </p>
          </div>
          <Link
            href="/bookings"
            className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#1b4332] px-3 py-1.5 font-medium text-white hover:bg-[#143527]"
          >
            View in Reservations
          </Link>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#eceae3] bg-[#faf9f6] px-3.5 py-2.5 text-xs">
        <div>
          <span className="font-semibold text-[#181e1b]">
            Walk-in Manual Entry · {activeProperty.name}
          </span>
          <p className="text-[11px] text-[#6c736f]">
            OTA bookings (Booking.com, MakeMyTrip, Airbnb) sync automatically with Online payment—no form needed.
          </p>
        </div>
        <span className="rounded-md bg-[#f4ece4] px-2 py-0.5 font-mono text-[10px] font-medium text-[#9d6b43]">
          Walk-in only
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="guestName"
          label="Primary Guest Name"
          placeholder="e.g. Kabir & Nisha"
          value={formData.guestName}
          onChange={(e) => handleChange("guestName", e.target.value)}
          error={errors.guestName}
        />
        <Input
          id="guestPhone"
          type="tel"
          label="Guest Phone"
          placeholder="+91 98201 44120"
          value={formData.guestPhone}
          onChange={(e) => handleChange("guestPhone", e.target.value)}
        />
        <Input
          id="guestEmail"
          type="email"
          label="Guest Email"
          placeholder="guest@example.com"
          value={formData.guestEmail}
          onChange={(e) => handleChange("guestEmail", e.target.value)}
        />
        <Select
          id="roomId"
          label="Room Category"
          options={roomOptions}
          value={selectedRoomId}
          onChange={(e) =>
            setFormData((prev) => ({
              ...prev,
              roomId: e.target.value,
              roomNumber: "",
            }))
          }
          error={errors.roomId}
        />
        <Select
          id="roomNumber"
          label="Assign Room Unit #"
          options={unitOptions}
          value={selectedRoomNumber}
          onChange={(e) => handleChange("roomNumber", e.target.value)}
        />
        <Input
          id="checkInDate"
          type="date"
          label="Check-in Date"
          value={formData.checkInDate}
          onChange={(e) => handleChange("checkInDate", e.target.value)}
          error={errors.checkInDate}
        />
        <Input
          id="checkOutDate"
          type="date"
          label="Check-out Date"
          value={formData.checkOutDate}
          onChange={(e) => handleChange("checkOutDate", e.target.value)}
          error={errors.checkOutDate}
        />
        <Input
          id="guestsCount"
          type="number"
          min="1"
          max="10"
          label="Guests"
          value={formData.guestsCount}
          onChange={(e) => handleChange("guestsCount", e.target.value)}
        />
        <Select
          id="paymentStatus"
          label="Payment Status"
          options={PAYMENT_STATUSES.map((s) => ({ value: s, label: s }))}
          value={formData.paymentStatus}
          onChange={(e) => handleChange("paymentStatus", e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-lg border border-[#eceae3] bg-[#faf9f6] p-3.5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <span className="block font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#6c736f]">
            Walk-in Payment Method
          </span>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_METHODS.map((method) => {
              const active = formData.paymentMethod === method;
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() => handleChange("paymentMethod", method)}
                  className={`h-10 rounded-lg border text-xs font-medium transition-colors ${active
                      ? "border-[#1b4332] bg-[#1b4332] text-white"
                      : "border-[#eceae3] bg-white text-[#5a635e] hover:text-[#181e1b]"
                    }`}
                >
                  {method}
                </button>
              );
            })}
          </div>
          {errors.paymentMethod ? (
            <p className="text-xs text-[#b9503a]">{errors.paymentMethod}</p>
          ) : null}
        </div>

        <Input
          id="paymentReference"
          label={
            formData.paymentMethod === "Cash"
              ? "Cash Receipt No."
              : "Online / UPI / Card Ref"
          }
          placeholder={
            formData.paymentMethod === "Cash"
              ? "e.g. CASH-RCPT-415"
              : "e.g. UPI-88401293"
          }
          value={formData.paymentReference}
          onChange={(e) => handleChange("paymentReference", e.target.value)}
        />
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="submit" variant="primary" size="lg" className="w-full sm:w-auto">
          Save Walk-in Reservation
        </Button>
      </div>
    </form>
  );
}
