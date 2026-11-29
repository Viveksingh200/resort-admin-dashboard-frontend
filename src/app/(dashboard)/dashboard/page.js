"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { useAuthSession } from "@/lib/auth";
import { useBookings } from "@/features/bookings/hooks/useBookings";
import { useProperties } from "@/features/properties/hooks/useProperties";
import { DEFAULT_PROPERTY_ID } from "@/constants/properties-data";
import { parseInrAmount } from "@/features/account/hooks/useBankAccounts";
import BookingFilters from "@/features/bookings/components/BookingFilters";
import BookingTable from "@/features/bookings/components/BookingTable";
import BookingDetails from "@/features/bookings/components/BookingDetails";
import {
  KPI_CARDS,
  OCCUPANCY_BREAKDOWN,
  QUICK_ACTIONS,
  RESTAURANT_ORDERS,
  REVENUE_SERIES,
} from "@/constants/dashboard-data";

const RIGHT_NOTE_CLASSES = {
  positive: "text-[#1b4332]",
  neutral: "text-[#5a635e]",
  alert: "text-[#b9503a]",
};

const ORDER_STATUS_BADGE = {
  New: "bg-[#fcece8] text-[#b9503a]",
  Preparing: "bg-[#f6efe5] text-[#9d6b43]",
  Ready: "bg-[#eaf1ec] text-[#1b4332]",
  Served: "bg-[#f2f1ec] text-[#5a635e]",
};

const DONUT_RADIUS = 56;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

function buildDonutData(property) {
  const total = Math.max(1, Number(property?.totalRooms) || 30);
  const occupied = Math.max(0, Number(property?.occupiedRooms) || 0);
  const maintenance = Math.max(
    0,
    Number(property?.maintenanceRooms ?? property?.cleaningRooms) || 0
  );
  const reserved = Math.max(0, Number(property?.reservedRooms) || 0);
  const available = Math.max(0, total - occupied - maintenance - reserved);
  const occupiedPercent = Math.round((occupied / total) * 100);

  const rawSegments = [
    { label: "Occupied", count: occupied, color: "#1b4332" },
    { label: "Available", count: available, color: "#e5e3dc" },
    { label: "Maintenance", count: maintenance, color: "#c2956e" },
    { label: "Reserved", count: reserved, color: "#dcc5b1" },
  ];

  const segments = rawSegments.reduce((acc, segment) => {
    const dashLength = (segment.count / total) * DONUT_CIRCUMFERENCE;
    const prevEnd = acc.length > 0 ? acc[acc.length - 1].endOffset : 0;
    acc.push({
      ...segment,
      dashLength,
      dashOffset: -prevEnd,
      endOffset: prevEnd + dashLength,
    });
    return acc;
  }, []);

  return { total, occupiedPercent, segments };
}

