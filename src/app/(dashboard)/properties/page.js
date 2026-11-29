"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import PropertyFormModal from "@/features/properties/components/PropertyFormModal";
import { useProperties } from "@/features/properties/hooks/useProperties";
import { useBookings } from "@/features/bookings/hooks/useBookings";
import { useEmployees } from "@/features/employees/hooks/useEmployees";
import {
  formatInr,
  parseInrAmount,
  useBankAccounts,
} from "@/features/account/hooks/useBankAccounts";
import { DEFAULT_PROPERTY_ID } from "@/constants/properties-data";

const FILTER_TABS = ["All", "Active", "Seasonal", "Under Setup"];

const STATUS_BADGE = {
  Active: "bg-[#eaf1ec] text-[#1b4332]",
  Seasonal: "bg-[#f4ece4] text-[#9d6b43]",
  "Under Setup": "bg-[#f2f1ec] text-[#5a635e]",
};

export default function PropertiesPage() {
  const {
    properties,
    activePropertyId,
    activeProperty,
    switchProperty,
    addProperty,
    updateProperty,
    removeProperty,
  } = useProperties();
  const { allBookings } = useBookings();
  const { allEmployees } = useEmployees();
  const { allAccounts } = useBankAccounts();

  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);

  const portfolioStats = useMemo(() => {
    const totalRooms = properties.reduce(
      (sum, p) => sum + (p.totalRooms || 0),
      0
    );
    const totalTables = properties.reduce(
      (sum, p) => sum + (p.restaurantTables || 0),
      0
    );
    const activeCount = properties.filter((p) => p.status === "Active").length;
    const portfolioRevenue = allBookings.reduce(
      (sum, b) => sum + parseInrAmount(b.totalAmount),
      0
    );

    return {
      totalProperties: properties.length,
      activeCount,
      totalRooms,
      totalTables,
      portfolioRevenue,
      totalBookings: allBookings.length,
    };
  }, [properties, allBookings]);

  const countsByProperty = useMemo(() => {
    const map = {};
    for (const prop of properties) {
      map[prop.id] = { bookings: 0, revenue: 0, employees: 0, banks: 0 };
    }
    for (const b of allBookings) {
      const pid = b.propertyId || DEFAULT_PROPERTY_ID;
      if (map[pid]) {
        map[pid].bookings += 1;
        map[pid].revenue += parseInrAmount(b.totalAmount);
      }
    }
    for (const emp of allEmployees) {
      const pid = emp.propertyId || DEFAULT_PROPERTY_ID;
      if (map[pid]) map[pid].employees += 1;
    }
    for (const acc of allAccounts) {
      const pid = acc.propertyId || DEFAULT_PROPERTY_ID;
      if (map[pid]) map[pid].banks += 1;
    }
    return map;
  }, [properties, allBookings, allEmployees, allAccounts]);

  const filteredProperties = useMemo(() => {
    const query = search.trim().toLowerCase();
    return properties.filter((prop) => {
      const matchesStatus =
        statusFilter === "All" || prop.status === statusFilter;
      const matchesQuery =
        !query ||
        prop.name.toLowerCase().includes(query) ||
        prop.location.toLowerCase().includes(query) ||
        prop.propertyType.toLowerCase().includes(query) ||
        (prop.managerName || "").toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [properties, statusFilter, search]);

  const editingProperty = useMemo(
    () => properties.find((p) => p.id === editingId) || null,
    [properties, editingId]
  );

  function openAddModal() {
    setEditingId(null);
    setIsModalOpen(true);
  }

  function openEditModal(prop) {
    setEditingId(prop.id);
    setIsModalOpen(true);
  }

  function handleSaveProperty(formData, options) {
    if (editingProperty) {
      updateProperty(editingProperty.id, formData);
    } else {
      addProperty(formData, options);
    }
    setIsModalOpen(false);
    setEditingId(null);
  }

  return (
    <div className="space-y-4">
      <section className="flex flex-col gap-3 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#8a908c]">
            Portfolio · Multi-Property Workspace
          </span>
          <h1 className="mt-0.5 text-lg font-semibold tracking-[-0.02em] text-[#181e1b]">
            Properties &amp; Resorts
          </h1>
          <p className="mt-0.5 text-xs text-[#7c837e]">
            Add new resorts, boutique villas, or homestays and switch the CRM workspace between properties in one click.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={openAddModal}
          className="w-full shrink-0 sm:w-auto"
        >
          <Icon name="plus" className="h-3.5 w-3.5" />
          <span>Add property</span>
        </Button>
      </section>

      <section className="sm:hidden rounded-lg border border-[#143527] bg-gradient-to-br from-[#193d2e] via-[#1b4332] to-[#112a1f] p-4 text-white">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-mono uppercase tracking-[0.1em] text-[#a7c7b7]">
            Portfolio Summary
          </span>
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[#d8ece2]">
            {portfolioStats.totalProperties} Properties
          </span>
        </div>
        <p className="mt-2 truncate text-lg font-semibold leading-tight">
          Active: {activeProperty.name}
        </p>
        <p className="mt-0.5 text-[11px] text-[#b4d0c2]">
          {activeProperty.location} · {activeProperty.totalRooms} rooms
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-2">
            <span className="block font-mono text-[9px] uppercase text-[#9ec0af]">
              Properties
            </span>
            <span className="mt-0.5 block text-sm font-semibold tabular-nums">
              {portfolioStats.totalProperties}
            </span>
          </div>
          <div className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-2">
            <span className="block font-mono text-[9px] uppercase text-[#9ec0af]">
              Rooms
            </span>
            <span className="mt-0.5 block text-sm font-semibold tabular-nums">
              {portfolioStats.totalRooms}
            </span>
          </div>
          <div className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-2">
            <span className="block font-mono text-[9px] uppercase text-[#9ec0af]">
              Bookings
            </span>
            <span className="mt-0.5 block text-sm font-semibold tabular-nums">
              {portfolioStats.totalBookings}
            </span>
          </div>
        </div>
      </section>

      <section className="hidden grid-cols-1 gap-4 sm:grid sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total Properties",
            value: String(portfolioStats.totalProperties),
            note: `${portfolioStats.activeCount} active operations`,
            icon: "resort",
            tone: "bg-[#eaf1ec] text-[#1b4332]",
          },
          {
            label: "Portfolio Capacity",
            value: `${portfolioStats.totalRooms} rooms`,
            note: `${portfolioStats.totalTables} restaurant tables`,
            icon: "rooms",
            tone: "bg-[#eaf1ec] text-[#1b4332]",
          },
          {
            label: "Active Workspace",
            value: activeProperty.shortName || activeProperty.name,
            note: `${activeProperty.location} · ${activeProperty.totalRooms} rooms`,
            icon: "check",
            tone: "bg-[#eaf1ec] text-[#1b4332]",
          },
          {
            label: "Tracked Bookings",
            value: formatInr(portfolioStats.portfolioRevenue),
            note: `${portfolioStats.totalBookings} reservations across portfolio`,
            icon: "billing",
            tone: "bg-[#f4ece4] text-[#9d6b43]",
          },
        ].map((card) => (
          <article
            key={card.label}
            className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
          >
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex h-7 w-7 items-center justify-center rounded-md ${card.tone}`}
              >
                <Icon name={card.icon} className="h-3.5 w-3.5" />
              </span>
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a908c]">
                {card.label}
              </span>
            </div>
            <p className="mt-3 truncate text-xl font-semibold tabular-nums tracking-[-0.02em] text-[#181e1b]">
              {card.value}
            </p>
            <p className="mt-1 truncate text-[11px] text-[#7c837e]">
              {card.note}
            </p>
          </article>
        ))}
      </section>

      <div className="flex flex-col justify-between gap-2.5 rounded-lg border border-[#eceae3] bg-white p-3.5 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {FILTER_TABS.map((tab) => {
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-md px-3 py-1.5 text-xs transition-colors ${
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
            placeholder="Search name, city, or manager..."
            aria-label="Search properties"
            className="h-9 w-full rounded-lg border border-[#eceae3] bg-[#faf9f6] pl-8.5 pr-3 text-xs text-[#181e1b] placeholder:text-[#8a908c] outline-none focus:border-[#1b4332] focus:bg-white"
          />
        </div>
      </div>

      {filteredProperties.length === 0 ? (
        <div className="rounded-lg border border-[#eceae3] bg-white p-8 text-center">
          <p className="text-sm font-medium text-[#181e1b]">
            No matching properties found
          </p>
          <p className="mt-1 text-xs text-[#7c837e]">
            Clear filters or add a new property to your portfolio.
          </p>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {filteredProperties.map((prop) => {
            const isCurrent = prop.id === activePropertyId;
            const counts = countsByProperty[prop.id] || {
              bookings: 0,
              revenue: 0,
              employees: 0,
              banks: 0,
            };

            return (
              <article
                key={prop.id}
                className={`flex flex-col justify-between rounded-lg border bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5 ${
                  isCurrent
                    ? "border-[#1b4332] ring-1 ring-[#1b4332]/15"
                    : "border-[#eceae3]"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          isCurrent
                            ? "bg-[#1b4332] text-white"
                            : "bg-[#eaf1ec] text-[#1b4332]"
                        }`}
                      >
                        <Icon name="resort" className="h-4 w-4" />
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-semibold tracking-tight text-[#181e1b]">
                            {prop.name}
                          </h2>
                          {isCurrent ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#1b4332] px-2 py-0.5 text-[10px] font-medium text-white">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#7ee0a8]" />
                              Active Workspace
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-xs text-[#6c736f]">
                          {prop.location} · {prop.propertyType}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        STATUS_BADGE[prop.status] || STATUS_BADGE.Active
                      }`}
                    >
                      {prop.status}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-4 gap-2 rounded-lg border border-[#f0eee8] bg-[#faf9f6] p-2.5">
                    <div>
                      <span className="block font-mono text-[9.5px] uppercase text-[#8a908c]">
                        Rooms
                      </span>
                      <span className="mt-0.5 block text-sm font-semibold tabular-nums text-[#181e1b]">
                        {prop.totalRooms}
                      </span>
                    </div>
                    <div>
                      <span className="block font-mono text-[9.5px] uppercase text-[#8a908c]">
                        Bookings
                      </span>
                      <span className="mt-0.5 block text-sm font-semibold tabular-nums text-[#181e1b]">
                        {counts.bookings}
                      </span>
                    </div>
                    <div>
                      <span className="block font-mono text-[9.5px] uppercase text-[#8a908c]">
                        Staff
                      </span>
                      <span className="mt-0.5 block text-sm font-semibold tabular-nums text-[#181e1b]">
                        {counts.employees}
                      </span>
                    </div>
                    <div>
                      <span className="block font-mono text-[9.5px] uppercase text-[#8a908c]">
                        Banks
                      </span>
                      <span className="mt-0.5 block text-sm font-semibold tabular-nums text-[#181e1b]">
                        {counts.banks}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {prop.roomCategories.map((cat) => (
                      <span
                        key={cat.id}
                        className="rounded-md border border-[#eceae3] bg-white px-2 py-0.5 text-[11px] text-[#5a635e]"
                      >
                        {cat.name} ·{" "}
                        <span className="font-medium tabular-nums text-[#181e1b]">
                          {cat.total}
                        </span>{" "}
                        ({cat.rate})
                      </span>
                    ))}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7c837e]">
                    <span>
                      Manager:{" "}
                      <span className="font-medium text-[#181e1b]">
                        {prop.managerName}
                      </span>{" "}
                      · {prop.phone}
                    </span>
                    <span className="font-mono text-[10.5px]">
                      {prop.checkInTime}/{prop.checkOutTime} · GST {prop.gstRate}%
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0eee8] pt-3">
                  <div>
                    {isCurrent ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1b4332]">
                        <Icon name="check" className="h-3.5 w-3.5" />
                        <span>Viewing this property across CRM</span>
                      </span>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => switchProperty(prop.id)}
                      >
                        <span>Switch to property</span>
                        <Icon name="arrowUpRight" className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(prop)}
                    >
                      <Icon name="edit" className="h-3 w-3" />
                      <span>Edit</span>
                    </Button>

                    {properties.length > 1 ? (
                      confirmRemoveId === prop.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              removeProperty(prop.id);
                              setConfirmRemoveId(null);
                            }}
                            className="rounded-md bg-[#b9503a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#9c3f2c]"
                          >
                            Confirm delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(null)}
                            className="rounded-md border border-[#e3e0d7] px-2 py-1 text-[11px] text-[#5a635e] hover:bg-[#faf9f6]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveId(prop.id)}
                          aria-label={`Remove ${prop.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#eceae3] text-[#8a908c] hover:border-[#ebd0ca] hover:bg-[#fcece8] hover:text-[#b9503a]"
                        >
                          <Icon name="trash" className="h-3.5 w-3.5" />
                        </button>
                      )
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      <PropertyFormModal
        isOpen={isModalOpen}
        property={editingProperty}
        onClose={() => {
          setIsModalOpen(false);
          setEditingId(null);
        }}
        onSave={handleSaveProperty}
      />
    </div>
  );
}
