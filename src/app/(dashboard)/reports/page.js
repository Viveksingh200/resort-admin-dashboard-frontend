"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import InvoiceModal, {
  InvoiceSheet,
} from "@/features/reports/components/InvoiceModal";
import { useBookings } from "@/features/bookings/hooks/useBookings";
import { parseInrAmount } from "@/features/account/hooks/useBankAccounts";
import { useProperties } from "@/features/properties/hooks/useProperties";
import { DEFAULT_PROPERTY_ID } from "@/constants/properties-data";
import {
  INITIAL_INVOICES,
  REPORT_PERIODS,
  ROOM_CATEGORY_REPORT,
} from "@/constants/reports-data";

const SECTION_TABS = [
  { key: "bookings", label: "Booking Reports" },
  { key: "restaurant", label: "Restaurant Reports" },
  { key: "invoices", label: "Bills & Invoices" },
];

const INVOICE_FILTERS = ["All", "Restaurant", "Booking", "Paid", "Pending"];

function formatInr(amount) {
  return `₹${(Number(amount) || 0).toLocaleString("en-IN")}`;
}

export default function ReportsPage() {
  const toast = useToast();
  const { activeProperty, activePropertyId } = useProperties();
  const { bookings } = useBookings();
  const [periodKey, setPeriodKey] = useState("month");
  const [activeSection, setActiveSection] = useState("bookings");
  const [invoiceFilter, setInvoiceFilter] = useState("All");
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [invoices, setInvoices] = useState(INITIAL_INVOICES);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(null);
  const [customBookingInvoice, setCustomBookingInvoice] = useState(null);

  const isDefaultProperty = activePropertyId === DEFAULT_PROPERTY_ID;
  const gstRate = activeProperty.gstRate ?? 12;

  const liveBookingBreakdown = useMemo(() => {
    let otaTotal = 0;
    let walkInCash = 0;
    let walkInOnline = 0;

    for (const b of bookings) {
      const amt = parseInrAmount(b.totalAmount);
      if (b.bookingType === "OTA") {
        otaTotal += amt;
      } else if (b.paymentMethod === "Cash") {
        walkInCash += amt;
      } else {
        walkInOnline += amt;
      }
    }

    return {
      otaTotal,
      walkInCash,
      walkInOnline,
      total: otaTotal + walkInCash + walkInOnline,
    };
  }, [bookings]);

  const periodData = useMemo(() => {
    const base = REPORT_PERIODS[periodKey];
    if (isDefaultProperty) return base;

    const avgRate =
      bookings.length > 0
        ? Math.round(liveBookingBreakdown.total / bookings.length)
        : activeProperty.roomCategories[0]?.nightlyRate || 0;
    const occPct =
      activeProperty.totalRooms > 0
        ? Math.round(
            (activeProperty.occupiedRooms / activeProperty.totalRooms) * 100
          )
        : 0;

    return {
      ...base,
      bookingRevenue: liveBookingBreakdown.total,
      restaurantRevenue: 0,
      bookingsCount: bookings.length,
      occupancyRate: `${occPct}%`,
      adr: formatInr(avgRate),
      restaurantOrdersCount: 0,
      avgOrderValue: "₹0",
      topDishes: [],
      diningZones: [],
      restaurantPayments: base.restaurantPayments.map((pay) => ({
        ...pay,
        amount: 0,
      })),
    };
  }, [
    periodKey,
    isDefaultProperty,
    bookings.length,
    liveBookingBreakdown.total,
    activeProperty,
  ]);

  const totalPeriodRevenue =
    periodData.bookingRevenue + periodData.restaurantRevenue;

  const roomCategoryRows = useMemo(() => {
    if (isDefaultProperty) return ROOM_CATEGORY_REPORT;
    return activeProperty.roomCategories.map((cat) => {
      const occPct =
        cat.total > 0 ? Math.round((cat.occupied / cat.total) * 100) : 0;
      return {
        category: cat.pluralName || cat.name,
        nightsSold: cat.occupied,
        occupancy: `${occPct}%`,
        adr: cat.rate,
        revenue: formatInr(cat.occupied * cat.nightlyRate),
      };
    });
  }, [isDefaultProperty, activeProperty.roomCategories]);

  const propertyInvoices = useMemo(() => {
    if (isDefaultProperty) return invoices;

    return bookings.map((booking) => {
      const total = parseInrAmount(booking.totalAmount);
      const divisor = 1 + gstRate / 100;
      const subtotal = Math.round(total / divisor);
      const taxAmount = total - subtotal;
      const halfGst = gstRate / 2;

      return {
        id: `INV-BKG-${booking.id.replace("RES-", "")}`,
        type: "Booking",
        date: booking.checkInDate,
        time: "Front Desk",
        customerName: booking.guestName,
        reference: `${booking.id} · Room ${booking.roomNumber} (${booking.source})`,
        zone:
          booking.bookingType === "OTA"
            ? "OTA Auto-Synced"
            : "Walk-in Desk Entry",
        paymentMethod: booking.paymentMethod || "Online",
        paymentRef: booking.paymentReference || booking.otaReference || booking.id,
        status: booking.paymentStatus === "Paid" ? "Paid" : "Pending",
        subtotal,
        taxLabel: `GST ${gstRate}% (CGST ${halfGst}% + SGST ${halfGst}%)`,
        taxAmount,
        totalAmount: total,
        items: [
          {
            name: `${booking.roomName} (${booking.dateRange})`,
            qty: 1,
            rate: subtotal,
            amount: subtotal,
          },
        ],
      };
    });
  }, [isDefaultProperty, invoices, bookings, gstRate]);

  const filteredInvoices = useMemo(() => {
    const query = invoiceSearch.trim().toLowerCase();
    return propertyInvoices.filter((inv) => {
      const matchesFilter =
        invoiceFilter === "All" ||
        inv.type === invoiceFilter ||
        inv.status === invoiceFilter;

      const matchesSearch =
        !query ||
        inv.id.toLowerCase().includes(query) ||
        inv.customerName.toLowerCase().includes(query) ||
        inv.reference.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [propertyInvoices, invoiceFilter, invoiceSearch]);

  const activeInvoice = useMemo(() => {
    if (customBookingInvoice) return customBookingInvoice;
    return propertyInvoices.find((inv) => inv.id === selectedInvoiceId) || null;
  }, [customBookingInvoice, propertyInvoices, selectedInvoiceId]);

  function openBookingInvoice(booking) {
    const matching = propertyInvoices.find((inv) =>
      inv.reference.includes(booking.id)
    );
    if (matching) {
      setCustomBookingInvoice(null);
      setSelectedInvoiceId(matching.id);
      return;
    }

    const total = parseInrAmount(booking.totalAmount);
    const divisor = 1 + gstRate / 100;
    const subtotal = Math.round(total / divisor);
    const taxAmount = total - subtotal;
    const halfGst = gstRate / 2;
    setSelectedInvoiceId(null);
    setCustomBookingInvoice({
      id: `INV-BKG-${booking.id.replace("RES-", "")}`,
      type: "Booking",
      date: booking.checkInDate,
      time: "Front Desk",
      customerName: booking.guestName,
      reference: `${booking.id} · Room ${booking.roomNumber} (${booking.source})`,
      zone:
        booking.bookingType === "OTA"
          ? "OTA Auto-Synced"
          : "Walk-in Desk Entry",
      paymentMethod: booking.paymentMethod || "Online",
      paymentRef: booking.paymentReference || booking.otaReference || booking.id,
      status: booking.paymentStatus === "Paid" ? "Paid" : "Pending",
      subtotal,
      taxLabel: `GST ${gstRate}% (CGST ${halfGst}% + SGST ${halfGst}%)`,
      taxAmount,
      totalAmount: total,
      items: [
        {
          name: `${booking.roomName} (${booking.dateRange})`,
          qty: 1,
          rate: subtotal,
          amount: subtotal,
        },
      ],
    });
  }

  function handleTogglePaid(invoiceId) {
    let nextStatus = "Paid";
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id !== invoiceId) return inv;
        nextStatus = inv.status === "Paid" ? "Pending" : "Paid";
        return { ...inv, status: nextStatus };
      })
    );
    if (customBookingInvoice && customBookingInvoice.id === invoiceId) {
      setCustomBookingInvoice((prev) =>
        prev
          ? { ...prev, status: prev.status === "Paid" ? "Pending" : "Paid" }
          : null
      );
    }
    toast.success("Invoice status updated", `${invoiceId} marked ${nextStatus}`);
  }

  function handleExportCsv() {
    let rows = [];
    let filename = "resortia-report.csv";

    if (activeSection === "bookings") {
      filename = `resortia-booking-report-${periodKey}.csv`;
      rows = [
        ["Booking ID", "Guest", "Room", "Dates", "Type", "Channel", "Payment", "Status", "Total"],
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
    } else if (activeSection === "restaurant") {
      filename = `resortia-restaurant-report-${periodKey}.csv`;
      rows = [
        ["Dish", "Category", "Qty Sold", "Revenue (INR)"],
        ...periodData.topDishes.map((d) => [d.name, d.category, d.qty, d.revenue]),
      ];
    } else {
      filename = "resortia-bills-invoices.csv";
      rows = [
        ["Invoice ID", "Type", "Date", "Guest / Table", "Reference", "Payment", "Subtotal", "Tax", "Total", "Status"],
        ...filteredInvoices.map((i) => [
          i.id,
          i.type,
          i.date,
          i.customerName,
          i.reference,
          i.paymentMethod,
          i.subtotal,
          i.taxAmount,
          i.totalAmount,
          i.status,
        ]),
      ];
    }

    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  const invoiceColumns = [
    {
      key: "id",
      label: "Invoice / Bill #",
      render: (row) => (
        <div>
          <p className="font-mono text-xs font-semibold text-[#181e1b]">
            {row.id}
          </p>
          <p className="text-[11px] text-[#8a908c]">
            {row.date} · {row.time}
          </p>
        </div>
      ),
    },
    {
      key: "type",
      label: "Type",
      render: (row) => (
        <span
          className={`inline-flex rounded-md px-2 py-0.5 font-mono text-[10px] font-medium ${
            row.type === "Restaurant"
              ? "bg-[#f4ece4] text-[#9d6b43]"
              : "bg-[#eaf1ec] text-[#1b4332]"
          }`}
        >
          {row.type}
        </span>
      ),
    },
    {
      key: "customerName",
      label: "Guest / Table",
      render: (row) => (
        <div>
          <p className="font-medium text-[#181e1b]">{row.customerName}</p>
          <p className="text-[11px] text-[#7c837e]">{row.reference}</p>
        </div>
      ),
    },
    {
      key: "paymentMethod",
      label: "Payment",
      render: (row) => (
        <div>
          <p className="text-xs font-medium text-[#181e1b]">
            {row.paymentMethod}
          </p>
          <p className="font-mono text-[10.5px] text-[#8a908c]">
            {row.paymentRef}
          </p>
        </div>
      ),
    },
    {
      key: "totalAmount",
      label: "Amount",
      headerClassName: "text-right",
      cellClassName: "text-right font-semibold tabular-nums",
      render: (row) => formatInr(row.totalAmount),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
            row.status === "Paid"
              ? "bg-[#eaf1ec] text-[#1b4332]"
              : "bg-[#fcece8] text-[#b9503a]"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              row.status === "Paid" ? "bg-[#1b4332]" : "bg-[#b9503a]"
            }`}
          />
          {row.status}
        </span>
      ),
    },
    {
      key: "actions",
      label: "",
      cellClassName: "text-right",
      render: (row) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            setCustomBookingInvoice(null);
            setSelectedInvoiceId(row.id);
          }}
          className="inline-flex items-center gap-1 rounded-md border border-[#eceae3] bg-[#faf9f6] px-2.5 py-1 text-[11px] font-medium text-[#181e1b] hover:bg-[#f2f0ea]"
        >
          <Icon name="receipt" className="h-3 w-3" />
          <span>View bill</span>
        </button>
      ),
    },
  ];

  const bookingReportColumns = [
    {
      key: "guestName",
      label: "Guest",
      render: (row) => (
        <div>
          <p className="font-medium text-[#181e1b]">{row.guestName}</p>
          <p className="font-mono text-[10.5px] text-[#8a908c]">
            {row.id} · Room {row.roomNumber}
          </p>
        </div>
      ),
    },
    {
      key: "source",
      label: "Channel",
      render: (row) => (
        <span className="text-xs text-[#5a635e]">
          {row.source} ({row.bookingType})
        </span>
      ),
    },
    {
      key: "paymentMethod",
      label: "Payment",
      render: (row) => (
        <span className="text-xs font-medium text-[#181e1b]">
          {row.paymentMethod} · {row.paymentStatus}
        </span>
      ),
    },
    {
      key: "totalAmount",
      label: "Total",
      headerClassName: "text-right",
      cellClassName: "text-right font-semibold tabular-nums",
    },
    {
      key: "invoice",
      label: "",
      cellClassName: "text-right",
      render: (row) => (
        <button
          type="button"
          onClick={() => openBookingInvoice(row)}
          className="inline-flex items-center gap-1 rounded-md border border-[#eceae3] bg-[#faf9f6] px-2.5 py-1 text-[11px] font-medium text-[#181e1b] hover:bg-[#f2f0ea]"
        >
          <Icon name="receipt" className="h-3 w-3" />
          <span>Invoice</span>
        </button>
      ),
    },
  ];

  return (
    <>
      <div className={`space-y-5 ${activeInvoice ? "print:hidden" : ""}`}>
        <section className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#8a908c]">
              Analytics · {activeProperty.name} ({activeProperty.location})
            </span>
            <h1 className="mt-1 text-2xl font-semibold tracking-[-0.035em] text-[#181e1b] sm:text-[28px]">
              Reports &amp; Invoices
            </h1>
            <p className="mt-0.5 text-xs text-[#7c837e] sm:text-[13px]">
              Booking performance, restaurant dining reports, and printable bills &amp; GST invoices.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <select
              aria-label="Report period"
              value={periodKey}
              onChange={(event) => setPeriodKey(event.target.value)}
              className="h-9 rounded-lg border border-[#eceae3] bg-white px-3 text-xs font-medium text-[#181e1b] outline-none focus:border-[#1b4332]"
            >
              <option value="today">Today</option>
              <option value="week">Last 7 Days</option>
              <option value="month">This Month</option>
            </select>
            <Button
              variant="outline"
              size="md"
              onClick={handleExportCsv}
              className="w-full sm:w-auto"
            >
              <Icon name="download" className="h-3.5 w-3.5 text-[#5a635e]" />
              <span>Export CSV</span>
            </Button>
          </div>
        </section>

        <section className="sm:hidden rounded-lg border border-[#143527] bg-gradient-to-br from-[#193d2e] via-[#1b4332] to-[#112a1f] p-4 text-white">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-mono uppercase tracking-[0.1em] text-[#a7c7b7]">
              Reports · {periodData.label}
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[#d8ece2]">
              {propertyInvoices.length} bills ready
            </span>
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] tabular-nums">
            {formatInr(totalPeriodRevenue)}
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              {
                label: "Rooms",
                value: formatInr(periodData.bookingRevenue),
                bar: "bg-[#88e2b2]",
              },
              {
                label: "Dining",
                value: formatInr(periodData.restaurantRevenue),
                bar: "bg-[#d8ab82]",
              },
              {
                label: "Occupancy",
                value: periodData.occupancyRate,
                bar: "bg-[#88e2b2]",
              },
            ].map((tile) => (
              <div
                key={tile.label}
                className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-2"
              >
                <span className="block font-mono text-[9px] uppercase text-[#9ec0af]">
                  {tile.label}
                </span>
                <span className="mt-1 block text-xs font-semibold tabular-nums">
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
              label: "Combined Revenue",
              value: formatInr(totalPeriodRevenue),
              note: `${periodData.label} rooms + dining`,
            },
            {
              label: "Booking Revenue",
              value: formatInr(periodData.bookingRevenue),
              note: `ADR ${periodData.adr} · ${periodData.occupancyRate} occ`,
            },
            {
              label: "Restaurant Sales",
              value: formatInr(periodData.restaurantRevenue),
              note: `${periodData.restaurantOrdersCount} bills · Avg ${periodData.avgOrderValue}`,
            },
            {
              label: "Bills & Invoices",
              value: propertyInvoices.length,
              note: `${
                propertyInvoices.filter((i) => i.type === "Restaurant").length
              } restaurant · ${
                propertyInvoices.filter((i) => i.type === "Booking").length
              } room folios`,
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

        <div className="border-b border-[#e8e6e0]">
          <div className="-mb-px flex items-center gap-6 overflow-x-auto">
            {SECTION_TABS.map((tab) => {
              const active = activeSection === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveSection(tab.key)}
                  className={`whitespace-nowrap border-b-2 pb-3 text-xs sm:text-[13px] transition-colors ${
                    active
                      ? "border-[#1b4332] font-semibold text-[#1b4332]"
                      : "border-transparent font-medium text-[#7c837e] hover:text-[#181e1b]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {activeSection === "bookings" ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <section className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5 lg:col-span-5">
                <h2 className="text-sm font-semibold text-[#181e1b]">
                  Live Booking Channel Mix
                </h2>
                <p className="mt-0.5 text-[11.5px] text-[#8a908c]">
                  Current reservations grouped by OTA, Walk-in Online &amp; Walk-in Cash
                </p>

                <div className="mt-4 space-y-2.5">
                  {[
                    {
                      label: "OTA Channels (Online)",
                      value: liveBookingBreakdown.otaTotal,
                      color: "bg-[#1b4332]",
                    },
                    {
                      label: "Walk-in Online (UPI / Card)",
                      value: liveBookingBreakdown.walkInOnline,
                      color: "bg-[#5a8f76]",
                    },
                    {
                      label: "Walk-in Cash (Front Desk)",
                      value: liveBookingBreakdown.walkInCash,
                      color: "bg-[#c2956e]",
                    },
                  ].map((row) => {
                    const pct =
                      liveBookingBreakdown.total > 0
                        ? Math.round((row.value / liveBookingBreakdown.total) * 100)
                        : 0;
                    return (
                      <div key={row.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#424b47]">{row.label}</span>
                          <span className="font-semibold tabular-nums text-[#181e1b]">
                            {formatInr(row.value)} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#f0eee8]">
                          <div
                            style={{ width: `${pct}%` }}
                            className={`h-full rounded-full ${row.color}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5 lg:col-span-7">
                <h2 className="text-sm font-semibold text-[#181e1b]">
                  Room Category Performance
                </h2>
                <p className="mt-0.5 text-[11.5px] text-[#8a908c]">
                  Nights sold, average tariff, and category revenue
                </p>

                <div className="mt-3 divide-y divide-[#f2f0ea]">
                  {roomCategoryRows.map((room) => (
                    <div
                      key={room.category}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-medium text-[#181e1b]">
                          {room.category}
                        </p>
                        <p className="text-[11px] text-[#8a908c]">
                          {room.nightsSold} nights · {room.occupancy} occupancy · ADR{" "}
                          {room.adr}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums text-[#181e1b]">
                        {room.revenue}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <section className="space-y-3 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5">
              <div>
                <h2 className="text-sm font-semibold text-[#181e1b]">
                  Booking Register &amp; Folio Invoices
                </h2>
                <p className="mt-0.5 text-[11.5px] text-[#8a908c]">
                  Tap Invoice on any booking to view or print its GST folio
                </p>
              </div>
              <DataTable
                columns={bookingReportColumns}
                data={bookings}
                embedded
                renderMobileCard={(row) => (
                  <div className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-[#181e1b]">
                        {row.guestName}
                      </p>
                      <p className="text-[11px] text-[#7c837e]">
                        Room {row.roomNumber} · {row.source} · {row.paymentMethod}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-xs font-semibold tabular-nums text-[#181e1b]">
                        {row.totalAmount}
                      </span>
                      <button
                        type="button"
                        onClick={() => openBookingInvoice(row)}
                        className="rounded-md border border-[#eceae3] bg-[#faf9f6] px-2 py-1 text-[11px] font-medium text-[#1b4332]"
                      >
                        Invoice
                      </button>
                    </div>
                  </div>
                )}
              />
            </section>
          </div>
        ) : null}

        {activeSection === "restaurant" ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <section className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5 lg:col-span-6">
                <h2 className="text-sm font-semibold text-[#181e1b]">
                  Top Selling Dishes · {periodData.label}
                </h2>
                <p className="mt-0.5 text-[11.5px] text-[#8a908c]">
                  Quantity ordered and revenue contribution
                </p>

                <div className="mt-4 divide-y divide-[#f2f0ea]">
                  {periodData.topDishes.length === 0 ? (
                    <p className="py-4 text-xs text-[#8a908c]">
                      No restaurant orders recorded yet for {activeProperty.name}.
                    </p>
                  ) : (
                    periodData.topDishes.map((dish) => (
                      <div
                        key={dish.name}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-medium text-[#181e1b]">
                            {dish.name}
                          </p>
                          <p className="text-[11px] text-[#8a908c]">
                            {dish.category} · {dish.qty} orders
                          </p>
                        </div>
                        <span className="font-semibold tabular-nums text-[#181e1b]">
                          {formatInr(dish.revenue)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section className="space-y-4 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5 lg:col-span-6">
                <div>
                  <h2 className="text-sm font-semibold text-[#181e1b]">
                    Dining Zones &amp; Settlement Mix
                  </h2>
                  <p className="mt-0.5 text-[11.5px] text-[#8a908c]">
                    Where restaurant bills were generated and how guests paid
                  </p>
                </div>

                <div className="space-y-2.5">
                  {periodData.diningZones.length === 0 ? (
                    <p className="py-4 text-xs text-[#8a908c]">
                      Dining zone analytics will appear once QR table bills start coming in.
                    </p>
                  ) : (
                    periodData.diningZones.map((zone) => (
                    <div key={zone.zone} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#181e1b]">
                          {zone.zone}{" "}
                          <span className="font-normal text-[#8a908c]">
                            ({zone.orders} orders)
                          </span>
                        </span>
                        <span className="font-semibold tabular-nums text-[#181e1b]">
                          {formatInr(zone.revenue)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f0eee8]">
                        <div
                          style={{ width: `${zone.share}%` }}
                          className="h-full rounded-full bg-[#b68964]"
                        />
                      </div>
                    </div>
                    ))
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 border-t border-[#f0eee8] pt-3 sm:grid-cols-3">
                  {periodData.restaurantPayments.map((pay) => (
                    <div
                      key={pay.method}
                      className="rounded-lg border border-[#eceae3] bg-[#faf9f6] p-2.5"
                    >
                      <p className="text-[10.5px] text-[#7c837e]">
                        {pay.method}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold tabular-nums text-[#181e1b]">
                        {formatInr(pay.amount)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <section className="space-y-3 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-[#181e1b]">
                    Recent Restaurant Bills
                  </h2>
                  <p className="mt-0.5 text-[11.5px] text-[#8a908c]">
                    Click any restaurant bill to preview, download, or print GST receipt
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection("invoices")}
                  className="text-xs font-medium text-[#1b4332] hover:underline"
                >
                  All bills →
                </button>
              </div>
              <DataTable
                columns={invoiceColumns}
                data={propertyInvoices.filter((i) => i.type === "Restaurant")}
                embedded
                onRowClick={(row) => {
                  setCustomBookingInvoice(null);
                  setSelectedInvoiceId(row.id);
                }}
                renderMobileCard={(row) => (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomBookingInvoice(null);
                      setSelectedInvoiceId(row.id);
                    }}
                    className="flex w-full items-center justify-between gap-3 py-3 text-left"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-[#181e1b]">
                        {row.id} · {row.customerName}
                      </p>
                      <p className="truncate text-[11px] text-[#7c837e]">
                        {row.reference} · {row.paymentMethod}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold tabular-nums text-[#181e1b]">
                        {formatInr(row.totalAmount)}
                      </p>
                      <span className="text-[10.5px] font-medium text-[#1b4332]">
                        View bill
                      </span>
                    </div>
                  </button>
                )}
              />
            </section>
          </div>
        ) : null}

        {activeSection === "invoices" ? (
          <section className="space-y-4 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5">
            <div className="flex flex-col gap-3 border-b border-[#f0eee8] pb-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {INVOICE_FILTERS.map((filter) => {
                  const active = invoiceFilter === filter;
                  return (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setInvoiceFilter(filter)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        active
                          ? "bg-[#1b4332] text-white"
                          : "border border-[#eceae3] bg-[#faf9f6] text-[#5a635e] hover:text-[#181e1b]"
                      }`}
                    >
                      {filter}
                    </button>
                  );
                })}
              </div>

              <div className="relative sm:w-56">
                <Icon
                  name="search"
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a908c]"
                />
                <input
                  type="search"
                  value={invoiceSearch}
                  onChange={(event) => setInvoiceSearch(event.target.value)}
                  placeholder="Search invoice #, guest, table..."
                  aria-label="Search invoices"
                  className="h-8 w-full rounded-lg border border-[#eceae3] bg-white pl-8 pr-2.5 text-xs text-[#181e1b] placeholder:text-[#8a908c] outline-none focus:border-[#1b4332]"
                />
              </div>
            </div>

            <DataTable
              columns={invoiceColumns}
              data={filteredInvoices}
              embedded
              emptyMessage="No bills or invoices match your search."
              onRowClick={(row) => {
                setCustomBookingInvoice(null);
                setSelectedInvoiceId(row.id);
              }}
              renderMobileCard={(row) => (
                <button
                  type="button"
                  onClick={() => {
                    setCustomBookingInvoice(null);
                    setSelectedInvoiceId(row.id);
                  }}
                  className="flex w-full items-center justify-between gap-3 py-3 text-left"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#181e1b]">
                        {row.id}
                      </span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[9.5px] font-medium ${
                          row.type === "Restaurant"
                            ? "bg-[#f4ece4] text-[#9d6b43]"
                            : "bg-[#eaf1ec] text-[#1b4332]"
                        }`}
                      >
                        {row.type}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#424b47]">
                      {row.customerName}
                    </p>
                    <p className="truncate text-[11px] text-[#8a908c]">
                      {row.reference} · {row.paymentMethod}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-xs font-semibold tabular-nums text-[#181e1b]">
                      {formatInr(row.totalAmount)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        row.status === "Paid"
                          ? "bg-[#eaf1ec] text-[#1b4332]"
                          : "bg-[#fcece8] text-[#b9503a]"
                      }`}
                    >
                      {row.status}
                    </span>
                  </div>
                </button>
              )}
            />
          </section>
        ) : null}

        <div className="print:hidden">
          <Modal
            isOpen={Boolean(activeInvoice)}
            title={activeInvoice ? `${activeInvoice.type} Bill · ${activeInvoice.id}` : ""}
            subtitle={activeInvoice ? activeInvoice.reference : ""}
            onClose={() => {
              setSelectedInvoiceId(null);
              setCustomBookingInvoice(null);
            }}
          >
            <InvoiceModal
              invoice={activeInvoice}
              property={activeProperty}
              onTogglePaid={handleTogglePaid}
              onClose={() => {
                setSelectedInvoiceId(null);
                setCustomBookingInvoice(null);
              }}
            />
          </Modal>
        </div>
      </div>

      {activeInvoice ? (
        <div className="hidden print:block print:p-6">
          <InvoiceSheet invoice={activeInvoice} property={activeProperty} />
        </div>
      ) : null}
    </>
  );
}
