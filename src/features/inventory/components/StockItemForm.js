"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import {
  STOCK_CATEGORIES,
  STOCK_DEPARTMENTS,
  STOCK_UNITS,
} from "@/constants/inventory-data";

const QUICK_PRESETS = [
  {
    label: "Vegetables",
    department: "Restaurant",
    category: "Vegetables",
    unit: "kg",
  },
  {
    label: "Shampoo & Soap",
    department: "Resort",
    category: "Toiletries (Shampoo & Soap)",
    unit: "bottles",
  },
  {
    label: "Groceries",
    department: "Restaurant",
    category: "Groceries & Spices",
    unit: "kg",
  },
  {
    label: "Linen & Towels",
    department: "Resort",
    category: "Linen & Towels",
    unit: "sets",
  },
];

export default function StockItemForm({ initialItem = null, onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    name: initialItem?.name || "",
    department: initialItem?.department || "Restaurant",
    category: initialItem?.category || STOCK_CATEGORIES.Restaurant[0],
    currentStock:
      initialItem?.currentStock !== undefined
        ? String(initialItem.currentStock)
        : "0",
    requiredQty:
      initialItem?.requiredQty !== undefined
        ? String(initialItem.requiredQty)
        : "10",
    unit: initialItem?.unit || "kg",
    supplier: initialItem?.supplier || "",
    estimatedCost: initialItem?.estimatedCost === "—" ? "" : initialItem?.estimatedCost || "",
    notes: initialItem?.notes || "",
  });
  const [error, setError] = useState("");

  const categoryOptions = (
    STOCK_CATEGORIES[formData.department] || STOCK_CATEGORIES.Restaurant
  ).map((c) => ({ value: c, label: c }));

  function handleDepartmentChange(department) {
    const firstCategory = STOCK_CATEGORIES[department][0];
    setFormData((prev) => ({
      ...prev,
      department,
      category: firstCategory,
    }));
  }

  function applyPreset(preset) {
    setFormData((prev) => ({
      ...prev,
      department: preset.department,
      category: preset.category,
      unit: preset.unit,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!formData.name.trim()) {
      setError("Please enter the item name (e.g., Tomatoes, Shampoo).");
      return;
    }
    if (Number(formData.requiredQty) <= 0) {
      setError("Required quantity must be at least 1.");
      return;
    }

    onSubmit?.({
      ...formData,
      currentStock: Math.max(0, Number(formData.currentStock) || 0),
      requiredQty: Math.max(1, Number(formData.requiredQty) || 1),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!initialItem ? (
        <div className="space-y-1.5">
          <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a908c]">
            Quick Presets
          </span>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="rounded-md border border-[#eceae3] bg-[#faf9f6] px-2.5 py-1 text-[11px] font-medium text-[#5a635e] hover:border-[#1b4332] hover:text-[#1b4332]"
              >
                + {preset.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-lg border border-[#f4d2c9] bg-[#fcece8] px-3 py-2 text-xs text-[#b9503a]">
          {error}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <span className="block font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#6c736f]">
          Department
        </span>
        <div className="grid grid-cols-2 gap-2">
          {STOCK_DEPARTMENTS.map((dept) => {
            const active = formData.department === dept;
            return (
              <button
                key={dept}
                type="button"
                onClick={() => handleDepartmentChange(dept)}
                className={`h-10 rounded-lg border text-xs font-medium transition-colors ${
                  active
                    ? "border-[#1b4332] bg-[#1b4332] text-white"
                    : "border-[#eceae3] bg-white text-[#5a635e] hover:text-[#181e1b]"
                }`}
              >
                {dept}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Input
          id="stock-name"
          label="Item Name"
          placeholder="e.g. Fresh Potatoes, Shampoo 50ml"
          value={formData.name}
          onChange={(e) => {
            setError("");
            setFormData((prev) => ({ ...prev, name: e.target.value }));
          }}
        />
        <Select
          id="stock-category"
          label="Category"
          options={categoryOptions}
          value={formData.category}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, category: e.target.value }))
          }
        />
        <Input
          id="stock-current"
          type="number"
          min="0"
          label="Current Stock"
          value={formData.currentStock}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, currentStock: e.target.value }))
          }
        />
        <div className="grid grid-cols-2 gap-2">
          <Input
            id="stock-required"
            type="number"
            min="1"
            label="Required Qty"
            value={formData.requiredQty}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, requiredQty: e.target.value }))
            }
          />
          <Select
            id="stock-unit"
            label="Unit"
            options={STOCK_UNITS.map((u) => ({ value: u, label: u }))}
            value={formData.unit}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, unit: e.target.value }))
            }
          />
        </div>
        <Input
          id="stock-supplier"
          label="Supplier / Vendor"
          placeholder="e.g. Udaipur Mandi, GuestCare"
          value={formData.supplier}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, supplier: e.target.value }))
          }
        />
        <Input
          id="stock-cost"
          label="Est. Cost"
          placeholder="e.g. ₹1,800"
          value={formData.estimatedCost}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, estimatedCost: e.target.value }))
          }
        />
      </div>

      <Input
        id="stock-notes"
        label="Requirement Notes"
        placeholder="Delivery timing, brand, or room usage note..."
        value={formData.notes}
        onChange={(e) =>
          setFormData((prev) => ({ ...prev, notes: e.target.value }))
        }
      />

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button
            variant="outline"
            onClick={onCancel}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
        ) : null}
        <Button type="submit" variant="primary" className="w-full sm:w-auto">
          {initialItem ? "Save stock item" : "Add to stock list"}
        </Button>
      </div>
    </form>
  );
}
