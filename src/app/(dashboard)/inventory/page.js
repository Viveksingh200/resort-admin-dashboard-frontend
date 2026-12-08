"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import StockItemForm from "@/features/inventory/components/StockItemForm";
import RestockPurchaseModal from "@/features/inventory/components/RestockPurchaseModal";
import {
  getStockStatus,
  useInventory,
} from "@/features/inventory/hooks/useInventory";
import { useExpenses } from "@/features/expenses/hooks/useExpenses";
import {
  ALL_STOCK_CATEGORIES,
  STOCK_CATEGORIES,
} from "@/constants/inventory-data";

const TABS = ["All", "Need Restock", "Restaurant", "Resort"];

export default function InventoryPage() {
  const toast = useToast();
  const { items, addItem, updateItem, markRestocked, removeItem } =
    useInventory();
  const { summary: expenseSummary } = useExpenses();
  const [activeTab, setActiveTab] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [restockingItemId, setRestockingItemId] = useState(null);

  const metrics = useMemo(() => {
    const restaurantCount = items.filter(
      (i) => i.department === "Restaurant"
    ).length;
    const resortCount = items.filter((i) => i.department === "Resort").length;
    const needRestockCount = items.filter(
      (i) => i.currentStock < i.requiredQty
    ).length;

    return {
      total: items.length,
      restaurantCount,
      resortCount,
      needRestockCount,
    };
  }, [items]);

  const availableCategories = useMemo(() => {
    if (activeTab === "Restaurant") return STOCK_CATEGORIES.Restaurant;
    if (activeTab === "Resort") return STOCK_CATEGORIES.Resort;
    return ALL_STOCK_CATEGORIES;
  }, [activeTab]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesTab =
        activeTab === "All" ||
        (activeTab === "Need Restock"
          ? item.currentStock < item.requiredQty
          : item.department === activeTab);

      const matchesCategory =
        categoryFilter === "All Categories" || item.category === categoryFilter;

      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.supplier.toLowerCase().includes(query);

      return matchesTab && matchesCategory && matchesSearch;
    });
  }, [items, activeTab, categoryFilter, search]);

  const editingItem = useMemo(
    () => items.find((i) => i.id === editingItemId) || null,
    [items, editingItemId]
  );

  const restockingItem = useMemo(
    () => items.find((i) => i.id === restockingItemId) || null,
    [items, restockingItemId]
  );

  function handleConfirmRestock(purchaseData) {
    if (!restockingItem) return;
    const dept =
      restockingItem.department === "Restaurant" ? "Restaurant" : "Hotel";
    markRestocked(restockingItem.id, purchaseData);
    toast.success(
      "Stock added & expense logged",
      `${restockingItem.name} (+${purchaseData.qtyPurchased} ${restockingItem.unit}) · ₹${Number(purchaseData.totalAmount).toLocaleString("en-IN")} in ${dept} Expenses`
    );
    setRestockingItemId(null);
  }

  function openAddModal() {
    setEditingItemId(null);
    setIsModalOpen(true);
  }

  function openEditModal(item) {
    setEditingItemId(item.id);
    setIsModalOpen(true);
  }

  function handleSaveItem(formData) {
    if (editingItem) {
      updateItem(editingItem.id, formData);
      toast.success("Stock item updated", formData.name);
    } else {
      addItem(formData);
      toast.success("Stock item added", formData.name);
    }
    setIsModalOpen(false);
    setEditingItemId(null);
  }

  function handleExportCsv() {
    const rows = [
      [
        "ID",
        "Item",
        "Department",
        "Category",
        "Current Stock",
        "Required Qty",
        "Need to Order",
        "Unit",
        "Supplier",
        "Est. Cost",
      ],
      ...filteredItems.map((item) => [
        item.id,
        item.name,
        item.department,
        item.category,
        item.currentStock,
        item.requiredQty,
        Math.max(0, item.requiredQty - item.currentStock),
        item.unit,
        item.supplier,
        item.estimatedCost,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "resortia-required-stock.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const columns = [
    {
      key: "name",
      label: "Item",
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-[#181e1b]">{row.name}</p>
          <p className="truncate text-[11px] text-[#8a908c]">
            {row.supplier}
            {row.notes ? ` · ${row.notes}` : ""}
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
            className={`inline-flex rounded-md px-2 py-0.5 font-mono text-[10px] font-medium ${
              row.department === "Restaurant"
                ? "bg-[#f4ece4] text-[#9d6b43]"
                : "bg-[#eaf1ec] text-[#1b4332]"
            }`}
          >
            {row.department}
          </span>
          <p className="mt-1 text-[11px] text-[#7c837e]">{row.category}</p>
        </div>
      ),
    },
    {
      key: "stock",
      label: "Stock / Required",
      render: (row) => (
        <div className="flex items-baseline gap-1.5 tabular-nums">
          <span className="text-sm font-semibold text-[#181e1b]">
            {row.currentStock}
          </span>
          <span className="text-xs text-[#7c837e]">
            / {row.requiredQty} {row.unit}
          </span>
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => {
        const status = getStockStatus(row);
        return (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${status.pill}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
            {status.label}
          </span>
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
            onClick={() => setRestockingItemId(row.id)}
            className="inline-flex items-center gap-1 rounded-md bg-[#1b4332] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#143527]"
          >
            <Icon name="plus" className="h-3 w-3" />
            <span>Add stock</span>
          </button>
            <button
              type="button"
              onClick={() => openEditModal(row)}
              aria-label={`Edit ${row.name}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#7c837e] hover:bg-[#f2f0ea] hover:text-[#181e1b]"
            >
              <Icon name="edit" className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                removeItem(row.id);
                toast.info("Stock item removed", row.name);
              }}
              aria-label={`Remove ${row.name}`}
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
            Resort &amp; Restaurant Inventory
          </span>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.035em] text-[#181e1b] sm:text-[28px]">
            Required Items &amp; Stock
          </h1>
          <p className="mt-0.5 text-xs text-[#7c837e] sm:text-[13px]">
            Track vegetables, groceries, shampoo, soap, and linen required across resort &amp; kitchen.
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
            <span>Export list</span>
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={openAddModal}
            className="w-full sm:w-auto"
          >
            <Icon name="plus" className="h-3.5 w-3.5" />
            <span>Add stock item</span>
          </Button>
        </div>
      </section>

      <section className="sm:hidden rounded-lg border border-[#143527] bg-gradient-to-br from-[#193d2e] via-[#1b4332] to-[#112a1f] p-4 text-white">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-mono uppercase tracking-[0.1em] text-[#a7c7b7]">
            Stock Pulse · Today
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[#ffd8cf]">
            {metrics.needRestockCount} need restock
          </span>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {[
            { label: "Total", value: metrics.total, bar: "bg-[#88e2b2]" },
            { label: "Kitchen", value: metrics.restaurantCount, bar: "bg-[#d8ab82]" },
            { label: "Resort", value: metrics.resortCount, bar: "bg-[#88e2b2]" },
            { label: "Restock", value: metrics.needRestockCount, bar: "bg-[#eb8f7a]" },
          ].map((tile) => (
            <div
              key={tile.label}
              className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-2"
            >
              <span className="block font-mono text-[9px] uppercase text-[#9ec0af]">
                {tile.label}
              </span>
              <span className="mt-1 block text-base font-semibold tabular-nums">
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
            label: "Total Items",
            value: metrics.total,
            note: "Tracked resort & kitchen SKUs",
            tone: "text-[#181e1b]",
          },
          {
            label: "Restaurant Stock",
            value: metrics.restaurantCount,
            note: "Vegetables, dairy, groceries",
            tone: "text-[#9d6b43]",
          },
          {
            label: "Resort Supplies",
            value: metrics.resortCount,
            note: "Shampoo, soap, linen, cleaning",
            tone: "text-[#1b4332]",
          },
          {
            label: "Need Restock",
            value: metrics.needRestockCount,
            note: "Below required quantity",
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

      <section className="flex flex-col gap-3 rounded-lg border border-[#eceae3] bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#9d6b43]" />
            <span className="text-[#6c736f]">Restaurant Inventory Spend:</span>
            <strong className="font-semibold tabular-nums text-[#181e1b]">
              ₹{expenseSummary.inventoryRestaurantSpend.toLocaleString("en-IN")}
            </strong>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#1b4332]" />
            <span className="text-[#6c736f]">Hotel Inventory Spend:</span>
            <strong className="font-semibold tabular-nums text-[#181e1b]">
              ₹{expenseSummary.inventoryHotelSpend.toLocaleString("en-IN")}
            </strong>
          </div>
          <span className="hidden text-[11px] text-[#8a908c] md:inline">
            (Tracked separate from Booking Revenue)
          </span>
        </div>
        <Link
          href="/expenses"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#1b4332] hover:underline"
        >
          <span>View separated Expense Ledger</span>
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
                  className={`whitespace-nowrap border-b-2 pb-2.5 text-xs transition-colors ${
                    active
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
              aria-label="Filter by category"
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
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search vegetables, shampoo..."
                aria-label="Search stock items"
                className="h-8 w-full rounded-lg border border-[#eceae3] bg-white pl-8 pr-2.5 text-xs text-[#181e1b] placeholder:text-[#8a908c] outline-none focus:border-[#1b4332]"
              />
            </div>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filteredItems}
          embedded
          emptyMessage="No stock items match your filter. Click 'Add stock item' to add one."
          renderMobileCard={(row) => {
            const status = getStockStatus(row);
            return (
              <div className="space-y-3 py-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-[#181e1b]">
                      {row.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#7c837e]">
                      {row.department} · {row.category}
                    </p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium ${status.pill}`}
                  >
                    <span className={`h-1 w-1 rounded-full ${status.dot}`} />
                    {status.label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span className="text-sm font-semibold text-[#181e1b]">
                      {row.currentStock}
                    </span>
                    <span className="text-[11px] text-[#7c837e]">
                      / {row.requiredQty} {row.unit}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRestockingItemId(row.id)}
                      className="inline-flex items-center gap-1 rounded-md bg-[#1b4332] px-2.5 py-1.5 text-[11px] font-medium text-white"
                    >
                      <Icon name="plus" className="h-3 w-3" />
                      <span>Add stock</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(row)}
                      aria-label={`Edit ${row.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#eceae3] text-[#5a635e]"
                    >
                      <Icon name="edit" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        removeItem(row.id);
                        toast.info("Stock item removed", row.name);
                      }}
                      aria-label={`Remove ${row.name}`}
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
        title={editingItem ? `Edit ${editingItem.name}` : "Add Required Stock Item"}
        subtitle="For resort supplies (shampoo, soap, linen) or restaurant items (vegetables, groceries)."
        onClose={() => {
          setIsModalOpen(false);
          setEditingItemId(null);
        }}
      >
        <StockItemForm
          key={editingItem?.id || "new"}
          initialItem={editingItem}
          onSubmit={handleSaveItem}
          onCancel={() => {
            setIsModalOpen(false);
            setEditingItemId(null);
          }}
        />
      </Modal>

      <RestockPurchaseModal
        isOpen={Boolean(restockingItem)}
        item={restockingItem}
        onClose={() => setRestockingItemId(null)}
        onConfirm={handleConfirmRestock}
      />
    </div>
  );
}
