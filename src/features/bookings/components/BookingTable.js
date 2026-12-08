import DataTable from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icons";
import { getBookingStatusTokens } from "../utils/booking-status";

export default function BookingTable({
  bookings = [],
  onSelectBooking,
  embedded = false,
}) {
  const columns = [
    {
      key: "guestName",
      label: "Guest",
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#eef2ef] text-[10.5px] font-medium text-[#465c50]">
            {row.initials ||
              row.guestName
                .split(" ")
                .slice(0, 2)
                .map((part) => part[0])
                .join("")}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate font-medium text-[#181e1b]">
                {row.guestName}
              </p>
              {row.needsGuestInfo ? (
                <span className="rounded-full bg-[#fcece8] px-1.5 py-0.5 text-[9.5px] font-medium text-[#b9503a]">
                  Add guest
                </span>
              ) : row.reviewStatus === "Needs Review" ? (
                <span className="rounded-full bg-[#f4ece4] px-1.5 py-0.5 text-[9.5px] font-medium text-[#9d6b43]">
                  Review
                </span>
              ) : null}
            </div>
            <p className="text-[10.5px] text-[#8a908c]">
              {row.paymentMethod || "Online"} · {row.totalAmount}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "roomNumber",
      label: "Room",
      render: (row) => (
        <div>
          <p className="font-medium tabular-nums text-[#181e1b]">
            {row.roomNumber || row.roomName}
          </p>
          <p className="text-[11px] text-[#8a908c]">
            {row.roomTier || row.roomCategory}
          </p>
        </div>
      ),
    },
    {
      key: "dateRange",
      label: "Dates",
      render: (row) => (
        <span className="whitespace-nowrap tabular-nums text-xs text-[#5a635e]">
          {row.dateRange || `${row.checkInDate} – ${row.checkOutDate}`}
        </span>
      ),
    },
    {
      key: "source",
      label: "Channel",
      render: (row) => (
        <div>
          <span className="text-xs font-medium text-[#181e1b]">
            {row.source || "Walk-in"}
          </span>
          <span
            className={`mt-0.5 block font-mono text-[10px] ${
              row.bookingType === "OTA"
                ? "text-[#1b4332]"
                : "text-[#8a908c]"
            }`}
          >
            {row.bookingType === "OTA" ? "Auto-synced" : "Manual"}
          </span>
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => {
        const tokens = getBookingStatusTokens(row.status);
        return (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${tokens.pill}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${tokens.dot}`} />
            {row.status}
          </span>
        );
      },
    },
    {
      key: "actions",
      label: "",
      headerClassName: "w-8",
      cellClassName: "text-right",
      render: () => (
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#8a908c] hover:bg-[#f2f0ea] hover:text-[#181e1b]">
          <Icon name="moreHorizontal" className="h-4 w-4" />
        </span>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={bookings}
      embedded={embedded}
      emptyMessage="No matching resort reservations found."
      onRowClick={onSelectBooking}
      renderMobileCard={(row) => {
        const tokens = getBookingStatusTokens(row.status);
        return (
          <button
            type="button"
            onClick={() => onSelectBooking?.(row)}
            className="flex w-full items-center justify-between gap-3 py-3.5 text-left transition-colors active:bg-[#faf9f6]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eaf1ec] text-xs font-semibold text-[#1b4332]">
                {row.initials || "G"}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white ${tokens.dot}`}
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-[13px] font-medium text-[#181e1b]">
                    {row.guestName}
                  </p>
                  {row.needsGuestInfo || row.reviewStatus === "Needs Review" ? (
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#b9503a]" />
                  ) : null}
                </div>
                <p className="mt-0.5 truncate text-[11.5px] text-[#7c837e]">
                  Room {row.roomNumber} · {row.source}{" "}
                  <span className="font-mono text-[10px]">
                    ({row.bookingType === "OTA" ? "Auto" : "Manual"})
                  </span>
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] tabular-nums text-[#8a908c]">
                  <span>{row.dateRange}</span>
                  <span>·</span>
                  <span className="font-medium text-[#5a635e]">
                    {row.paymentMethod || "Online"}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className="text-xs font-semibold tabular-nums text-[#181e1b]">
                {row.totalAmount}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${tokens.pill}`}
              >
                <span className={`h-1 w-1 rounded-full ${tokens.dot}`} />
                {row.status}
              </span>
            </div>
          </button>
        );
      }}
    />
  );
}
