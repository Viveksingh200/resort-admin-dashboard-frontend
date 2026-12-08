"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/ToastProvider";
import {
  roomCategoryFormSchema,
  validateWithYupSync,
} from "@/lib/validation/schemas";

function RoomCategoryFormBody({ initialRoom, onSave, onCancel }) {
  const isEditing = Boolean(initialRoom);
  const toast = useToast();

  const [formData, setFormData] = useState({
    name: initialRoom?.name || "",
    sampleRoomNumber: initialRoom?.sampleRoomNumber || "101",
    nightlyRate: String(initialRoom?.nightlyRate ?? 10000),
    total: String(initialRoom?.total ?? 6),
    occupied: String(initialRoom?.occupied ?? 0),
    maintenance: String(initialRoom?.maintenance ?? initialRoom?.cleaning ?? 0),
    reserved: String(initialRoom?.reserved ?? 0),
    isAvailableForBooking: initialRoom?.isAvailableForBooking !== false,
  });
  const [errors, setErrors] = useState({});

  const totalNum = Math.max(0, Number(formData.total) || 0);
  const occupiedNum = Math.max(0, Number(formData.occupied) || 0);
  const maintenanceNum = Math.max(0, Number(formData.maintenance) || 0);
  const reservedNum = Math.max(0, Number(formData.reserved) || 0);
  const assignedSum = occupiedNum + maintenanceNum + reservedNum;
  const availablePreview = Math.max(0, totalNum - assignedSum);
  const overAllocated = assignedSum > totalNum;

  function handleChange(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field] || errors.allocation) {
      setErrors((prev) => ({
        ...prev,
        [field]: undefined,
        allocation: undefined,
      }));
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validation = validateWithYupSync(roomCategoryFormSchema, {
      name: formData.name,
      sampleRoomNumber: formData.sampleRoomNumber,
      nightlyRate: formData.nightlyRate === "" ? NaN : Number(formData.nightlyRate),
      total: formData.total === "" ? NaN : Number(formData.total),
      occupied: Number(formData.occupied) || 0,
      maintenance: Number(formData.maintenance) || 0,
      reserved: Number(formData.reserved) || 0,
    });

    if (!validation.valid) {
      const nextErrors = {
        ...validation.errors,
        ...(validation.errors._form ? { allocation: validation.errors._form } : {}),
      };
      setErrors(nextErrors);
      toast.error("Check room category inputs", validation.firstMessage);
      return;
    }

    onSave({
      name: validation.value.name,
      sampleRoomNumber: validation.value.sampleRoomNumber || "101",
      nightlyRate: Math.round(Number(validation.value.nightlyRate)),
      total: Math.round(Number(validation.value.total)),
      occupied: Math.round(Number(validation.value.occupied) || 0),
      maintenance: Math.round(Number(validation.value.maintenance) || 0),
      reserved: Math.round(Number(validation.value.reserved) || 0),
      isAvailableForBooking: Boolean(formData.isAvailableForBooking),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Input
          id="room-cat-name"
          label="Room Category Name *"
          placeholder="e.g. Lakeview Suite"
          className="!text-base sm:!text-sm"
          value={formData.name}
          onChange={(e) => handleChange("name", e.target.value)}
          error={errors.name}
        />
        <Input
          id="room-sample-num"
          label="Primary / Room # Prefix"
          placeholder="e.g. 104"
          className="!text-base sm:!text-sm"
          value={formData.sampleRoomNumber}
          onChange={(e) => handleChange("sampleRoomNumber", e.target.value)}
        />
        <Input
          id="room-nightly-rate"
          type="number"
          min="500"
          step="100"
          label="Nightly Price (₹) *"
          placeholder="14500"
          className="!text-base sm:!text-sm"
          value={formData.nightlyRate}
          onChange={(e) => handleChange("nightlyRate", e.target.value)}
          error={errors.nightlyRate}
        />
        <Input
          id="room-total-count"
          type="number"
          min="1"
          label="Total Rooms *"
          className="!text-base sm:!text-sm"
          value={formData.total}
          onChange={(e) => handleChange("total", e.target.value)}
          error={errors.total}
        />
      </div>

      <div className="rounded-lg border border-[#eceae3] bg-[#faf9f6] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#181e1b]">
              Room Availability Breakdown
            </p>
            <p className="text-[11px] text-[#7c837e]">
              Set occupied, maintenance, or reserved counts to compute free rooms.
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
              overAllocated
                ? "bg-[#fcece8] text-[#b9503a]"
                : formData.isAvailableForBooking
                  ? "bg-[#eaf1ec] text-[#1b4332]"
                  : "bg-[#f4ece4] text-[#9d6b43]"
            }`}
          >
            {overAllocated
              ? "Exceeds total"
              : formData.isAvailableForBooking
                ? `${availablePreview} available`
                : "Bookings paused"}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <Input
            id="room-occupied"
            type="number"
            min="0"
            label="Occupied"
            className="!px-2.5 !text-base sm:!px-3 sm:!text-sm"
            value={formData.occupied}
            onChange={(e) => handleChange("occupied", e.target.value)}
          />
          <Input
            id="room-maintenance"
            type="number"
            min="0"
            label="Maintenance"
            className="!px-2.5 !text-base sm:!px-3 sm:!text-sm"
            value={formData.maintenance}
            onChange={(e) => handleChange("maintenance", e.target.value)}
          />
          <Input
            id="room-reserved"
            type="number"
            min="0"
            label="Reserved"
            className="!px-2.5 !text-base sm:!px-3 sm:!text-sm"
            value={formData.reserved}
            onChange={(e) => handleChange("reserved", e.target.value)}
          />
        </div>

        {errors.allocation ? (
          <p className="text-xs font-medium text-[#b9503a]">
            {errors.allocation}
          </p>
        ) : null}
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#eceae3] bg-white px-3.5 py-2.5 text-xs">
        <div>
          <span className="font-semibold text-[#181e1b]">
            Accepting New Bookings
          </span>
          <p className="text-[11px] text-[#7c837e]">
            Turn off to place this room category on temporary hold / stop-sell.
          </p>
        </div>
        <input
          type="checkbox"
          checked={formData.isAvailableForBooking}
          onChange={(e) =>
            handleChange("isAvailableForBooking", e.target.checked)
          }
          className="h-4 w-4 shrink-0 rounded border-[#d6d3cb] accent-[#1b4332]"
        />
      </label>

      <div className="flex flex-col-reverse gap-2 border-t border-[#f0eee8] pt-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" size="md" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" size="md">
          <Icon name={isEditing ? "check" : "plus"} className="h-3.5 w-3.5" />
          <span>{isEditing ? "Save changes" : "Add room category"}</span>
        </Button>
      </div>
    </form>
  );
}

export default function RoomCategoryModal({
  isOpen,
  room = null,
  propertyName = "Resortia",
  onClose,
  onSave,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={room ? `Update ${room.pluralName || room.name}` : "Add Room Category"}
      subtitle={
        room
          ? `Adjust nightly price, total inventory, and availability for ${propertyName}.`
          : `Create a new room or suite tier inside ${propertyName}.`
      }
    >
      {isOpen ? (
        <RoomCategoryFormBody
          key={room?.id || "new-room-category"}
          initialRoom={room}
          onSave={onSave}
          onCancel={onClose}
        />
      ) : null}
    </Modal>
  );
}
