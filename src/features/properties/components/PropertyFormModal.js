"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/ToastProvider";
import {
  propertyProfileSchema,
  validateWithYupSync,
} from "@/lib/validation/schemas";
import {
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
} from "@/constants/properties-data";

function buildInitialCategories(property) {
  if (property?.roomCategories && property.roomCategories.length > 0) {
    return property.roomCategories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      total: String(cat.total),
      nightlyRate: String(cat.nightlyRate),
      sampleRoomNumber: cat.sampleRoomNumber || "101",
      occupied: cat.occupied || 0,
      maintenance: cat.maintenance ?? cat.cleaning ?? 0,
    }));
  }

  return [
    {
      id: "",
      name: "Deluxe Suite",
      total: "8",
      nightlyRate: "9500",
      sampleRoomNumber: "101",
      occupied: 0,
      maintenance: 0,
    },
    {
      id: "",
      name: "Signature Villa",
      total: "4",
      nightlyRate: "16500",
      sampleRoomNumber: "201",
      occupied: 0,
      maintenance: 0,
    },
  ];
}

function PropertyFormBody({ initialProperty, onSave, onCancel }) {
  const isEditing = Boolean(initialProperty);
  const toast = useToast();

  const [formData, setFormData] = useState({
    name: initialProperty?.name || "",
    shortName: initialProperty?.shortName || "",
    location: initialProperty?.location || "",
    propertyType: initialProperty?.propertyType || "Boutique Villa",
    status: initialProperty?.status || "Active",
    restaurantTables: String(initialProperty?.restaurantTables ?? 6),
    checkInTime: initialProperty?.checkInTime || "14:00",
    checkOutTime: initialProperty?.checkOutTime || "11:00",
    gstRate: String(initialProperty?.gstRate ?? 12),
    gstNumber: initialProperty?.gstNumber || "",
    managerName: initialProperty?.managerName || "",
    phone: initialProperty?.phone || "",
    email: initialProperty?.email || "",
  });

  const [categories, setCategories] = useState(() =>
    buildInitialCategories(initialProperty)
  );
  const [switchImmediately, setSwitchImmediately] = useState(!isEditing);
  const [errors, setErrors] = useState({});

  const totalRoomsComputed = categories.reduce(
    (sum, cat) => sum + (Math.max(0, Number(cat.total)) || 0),
    0
  );

  function handleChange(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function handleCategoryChange(index, field, value) {
    setCategories((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
    if (errors.categories) {
      setErrors((prev) => ({ ...prev, categories: undefined }));
    }
  }

  function addCategoryRow() {
    setCategories((prev) => [
      ...prev,
      {
        id: "",
        name: "",
        total: "4",
        nightlyRate: "11000",
        sampleRoomNumber: String((prev.length + 1) * 100 + 1),
        occupied: 0,
        maintenance: 0,
      },
    ]);
  }

  function removeCategoryRow(index) {
    if (categories.length <= 1) return;
    setCategories((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validation = validateWithYupSync(propertyProfileSchema, {
      name: formData.name,
      location: formData.location,
      managerName: formData.managerName,
      email: formData.email,
      restaurantTables: Number(formData.restaurantTables),
      gstRate: Number(formData.gstRate),
    });

    const nextErrors = validation.valid ? {} : { ...validation.errors };
    const validCategories = categories.filter(
      (cat) => cat.name.trim() && Number(cat.total) > 0
    );
    if (validCategories.length === 0) {
      nextErrors.categories =
        "Add at least one room category with 1 or more rooms";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error(
        "Check resort profile inputs",
        validation.firstMessage || nextErrors.categories
      );
      return;
    }

    onSave(
      {
        ...formData,
        totalRooms: totalRoomsComputed,
        roomCategories: validCategories.map((cat) => ({
          id: cat.id || undefined,
          name: cat.name.trim(),
          total: Math.max(1, Number(cat.total) || 1),
          nightlyRate: Math.max(500, Number(cat.nightlyRate) || 8500),
          sampleRoomNumber: cat.sampleRoomNumber.trim() || "101",
          occupied: cat.occupied || 0,
          maintenance: cat.maintenance ?? 0,
        })),
      },
      { switchImmediately }
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Input
          id="prop-name"
          label="Property / Resort Name *"
          placeholder="e.g. Aravalli Mist Retreat"
          value={formData.name}
          onChange={(e) => handleChange("name", e.target.value)}
          error={errors.name}
        />
        <Input
          id="prop-location"
          label="City & State *"
          placeholder="e.g. Mount Abu, Rajasthan"
          value={formData.location}
          onChange={(e) => handleChange("location", e.target.value)}
          error={errors.location}
        />
        <Select
          id="prop-type"
          label="Property Type"
          options={PROPERTY_TYPES}
          value={formData.propertyType}
          onChange={(e) => handleChange("propertyType", e.target.value)}
        />
        <Select
          id="prop-status"
          label="Operational Status"
          options={PROPERTY_STATUSES}
          value={formData.status}
          onChange={(e) => handleChange("status", e.target.value)}
        />
        <Input
          id="prop-manager"
          label="Property Manager"
          placeholder="e.g. Vikramaditya Joshi"
          value={formData.managerName}
          onChange={(e) => handleChange("managerName", e.target.value)}
        />
        <Input
          id="prop-phone"
          type="tel"
          label="Front Desk Phone"
          placeholder="+91 98290 11400"
          value={formData.phone}
          onChange={(e) => handleChange("phone", e.target.value)}
        />
        <Input
          id="prop-email"
          type="email"
          label="Property Email"
          placeholder="reservations@property.in"
          value={formData.email}
          onChange={(e) => handleChange("email", e.target.value)}
        />
        <Input
          id="prop-gstin"
          label="GSTIN (Optional)"
          placeholder="08AABCR1234F1Z5"
          value={formData.gstNumber}
          onChange={(e) => handleChange("gstNumber", e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Input
          id="prop-tables"
          type="number"
          min="0"
          label="Dining Tables"
          value={formData.restaurantTables}
          onChange={(e) => handleChange("restaurantTables", e.target.value)}
        />
        <Input
          id="prop-gst"
          type="number"
          min="0"
          max="28"
          label="GST Rate (%)"
          value={formData.gstRate}
          onChange={(e) => handleChange("gstRate", e.target.value)}
        />
        <Input
          id="prop-checkin"
          label="Check-in Time"
          value={formData.checkInTime}
          onChange={(e) => handleChange("checkInTime", e.target.value)}
        />
        <Input
          id="prop-checkout"
          label="Check-out Time"
          value={formData.checkOutTime}
          onChange={(e) => handleChange("checkOutTime", e.target.value)}
        />
      </div>

      <div className="rounded-lg border border-[#eceae3] bg-[#faf9f6] p-3.5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#181e1b]">
              Room Categories &amp; Tariffs
            </p>
            <p className="text-[11px] text-[#7c837e]">
              Total configured rooms:{" "}
              <span className="font-semibold tabular-nums text-[#1b4332]">
                {totalRoomsComputed} rooms
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={addCategoryRow}
            className="inline-flex items-center gap-1 rounded-md border border-[#e3e0d7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1b4332] hover:bg-[#f2f0ea]"
          >
            <Icon name="plus" className="h-3 w-3" />
            <span>Add room type</span>
          </button>
        </div>

        <div className="space-y-2">
          {categories.map((cat, idx) => (
            <div
              key={`${cat.id || "row"}-${idx}`}
              className="grid grid-cols-12 items-end gap-2 rounded-md border border-[#eceae3] bg-white p-2.5"
            >
              <div className="col-span-12 sm:col-span-5">
                <label className="mb-1 block text-[10px] font-medium text-[#6c736f]">
                  Category Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Lakeview Suite"
                  value={cat.name}
                  onChange={(e) =>
                    handleCategoryChange(idx, "name", e.target.value)
                  }
                  className="h-9 w-full rounded-md border border-[#eceae3] bg-[#faf9f6] px-2.5 text-base text-[#181e1b] outline-none focus:border-[#1b4332] focus:bg-white sm:h-8 sm:text-xs"
                />
              </div>
              <div className="col-span-4 sm:col-span-2">
                <label className="mb-1 block text-[10px] font-medium text-[#6c736f]">
                  Rooms
                </label>
                <input
                  type="number"
                  min="1"
                  value={cat.total}
                  onChange={(e) =>
                    handleCategoryChange(idx, "total", e.target.value)
                  }
                  className="h-9 w-full rounded-md border border-[#eceae3] bg-[#faf9f6] px-2.5 text-base tabular-nums text-[#181e1b] outline-none focus:border-[#1b4332] focus:bg-white sm:h-8 sm:px-2 sm:text-xs"
                />
              </div>
              <div className="col-span-6 sm:col-span-3">
                <label className="mb-1 block text-[10px] font-medium text-[#6c736f]">
                  Rate (₹/night)
                </label>
                <input
                  type="number"
                  min="500"
                  step="100"
                  value={cat.nightlyRate}
                  onChange={(e) =>
                    handleCategoryChange(idx, "nightlyRate", e.target.value)
                  }
                  className="h-9 w-full rounded-md border border-[#eceae3] bg-[#faf9f6] px-2.5 text-base tabular-nums text-[#181e1b] outline-none focus:border-[#1b4332] focus:bg-white sm:h-8 sm:px-2 sm:text-xs"
                />
              </div>
              <div className="col-span-2 flex items-center justify-end gap-1">
                <div className="hidden sm:block w-14">
                  <label className="mb-1 block text-[10px] font-medium text-[#6c736f]">
                    Room #
                  </label>
                  <input
                    type="text"
                    value={cat.sampleRoomNumber}
                    onChange={(e) =>
                      handleCategoryChange(
                        idx,
                        "sampleRoomNumber",
                        e.target.value
                      )
                    }
                    className="h-8 w-full rounded-md border border-[#eceae3] bg-[#faf9f6] px-1.5 text-center text-xs tabular-nums text-[#181e1b] outline-none focus:border-[#1b4332] focus:bg-white"
                  />
                </div>
                {categories.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeCategoryRow(idx)}
                    aria-label="Remove room type"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#8a908c] hover:bg-[#fcece8] hover:text-[#b9503a]"
                  >
                    <Icon name="trash" className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        {errors.categories ? (
          <p className="mt-2 text-xs font-medium text-[#b9503a]">
            {errors.categories}
          </p>
        ) : null}
      </div>

      {!isEditing ? (
        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#eceae3] bg-white px-3.5 py-2.5 text-xs text-[#181e1b]">
          <input
            type="checkbox"
            checked={switchImmediately}
            onChange={(e) => setSwitchImmediately(e.target.checked)}
            className="h-4 w-4 rounded border-[#d6d3cb] accent-[#1b4332]"
          />
          <span>Switch active CRM workspace to this property immediately</span>
        </label>
      ) : null}

      <div className="flex flex-col-reverse gap-2 border-t border-[#f0eee8] pt-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" size="md" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" size="md">
          <Icon name={isEditing ? "check" : "plus"} className="h-3.5 w-3.5" />
          <span>{isEditing ? "Save property" : "Add property"}</span>
        </Button>
      </div>
    </form>
  );
}

export default function PropertyFormModal({
  isOpen,
  property = null,
  onClose,
  onSave,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={property ? `Edit ${property.name}` : "Add New Property"}
      subtitle={
        property
          ? "Update property details, check-in policy, or room categories."
          : "Add another resort, villa, or homestay to manage from one admin CRM."
      }
    >
      {isOpen ? (
        <PropertyFormBody
          key={property?.id || "new-property"}
          initialProperty={property}
          onSave={onSave}
          onCancel={onClose}
        />
      ) : null}
    </Modal>
  );
}
