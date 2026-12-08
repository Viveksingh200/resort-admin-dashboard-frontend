"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import ExpenseForm from "@/features/expenses/components/ExpenseForm";
import { useExpenses } from "@/features/expenses/hooks/useExpenses";
import { EXPENSE_CATEGORIES } from "@/constants/expenses-data";

const TABS = [
  "All",
  "Restaurant",
  "Hotel",
  "Inventory Purchase",
  "Operational Bill",
  "Pending",
];

function formatInr(amount) {
  return `₹${(Number(amount) || 0).toLocaleString("en-IN")}`;
}

export default function ExpensesPage() {
  const toast = useToast();
  const {
    expenses,
    summary,
    addExpense,
    updateExpense,
    togglePaymentStatus,
    removeExpense,
  } = useExpenses();

  const [activeTab, setActiveTab] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [previewReceipt, setPreviewReceipt] = useState(null);

  const availableCategories = useMemo(() => {
    if (activeTab === "Restaurant") return EXPENSE_CATEGORIES.Restaurant;
    if (activeTab === "Hotel") return EXPENSE_CATEGORIES.Hotel;
    return [
      ...new Set([
        ...EXPENSE_CATEGORIES.Restaurant,
        ...EXPENSE_CATEGORIES.Hotel,
      ]),
    ];
  }, [activeTab]);

  const filteredExpenses = useMemo(() => {
    const query = search.trim().toLowerCase();
    return expenses.filter((item) => {
      const matchesTab =
        activeTab === "All" ||
        (activeTab === "Pending"
          ? item.paymentStatus === "Pending"
          : activeTab === "Inventory Purchase" ||
            activeTab === "Operational Bill"
            ? item.entryType === activeTab
            : item.department === activeTab);

      const matchesCategory =
        categoryFilter === "All Categories" || item.category === categoryFilter;

      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        (item.supplier || "").toLowerCase().includes(query) ||
        (item.billRef || "").toLowerCase().includes(query);

      return matchesTab && matchesCategory && matchesSearch;
    });
  }, [expenses, activeTab, categoryFilter, search]);

  const editingExpense = useMemo(
    () => expenses.find((e) => e.id === editingExpenseId) || null,
    [expenses, editingExpenseId]
  );

  function openAddModal() {
    setEditingExpenseId(null);
    setIsModalOpen(true);
  }

  function openEditModal(expense) {
    setEditingExpenseId(expense.id);
    setIsModalOpen(true);
  }

  function handleSaveExpense(formData) {
    if (editingExpense) {
      updateExpense(editingExpense.id, formData);
      toast.success(
        "Expense updated",
        `${formData.department} · ${formatInr(formData.amount)}`
      );
    } else {
      addExpense(formData);
      toast.success(
        "Expense added",
        `${formData.department} · ${formatInr(formData.amount)}`
      );
    }
    setIsModalOpen(false);
    setEditingExpenseId(null);
  }

  function handleExportCsv() {
    const rows = [
      [
        "ID",
        "Date",
        "Department",
        "Type",
        "Description",
        "Category",
        "Supplier",
        "Amount (INR)",
        "Payment Method",
        "Status",
        "Bill Ref",
      ],
      ...filteredExpenses.map((e) => [
        e.id,
        e.date,
        e.department,
        e.entryType,
        e.title,
        e.category,
        e.supplier,
        e.amount,
        e.paymentMethod,
        e.paymentStatus,
        e.billRef || "",
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "resortia-expenses-separated.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exported", "Downloaded separated Restaurant & Hotel expenses");
  }

  const columns = [
    {
      key: "title",
      label: "Expense & Vendor",
      render: (row) => (
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="font-medium text-[#181e1b]">{row.title}</p>
            {row.receiptUrl ? (
              <button
                type="button"
                onClick={() =>
                  setPreviewReceipt({
                    title: row.title,
                    url: row.receiptUrl,
                    name: row.receiptName || "Product Receipt",
                  })
                }
                className="rounded bg-[#eef2ef] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#1b4332] hover:bg-[#dce9e0]"
              >
                Receipt
              </button>
            ) : null}
          </div>
          <p className="truncate text-[11px] text-[#8a908c]">
            {row.date} · {row.supplier}
            {row.billRef ? ` · Ref ${row.billRef}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "department",
      label: "Department",
      render: (row) => (
        <div>
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-medium ${row.department === "Restaurant"
              ? "bg-[#f4ece4] text-[#9d6b43]"
              : "bg-[#eaf1ec] text-[#1b4332]"
              }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${row.department === "Restaurant"
                ? "bg-[#b68964]"
                : "bg-[#1b4332]"
                }`}
            />
            {row.department}
          </span>
          <p className="mt-1 text-[11px] text-[#7c837e]">
            {row.category} · {row.entryType}
          </p>
        </div>
      ),
    },
    {
      key: "amount",
      label: "Spend",
      render: (row) => (
        <div>
          <p className="font-semibold tabular-nums text-[#181e1b]">
            {formatInr(row.amount)}
          </p>
          <p className="text-[11px] text-[#7c837e]">{row.paymentMethod}</p>
        </div>
      ),
    },
    {
      key: "paymentStatus",
      label: "Status",
      render: (row) => {
        const paid = row.paymentStatus === "Paid";
        return (
          <button
            type="button"
            onClick={() => {
              togglePaymentStatus(row.id);
              toast.success(
                paid ? "Marked Pending" : "Marked Paid",
                row.title
              );
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${paid
              ? "bg-[#eaf1ec] text-[#1b4332] hover:bg-[#dce9e0]"
              : "bg-[#fcece8] text-[#b9503a] hover:bg-[#f7ddd7]"
              }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${paid ? "bg-[#1b4332]" : "bg-[#b9503a]"
                }`}
            />
            {row.paymentStatus}
          </button>
        );
      },
    },
    {
      key: "actions",
      label: "",
      cellClassName: "text-right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => openEditModal(row)}
            aria-label={`Edit ${row.title}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#7c837e] hover:bg-[#f2f0ea] hover:text-[#181e1b]"
          >
            <Icon name="edit" className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              removeExpense(row.id);
              toast.info("Expense deleted", row.title);
            }}
            aria-label={`Remove ${row.title}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#7c837e] hover:bg-[#fcece8] hover:text-[#b9503a]"
          >
            <Icon name="trash" className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#8a908c]">
            Separated Cost Ledger · Restaurant vs Hotel
          </span>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.035em] text-[#181e1b] sm:text-[28px]">
            Restaurant &amp; Hotel Expenses
          </h1>
          <p className="mt-0.5 text-xs text-[#7c837e] sm:text-[13px]">
            Inventory restock bills and operating expenses kept separate from Booking Revenue.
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
            <span>Export CSV</span>
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={openAddModal}
            className="w-full sm:w-auto"
          >
            <Icon name="plus" className="h-3.5 w-3.5" />
            <span>Add expense</span>
          </Button>
        </div>
      </section>

      <section className="sm:hidden rounded-lg border border-[#143527] bg-gradient-to-br from-[#193d2e] via-[#1b4332] to-[#112a1f] p-4 text-white">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-mono uppercase tracking-[0.1em] text-[#a7c7b7]">
            Expense Split · Separate from Bookings
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[#ffd8cf]">
            {summary.pendingBillsCount} pending
          </span>
        </div>
        <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] tabular-nums">
          {formatInr(summary.totalSpend)}
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            {
              label: "Restaurant",
              value: formatInr(summary.restaurantSpend),
              bar: "bg-[#d8ab82]",
            },
            {
              label: "Hotel",
              value: formatInr(summary.hotelSpend),
              bar: "bg-[#88e2b2]",
            },
            {
              label: "Pending",
              value: formatInr(summary.pendingBillsAmount),
              bar: "bg-[#eb8f7a]",
            },
          ].map((tile) => (
            <div
              key={tile.label}
              className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-2"
            >
              <span className="block font-mono text-[9px] uppercase text-[#9ec0af]">
                {tile.label}
              </span>
              <span className="mt-1 block text-sm font-semibold tabular-nums">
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
            label: "Total Spend",
            value: formatInr(summary.totalSpend),
            note: `Inv. purchases ${formatInr(summary.inventoryTotalSpend)} · Separate from bookings`,
            tone: "text-[#181e1b]",
          },
          {
            label: "Restaurant Expense",
            value: formatInr(summary.restaurantSpend),
            note: `${summary.restaurantCount} entries (Inv. ${formatInr(summary.inventoryRestaurantSpend)})`,
            tone: "text-[#9d6b43]",
          },
          {
            label: "Hotel Expense",
            value: formatInr(summary.hotelSpend),
            note: `${summary.hotelCount} entries (Inv. ${formatInr(summary.inventoryHotelSpend)})`,
            tone: "text-[#1b4332]",
          },
          {
            label: "Pending Vendor Bills",
            value: formatInr(summary.pendingBillsAmount),
            note: `${summary.pendingBillsCount} unpaid bills across vendors`,
            tone: "text-[#b9503a]",
          },
        ].map((card) => (
          <article
            key={card.label}
            className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
          >
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a908c]">
              {card.label}
            </p>
            <p
              className={`mt-2 text-2xl font-semibold tracking-[-0.03em] tabular-nums ${card.tone}`}
            >
              {card.value}
            </p>
            <p className="mt-1 text-[11px] text-[#7c837e]">{card.note}</p>
          </article>
        ))}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#cfe0d5] bg-[#f4faf6] px-4 py-2.5 text-xs text-[#1b4332]">
        <span>
          <strong>Separated Ledger:</strong> Restaurant and Hotel inventory purchases never mix with room booking revenue or bank payout totals.
        </span>
        <Link
          href="/inventory"
          className="inline-flex items-center gap-1 font-medium hover:underline"
        >
          <span>Restock in Inventory</span>
          <Icon name="arrowUpRight" className="h-3.5 w-3.5" />
        </Link>
      </section>

      <section className="space-y-4 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5">
        <div className="flex flex-col gap-3 border-b border-[#f0eee8] pb-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="-mb-px flex items-center gap-4 overflow-x-auto">
            {TABS.map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab);
                    setCategoryFilter("All Categories");
                  }}
                  className={`whitespace-nowrap border-b-2 pb-2.5 text-xs transition-colors ${active
                    ? "border-[#181e1b] font-medium text-[#181e1b]"
                    : "border-transparent font-normal text-[#7c837e] hover:text-[#181e1b]"
                    }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 pb-2.5">
            <select
              aria-label="Filter by expense category"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="h-8 rounded-lg border border-[#eceae3] bg-white px-2.5 text-xs text-[#181e1b] outline-none focus:border-[#1b4332]"
            >
              <option value="All Categories">All Categories</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <div className="relative flex-1 sm:w-48 sm:flex-none">
              <Icon
                name="search"
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a908c]"
              />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search vendor or bill..."
                className="h-8 w-full rounded-lg border border-[#eceae3] bg-[#faf9f6] pl-8 pr-3 text-xs text-[#181e1b] placeholder:text-[#8a908c] outline-none focus:border-[#1b4332] focus:bg-white"
              />
            </div>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filteredExpenses}
          embedded
          emptyMessage="No expenses match this filter. Click 'Add expense' or restock items from Inventory."
          renderMobileCard={(row) => {
            const paid = row.paymentStatus === "Paid";
            return (
              <div className="space-y-3 py-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-[#181e1b]">
                      {row.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#7c837e]">
                      {row.date} · {row.supplier}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums text-[#181e1b]">
                    {formatInr(row.amount)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-medium ${row.department === "Restaurant"
                        ? "bg-[#f4ece4] text-[#9d6b43]"
                        : "bg-[#eaf1ec] text-[#1b4332]"
                        }`}
                    >
                      {row.department}
                    </span>
                    <span className="text-[11px] text-[#7c837e]">
                      {row.category} · {row.paymentMethod}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        togglePaymentStatus(row.id);
                        toast.success(
                          paid ? "Marked Pending" : "Marked Paid",
                          row.title
                        );
                      }}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${paid
                        ? "bg-[#eaf1ec] text-[#1b4332]"
                        : "bg-[#fcece8] text-[#b9503a]"
                        }`}
                    >
                      {row.paymentStatus}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(row)}
                      aria-label={`Edit ${row.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#eceae3] text-[#5a635e]"
                    >
                      <Icon name="edit" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        removeExpense(row.id);
                        toast.info("Expense deleted", row.title);
                      }}
                      aria-label={`Remove ${row.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#eceae3] text-[#b9503a]"
                    >
                      <Icon name="trash" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          }}
        />
      </section>

      <Modal
        isOpen={isModalOpen}
        title={editingExpense ? `Edit ${editingExpense.id}` : "Add Restaurant / Hotel Expense"}
        subtitle="Track operational bills or stock purchases cleanly separated by department."
        onClose={() => {
          setIsModalOpen(false);
          setEditingExpenseId(null);
        }}
      >
        <ExpenseForm
          key={editingExpense?.id || "new"}
          initialExpense={editingExpense}
          onSubmit={handleSaveExpense}
          onCancel={() => {
            setIsModalOpen(false);
            setEditingExpenseId(null);
          }}
        />
      </Modal>

      <Modal
        isOpen={Boolean(previewReceipt)}
        title={previewReceipt?.name || "Product Receipt"}
        subtitle={previewReceipt?.title || ""}
        onClose={() => setPreviewReceipt(null)}
      >
        {previewReceipt ? (
          <div className="space-y-4">
            {previewReceipt.url.startsWith("data:image/") ||
              /\.(png|jpe?g|webp|gif)(\?|$)/i.test(previewReceipt.url) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewReceipt.url}
                alt={previewReceipt.name}
                className="max-h-[420px] w-full rounded-lg border border-[#eceae3] object-contain bg-[#faf9f6]"
              />
            ) : (
              <div className="rounded-lg border border-[#eceae3] bg-[#faf9f6] p-4 text-xs text-[#424b47]">
                <p className="font-medium text-[#181e1b]">Receipt Attachment / Link</p>
                <a
                  href={previewReceipt.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 break-all font-mono text-[11px] text-[#1b4332] hover:underline"
                >
                  <span>{previewReceipt.url}</span>
                  <Icon name="arrowUpRight" className="h-3 w-3 shrink-0" />
                </a>
              </div>
            )}
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setPreviewReceipt(null)}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