function formatInr(amount) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function RevenueLineChart({ series }) {
  const points = series.points;
  const defaultIndex = points.length > 13 ? 13 : points.length - 1;
  const [selectedIndex, setSelectedIndex] = useState(null);

  const activeIndex =
    selectedIndex !== null && points[selectedIndex]
      ? selectedIndex
      : defaultIndex;

  const maxDataVal = Math.max(
    ...points.map((p) => Math.max(p.rooms, p.restaurant))
  );
  const maxY = Math.max(60000, Math.ceil(maxDataVal / 20000) * 20000);
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) =>
    Math.round(maxY * ratio)
  );

  const left = 42;
  const right = 16;
  const top = 14;
  const bottom = 28;
  const width = 680;
  const height = 212;
  const plotW = width - left - right;
  const plotH = height - top - bottom;

  const coords = points.map((point, index) => {
    const x = left + (index / Math.max(points.length - 1, 1)) * plotW;
    const yRooms = top + (1 - point.rooms / maxY) * plotH;
    const yRest = top + (1 - point.restaurant / maxY) * plotH;
    return { ...point, x, yRooms, yRest };
  });

  const roomsPath = coords
    .map(
      (c, idx) =>
        `${idx === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.yRooms.toFixed(1)}`
    )
    .join(" ");
  const restPath = coords
    .map(
      (c, idx) =>
        `${idx === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.yRest.toFixed(1)}`
    )
    .join(" ");

  const activePoint = coords[activeIndex];
  const activeTotal = activePoint.rooms + activePoint.restaurant;
  const labelIndices = new Set(
    points.length <= 7
      ? points.map((_, i) => i)
      : [0, 3, 6, 10, 13, points.length - 1]
  );

  const tooltipLeftPct = Math.min(
    72,
    Math.max(8, (activePoint.x / width) * 100 - 11)
  );

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#5a635e]">
            <span className="h-2 w-2 rounded-[2px] bg-[#1b4332]" />
            Rooms
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#5a635e]">
            <span className="h-2 w-2 rounded-[2px] bg-[#b68964]" />
            Restaurant
          </span>
        </div>
        <span className="text-[10.5px] text-[#9aa09c]">Revenue in ₹</span>
      </div>

      <div className="relative w-full">
        <div className="mb-2 flex items-center justify-between rounded-lg border border-[#eceae3] bg-[#faf9f6] px-3 py-1.5 text-[11px] sm:hidden">
          <span className="text-[#6c736f]">{activePoint.date}</span>
          <span className="font-semibold tabular-nums text-[#181e1b]">
            {formatInr(activeTotal)}
          </span>
          <span className="tabular-nums text-[#1b4332]">
            Rooms {formatInr(activePoint.rooms)}
          </span>
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full select-none overflow-visible"
          role="img"
          aria-label="Rooms and restaurant revenue trend chart"
        >
          {yTicks.map((tick) => {
            const y = top + (1 - tick / maxY) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={left}
                  x2={width - right}
                  y1={y}
                  y2={y}
                  stroke="#f0eee8"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={left - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-[#9aa09c] text-[9.5px]"
                >
                  {tick === 0 ? "₹0" : `₹${Math.round(tick / 1000)}k`}
                </text>
              </g>
            );
          })}

          <line
            x1={activePoint.x}
            x2={activePoint.x}
            y1={top}
            y2={height - bottom}
            stroke="#c8c5bc"
            strokeDasharray="2.5 2.5"
            strokeWidth="1"
          />

          <path
            d={restPath}
            fill="none"
            stroke="#b68964"
            strokeWidth="1.25"
            strokeDasharray="3.5 3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={roomsPath}
            fill="none"
            stroke="#1b4332"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <circle
            cx={activePoint.x}
            cy={activePoint.yRest}
            r="3"
            fill="#ffffff"
            stroke="#b68964"
            strokeWidth="1.5"
          />
          <circle
            cx={activePoint.x}
            cy={activePoint.yRooms}
            r="3.5"
            fill="#ffffff"
            stroke="#1b4332"
            strokeWidth="1.75"
          />

          {coords.map((point, index) => (
            <g key={point.date}>
              {labelIndices.has(index) ? (
                <text
                  x={point.x}
                  y={height - 8}
                  textAnchor="middle"
                  className={`text-[9.5px] ${
                    index === activeIndex
                      ? "fill-[#181e1b] font-medium"
                      : "fill-[#9aa09c]"
                  }`}
                >
                  {point.date}
                </text>
              ) : null}
              <rect
                x={point.x - plotW / Math.max(points.length * 2, 2)}
                y={top}
                width={plotW / Math.max(points.length, 1)}
                height={plotH + 18}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setSelectedIndex(index)}
                onClick={() => setSelectedIndex(index)}
              />
            </g>
          ))}
        </svg>

        <div
          style={{ left: `${tooltipLeftPct}%` }}
          className="pointer-events-none absolute top-3 hidden w-40 rounded-lg border border-[#eceae3] bg-white/95 p-2.5 shadow-sm backdrop-blur-xs sm:block"
        >
          <p className="text-[10px] text-[#8a908c]">{activePoint.date}</p>
          <p className="mt-0.5 text-[13px] font-semibold tabular-nums text-[#181e1b]">
            {formatInr(activeTotal)}
          </p>
          <div className="mt-1.5 space-y-1 border-t border-[#f2f0ea] pt-1.5 text-[10.5px]">
            <div className="flex items-center justify-between">
              <span className="text-[#7c837e]">Rooms</span>
              <span className="font-medium tabular-nums text-[#181e1b]">
                {formatInr(activePoint.rooms)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#7c837e]">Restaurant</span>
              <span className="font-medium tabular-nums text-[#181e1b]">
                {formatInr(activePoint.restaurant)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function OccupancyDonut({ property }) {
  const { occupiedPercent, segments } = buildDonutData(property);

  return (
    <div className="flex flex-col items-center gap-6 py-2 sm:flex-row sm:justify-around lg:flex-col xl:flex-row">
      <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
        <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90">
          {segments.map((segment) => (
            <circle
              key={segment.label}
              cx="75"
              cy="75"
              r={DONUT_RADIUS}
              fill="none"
              stroke={segment.color}
              strokeWidth="12"
              strokeDasharray={`${segment.dashLength} ${DONUT_CIRCUMFERENCE}`}
              strokeDashoffset={segment.dashOffset}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[22px] font-semibold leading-none tabular-nums text-[#181e1b]">
            {occupiedPercent}%
          </span>
          <span className="mt-1 text-[11px] text-[#8a908c]">occupied</span>
        </div>
      </div>

      <div className="w-full max-w-[180px] space-y-2">
        {segments.map((segment) => (
          <div
            key={segment.label}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-2 text-xs text-[#5a635e]">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: segment.color }}
              />
              {segment.label}
            </span>
            <span className="text-xs font-medium tabular-nums text-[#181e1b]">
              {segment.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const session = useAuthSession();
  const firstName = session?.user?.name?.split(" ")[0] || "Aarav";
  const { activeProperty, activePropertyId } = useProperties();
  const { bookings, updateBooking } = useBookings();
  const [periodKey, setPeriodKey] = useState("month");
  const [statusFilter, setStatusFilter] = useState("All");
  const [bookingTypeFilter, setBookingTypeFilter] = useState("All Types");
  const [searchQuery, setSearchQuery] = useState("");
  const [orders, setOrders] = useState(RESTAURANT_ORDERS);
  const [selectedBookingId, setSelectedBookingId] = useState(null);

  const isDefaultProperty = activePropertyId === DEFAULT_PROPERTY_ID;
  const revenueSeries = REVENUE_SERIES[periodKey];

  const kpiCards = useMemo(() => {
    const totalRooms = activeProperty.totalRooms;
    const occupiedRooms = activeProperty.occupiedRooms;

    if (isDefaultProperty) {
      return KPI_CARDS.map((card) =>
        card.id === "rooms-occupied"
          ? {
              ...card,
              value: String(occupiedRooms),
              leftNote: `of ${totalRooms} rooms`,
            }
          : card
      );
    }

    const liveBookingTotal = bookings.reduce(
      (sum, b) => sum + parseInrAmount(b.totalAmount),
      0
    );

    return [
      {
        id: "rooms-occupied",
        label: "Rooms Occupied",
        value: String(occupiedRooms),
        leftNote: `of ${totalRooms} rooms`,
        rightNote: `${activeProperty.roomCategories.length} categories`,
        rightTone: "positive",
        trendIcon: "trendUp",
        icon: "rooms",
        iconBg: "bg-[#eaf1ec] text-[#1b4332]",
      },
      {
        id: "todays-revenue",
        label: "Tracked Revenue",
        value: formatInr(liveBookingTotal),
        leftNote: `${bookings.length} reservations`,
        rightNote: activeProperty.status,
        rightTone: "positive",
        trendIcon: "trendUp",
        icon: "billing",
        iconBg: "bg-[#eaf1ec] text-[#1b4332]",
      },
      {
        id: "arrivals-today",
        label: "Reservations",
        value: String(bookings.length),
        leftNote: "Active folios",
        rightNote: `${activeProperty.restaurantTables} tables`,
        rightTone: "neutral",
        trendIcon: "trendDown",
        icon: "bookings",
        iconBg: "bg-[#eaf1ec] text-[#1b4332]",
      },
      {
        id: "pending-tasks",
        label: "Maintenance",
        value: String(activeProperty.maintenanceRooms),
        leftNote: "Rooms under repair",
        rightNote: "Blocked from booking",
        rightTone: "neutral",
        trendIcon: "clock",
        icon: "tasks",
        iconBg: "bg-[#f4ece4] text-[#9d6b43]",
      },
    ];
  }, [isDefaultProperty, bookings, activeProperty]);

  const occupancyPct =
    activeProperty.totalRooms > 0
      ? Math.round(
          (activeProperty.occupiedRooms / activeProperty.totalRooms) * 100
        )
      : 0;

  const filteredBookings = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return bookings.filter((item) => {
      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;
      const matchesType =
        bookingTypeFilter === "All Types" ||
        item.bookingType === bookingTypeFilter;
      const matchesQuery =
        !query ||
        item.guestName.toLowerCase().includes(query) ||
        item.roomNumber.toLowerCase().includes(query) ||
        item.source.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query);
      return matchesStatus && matchesType && matchesQuery;
    });
  }, [bookings, statusFilter, bookingTypeFilter, searchQuery]);

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.id === selectedBookingId) || null,
    [bookings, selectedBookingId]
  );

  function advanceOrder(orderId) {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        if (order.status === "New") {
          return { ...order, status: "Preparing", actionLabel: "Mark ready" };
        }
        if (order.status === "Preparing") {
          return { ...order, status: "Ready", actionLabel: "Mark served" };
        }
        return { ...order, status: "Served", actionLabel: "Completed" };
      })
    );
  }

  function handleExportCsv() {
    const rows = [
      ["ID", "Guest", "Room", "Dates", "Type", "Channel", "Payment", "Status", "Total"],
      ...bookings.map((b) => [
        b.id,
        b.guestName,
        b.roomName,
        b.dateRange,
        b.bookingType,
        b.source,
        b.paymentMethod,
        b.status,
        b.totalAmount,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "resortia-reservations.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#8a908c]">
              Sunday, November 29, 2026
            </span>
            <span className="hidden h-px w-8 bg-[#e0ded6] sm:inline-block" />
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.035em] text-[#181e1b] sm:text-[28px]">
            Good evening, {firstName}<span className="text-[#8a908c]">.</span>
          </h1>
          <p className="mt-0.5 text-xs text-[#7c837e] sm:text-[13px]">
            Here&apos;s what&apos;s happening at{" "}
            <span className="font-medium text-[#181e1b]">
              {activeProperty.name}
            </span>{" "}
            ({activeProperty.location}) today.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Button
            variant="outline"
            size="md"
            onClick={handleExportCsv}
            className="w-full sm:w-auto"
          >
            <Icon name="download" className="h-3.5 w-3.5 text-[#5a635e]" />
            <span>Export report</span>
          </Button>
          <Link
            href="/bookings/new"
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#1b4332] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#143527] sm:w-auto sm:text-[13px]"
          >
            <Icon name="plus" className="h-3.5 w-3.5" />
            <span>New reservation</span>
          </Link>
        </div>
      </section>

      <section className="sm:hidden rounded-lg border border-[#143527] bg-gradient-to-br from-[#193d2e] via-[#1b4332] to-[#112a1f] p-4 text-white shadow-[0_6px_18px_rgba(20,53,39,0.18)]">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#a7c7b7]">
            {activeProperty.shortName} Pulse · Today
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[10.5px] font-medium text-[#d8ece2]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#7ee0a8]" />
            {occupancyPct}% occupied
          </span>
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          <div>
            <p className="text-[26px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
              {kpiCards[1]?.value || "₹0"}
            </p>
            <p className="mt-1 text-[11px] text-[#b4d0c2]">
              {kpiCards[1]?.label} · {activeProperty.location}
            </p>
          </div>
          <Link
            href="/rooms"
            className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/15"
          >
            <span>
              {activeProperty.occupiedRooms}/{activeProperty.totalRooms}
            </span>
            <Icon name="arrowUpRight" className="h-3 w-3" />
          </Link>
        </div>

        <div className="mt-3.5 grid grid-cols-4 gap-2">
          {[
            {
              label: "Rooms",
              value: String(activeProperty.occupiedRooms),
              bar: "bg-[#88e2b2]",
            },
            {
              label: "Arrivals",
              value: isDefaultProperty ? "6" : String(bookings.length),
              bar: "bg-[#88e2b2]",
            },
            {
              label: "Dining",
              value: String(activeProperty.restaurantTables).padStart(2, "0"),
              bar: "bg-[#d8ab82]",
            },
            {
              label: "Tasks",
              value: isDefaultProperty
                ? "8"
                : String(activeProperty.maintenanceRooms),
              bar: "bg-[#eb8f7a]",
            },
          ].map((tile) => (
            <div
              key={tile.label}
              className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-2"
            >
              <span className="block font-mono text-[9px] font-medium uppercase tracking-[0.08em] text-[#9ec0af]">
                {tile.label}
              </span>
              <span className="mt-1 block text-base font-semibold tabular-nums leading-tight text-white">
                {tile.value}
              </span>
              <span className={`mt-1.5 block h-0.5 w-full rounded-full ${tile.bar}`} />
            </div>
          ))}
        </div>
      </section>

      <section className="hidden grid-cols-1 gap-4 sm:grid sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => (
          <article
            key={card.id}
            className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-md ${card.iconBg}`}
                >
                  <Icon name={card.icon} className="h-3.5 w-3.5" />
                </span>
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a908c]">
                  {card.label}
                </span>
              </div>
              <Icon
                name="moreHorizontal"
                className="h-3.5 w-3.5 shrink-0 text-[#b2b7b4]"
              />
            </div>

            <p className="mt-3.5 text-[24px] font-semibold leading-tight tracking-[-0.03em] tabular-nums text-[#181e1b] sm:text-[26px]">
              {card.value}
            </p>

            <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
              <span className="truncate text-[#8a908c]">{card.leftNote}</span>
              <span
                className={`inline-flex shrink-0 items-center gap-1 font-medium ${
                  RIGHT_NOTE_CLASSES[card.rightTone]
                }`}
              >
                <Icon name={card.trendIcon} className="h-3 w-3" />
                <span>{card.rightNote}</span>
              </span>
            </div>
          </article>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5 lg:col-span-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#181e1b]">
                Revenue overview
              </h2>
              <p className="mt-0.5 text-[11.5px] text-[#8a908c]">
                A look at your resort&apos;s performance
              </p>
            </div>

            <select
              aria-label="Revenue timeframe"
              value={periodKey}
              onChange={(event) => setPeriodKey(event.target.value)}
              className="h-8 rounded-lg border border-[#eceae3] bg-white px-2.5 text-xs font-medium text-[#181e1b] outline-none focus:border-[#1b4332]"
            >
              <option value="month">Today</option>
              <option value="week">Last 7 Days</option>
              <option value="today">Intraday</option>
            </select>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <span className="text-[22px] font-semibold tracking-tight tabular-nums text-[#181e1b]">
              {revenueSeries.total}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-[#eaf1ec] px-1.5 py-0.5 text-[11px] font-medium text-[#1b4332]">
              <Icon name="trendUp" className="h-3 w-3" />
              {revenueSeries.delta}
            </span>
            <span className="text-[11.5px] text-[#8a908c]">
              {revenueSeries.comparison}
            </span>
          </div>

          <div className="mt-3">
            <RevenueLineChart series={revenueSeries} />
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5 lg:col-span-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#181e1b]">
                Room occupancy
              </h2>
              <p className="mt-0.5 text-[11.5px] text-[#8a908c]">
                Live status across {activeProperty.totalRooms} rooms
              </p>
            </div>
            <Link
              href="/rooms"
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#5a635e] hover:text-[#181e1b]"
            >
              <span>View rooms</span>
              <Icon name="arrowUpRight" className="h-3 w-3" />
            </Link>
          </div>

          <div className="my-3">
            <OccupancyDonut property={activeProperty} />
          </div>

          <div className="flex items-center justify-between border-t border-[#f2f0ea] pt-3 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-[#8a908c]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1b4332]" />
              Updated just now
            </span>
            <Link
              href="/rooms"
              className="inline-flex items-center gap-1 font-medium text-[#181e1b] hover:text-[#1b4332]"
            >
              <span>Manage rooms</span>
              <Icon name="arrowUpRight" className="h-3 w-3" />
            </Link>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="space-y-4 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#181e1b]">
                Today&apos;s reservations
              </h2>
              <p className="mt-0.5 text-[11.5px] text-[#8a908c]">
                OTA bookings auto-sync · Walk-ins &amp; Cash/Online managed by admin
              </p>
            </div>
            <Link
              href="/bookings"
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#5a635e] hover:text-[#181e1b]"
            >
              <span>All reservations</span>
              <Icon name="arrowUpRight" className="h-3 w-3" />
            </Link>
          </div>

          <BookingFilters
            status={statusFilter}
            bookingType={bookingTypeFilter}
            search={searchQuery}
            onStatusChange={setStatusFilter}
            onBookingTypeChange={setBookingTypeFilter}
            onSearchChange={setSearchQuery}
            onReset={() => {
              setStatusFilter("All");
              setBookingTypeFilter("All Types");
              setSearchQuery("");
            }}
          />

          <BookingTable
            bookings={filteredBookings}
            embedded
            onSelectBooking={(booking) => setSelectedBookingId(booking.id)}
          />
        </section>

        <div className="space-y-4 lg:col-span-4">
          <section className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5">
            <div className="flex items-start justify-between gap-2 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-[#181e1b]">
                  Restaurant orders
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-[#8a908c]">
                  <span>Kitchen live queue</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1b4332]" />
                </p>
              </div>
              <span className="rounded-md border border-[#eceae3] bg-[#faf9f6] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[#5a635e]">
                0{orders.filter((o) => o.status !== "Served").length} active
              </span>
            </div>

            <div className="divide-y divide-[#f2f0ea]">
              {orders.map((order) => (
                <div key={order.id} className="py-3 first:pt-1 last:pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#181e1b]">
                      {order.id}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                        ORDER_STATUS_BADGE[order.status] ||
                        "bg-[#f2f1ec] text-[#5a635e]"
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#5a635e]">
                    {order.guestLine}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#8a908c]">
                    {order.itemsLine}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="text-[#9aa09c]">{order.elapsed}</span>
                    {order.status !== "Served" ? (
                      <button
                        type="button"
                        onClick={() => advanceOrder(order.id)}
                        className="inline-flex items-center gap-0.5 font-medium text-[#181e1b] hover:text-[#1b4332]"
                      >
                        <span>{order.actionLabel}</span>
                        <Icon name="chevronRight" className="h-3 w-3" />
                      </button>
                    ) : (
                      <Link
                        href={`/order/${order.tableId}`}
                        className="text-[#8a908c] hover:text-[#181e1b]"
                      >
                        View ticket
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-2 border-t border-[#f2f0ea] pt-3 text-center">
              <Link
                href="/restaurant"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#181e1b] hover:text-[#1b4332]"
              >
                <span>Open kitchen display</span>
                <Icon name="arrowUpRight" className="h-3 w-3" />
              </Link>
            </div>
          </section>

          <section className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#181e1b]">
                  Quick actions
                </h2>
                <p className="mt-0.5 text-[11.5px] text-[#8a908c]">
                  Common tasks, one tap away
                </p>
              </div>
              <Icon
                name="moreHorizontal"
                className="h-3.5 w-3.5 shrink-0 text-[#b2b7b4]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {QUICK_ACTIONS.map((action) => (
                <Link
                  key={action.label}
                  href={action.href}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#eceae3] bg-[#faf9f6]/60 px-2.5 py-2 transition-colors hover:border-[#dcdad2] hover:bg-[#f5f3ed]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#eaf1ec] text-[#1b4332]">
                      <Icon name={action.icon} className="h-3.5 w-3.5" />
                    </span>
                    <span className="truncate text-xs font-medium text-[#181e1b]">
                      {action.label}
                    </span>
                  </span>
                  <Icon
                    name="chevronRight"
                    className="h-3.5 w-3.5 shrink-0 text-[#8a908c]"
                  />
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>

      <Modal
        isOpen={Boolean(selectedBooking)}
        title={selectedBooking ? `Reservation ${selectedBooking.id}` : ""}
        subtitle={selectedBooking ? `${selectedBooking.roomCategory} stay` : ""}
        onClose={() => setSelectedBookingId(null)}
      >
        <BookingDetails
          key={selectedBooking?.id}
          booking={selectedBooking}
          onUpdateStatus={(id, nextStatus) => {
            updateBooking(id, { status: nextStatus });
            setSelectedBookingId(null);
          }}
          onSaveWalkIn={(id, patch) => {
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
