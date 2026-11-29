"use client";

import ModuleShell from "@/components/layout/ModuleShell";
import { useProperties } from "@/features/properties/hooks/useProperties";

export default function RoomsPage() {
  const { activeProperty } = useProperties();

  const totalRooms = activeProperty.totalRooms;
  const occupiedRooms = activeProperty.occupiedRooms;
  const cleaningRooms = activeProperty.cleaningRooms;
  const reservedRooms = activeProperty.reservedRooms || 0;
  const availableRooms = Math.max(
    0,
    totalRooms - occupiedRooms - cleaningRooms - reservedRooms
  );
  const occupancyPct =
    totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  return (
    <ModuleShell
      title={`Rooms & Suites · ${activeProperty.shortName}`}
      description={`Live suite availability, nightly tariffs, and housekeeping turnover for ${activeProperty.name} (${activeProperty.location}).`}
      icon="rooms"
      actionLabel="New reservation"
      actionHref="/bookings/new"
      highlights={[
        {
          label: "Total Rooms",
          value: String(totalRooms),
          note: `Across ${activeProperty.roomCategories.length} room categories`,
        },
        {
          label: "Occupied Tonight",
          value: String(occupiedRooms),
          note: `${occupancyPct}% occupancy rate`,
        },
        {
          label: "Available / Cleaning",
          value: `${availableRooms} / ${cleaningRooms}`,
          note: `${reservedRooms} reserved arrival`,
        },
      ]}
    >
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {activeProperty.roomCategories.map((room) => (
          <article
            key={room.id}
            className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#181e1b]">
                {room.pluralName || room.name}
              </h2>
              <span className="rounded-md bg-[#eaf1ec] px-2 py-0.5 text-xs font-medium text-[#1b4332]">
                {room.rate}
              </span>
            </div>
            <p className="mt-2 text-xs tabular-nums text-[#5a635e]">
              {room.occupied} of {room.total} occupied · {room.cleaning} cleaning
            </p>
          </article>
        ))}
      </section>
    </ModuleShell>
  );
}
