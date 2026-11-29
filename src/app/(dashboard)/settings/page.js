"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import PropertyFormModal from "@/features/properties/components/PropertyFormModal";
import { useProperties } from "@/features/properties/hooks/useProperties";

export default function SettingsPage() {
  const {
    properties,
    activeProperty,
    activePropertyId,
    switchProperty,
    addProperty,
    updateProperty,
  } = useProperties();

  const [modalMode, setModalMode] = useState(null);

  function handleSaveModal(formData, options) {
    if (modalMode === "edit") {
      updateProperty(activeProperty.id, formData);
    } else {
      addProperty(formData, options);
    }
    setModalMode(null);
  }

  return (
    <div className="space-y-4">
      <section className="flex flex-col gap-3 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#8a908c]">
            Configuration · Active Property
          </span>
          <h1 className="mt-0.5 text-lg font-semibold tracking-[-0.02em] text-[#181e1b]">
            Resort Settings
          </h1>
          <p className="mt-0.5 text-xs text-[#7c837e]">
            Property profile, GST tariff rules, check-in policies, and connected portfolio resorts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="md"
            onClick={() => setModalMode("edit")}
          >
            <Icon name="edit" className="h-3.5 w-3.5" />
            <span>Edit current property</span>
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={() => setModalMode("add")}
          >
            <Icon name="plus" className="h-3.5 w-3.5" />
            <span>Add property</span>
          </Button>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <article className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8a908c]">
            Active Property
          </span>
          <p className="mt-2 text-lg font-semibold text-[#181e1b]">
            {activeProperty.name}
          </p>
          <p className="mt-1 text-xs text-[#6c736f]">
            {activeProperty.location} · {activeProperty.totalRooms} rooms
          </p>
        </article>

        <article className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8a908c]">
            Check-in / Check-out
          </span>
          <p className="mt-2 text-lg font-semibold tabular-nums text-[#181e1b]">
            {activeProperty.checkInTime} / {activeProperty.checkOutTime}
          </p>
          <p className="mt-1 text-xs text-[#6c736f]">
            Manager: {activeProperty.managerName}
          </p>
        </article>

        <article className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8a908c]">
            Currency &amp; Tax
          </span>
          <p className="mt-2 text-lg font-semibold tabular-nums text-[#181e1b]">
            INR · {activeProperty.gstRate}% GST
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#6c736f]">
            GSTIN {activeProperty.gstNumber}
          </p>
        </article>
      </section>

      <section className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#181e1b]">
              Connected Properties ({properties.length})
            </h2>
            <p className="text-xs text-[#7c837e]">
              Switch between properties or add another resort location.
            </p>
          </div>
          <Link
            href="/properties"
            className="text-xs font-medium text-[#1b4332] hover:underline"
          >
            Open Properties page →
          </Link>
        </div>

        <div className="divide-y divide-[#f0eee8]">
          {properties.map((prop) => {
            const isCurrent = prop.id === activePropertyId;
            return (
              <div
                key={prop.id}
                className="flex flex-col justify-between gap-2 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#181e1b]">
                      {prop.name}
                    </span>
                    <span className="rounded-full bg-[#f4f3ee] px-2 py-0.5 text-[10.5px] font-medium text-[#5a635e]">
                      {prop.propertyType}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#7c837e]">
                    {prop.location} · {prop.totalRooms} rooms · {prop.restaurantTables} tables
                  </p>
                </div>

                {isCurrent ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf1ec] px-2.5 py-1 text-[11px] font-medium text-[#1b4332]">
                    <Icon name="check" className="h-3 w-3" />
                    <span>Active workspace</span>
                  </span>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => switchProperty(prop.id)}
                  >
                    Switch here
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <PropertyFormModal
        isOpen={Boolean(modalMode)}
        property={modalMode === "edit" ? activeProperty : null}
        onClose={() => setModalMode(null)}
        onSave={handleSaveModal}
      />
    </div>
  );
}
