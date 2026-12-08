"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import OptionalReceiptInput from "@/components/ui/OptionalReceiptInput";
import { useToast } from "@/components/ui/ToastProvider";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_DEPARTMENTS,
  EXPENSE_PAYMENT_METHODS,
} from "@/constants/expenses-data";
import {
  expenseFormSchema,
  validateWithYupSync,
} from "@/lib/validation/schemas";

export default function ExpenseForm({
  initialExpense = null,
  onSubmit,
  onCancel,
}) {
  const toast = useToast();
  const initialDept = initialExpense?.department || "Restaurant";
  const [formData, setFormData] = useState({
    title: initialExpense?.title || "",
    department: initialDept,
    category:
      initialExpense?.category || EXPENSE_CATEGORIES[initialDept][0],
    entryType: initialExpense?.entryType || "Operational Bill",
    amount:
      initialExpense?.amount !== undefined
        ? String(initialExpense.amount)
        : "",
    qtyPurchased:
      initialExpense?.qtyPurchased !== undefined
        ? String(initialExpense.qtyPurchased)
        : "1",
    unit: initialExpense?.unit || "",
    date: initialExpense?.date || "2026-11-29",
    supplier: initialExpense?.supplier || "",
    billRef: initialExpense?.billRef || "",
    paymentMethod: initialExpense?.paymentMethod || "Cash",
    paymentStatus: initialExpense?.paymentStatus || "Paid",
    receiptUrl: initialExpense?.receiptUrl || "",
    receiptName: initialExpense?.receiptName || "",
    notes: initialExpense?.notes || "",
  });
  const [errors, setErrors] = useState({});

  const categoryOptions = (
    EXPENSE_CATEGORIES[formData.department] || EXPENSE_CATEGORIES.Restaurant
  ).map((cat) => ({ value: cat, label: cat }));

  function handleDepartmentChange(department) {
    const firstCat = EXPENSE_CATEGORIES[department][0];
    setFormData((prev) => ({
      ...prev,
      department,
      category: firstCat,
    }));
  }

  function handleChange(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validation = validateWithYupSync(expenseFormSchema, {
      ...formData,
      amount: formData.amount === "" ? NaN : Number(formData.amount),
      receiptUrl: formData.receiptUrl,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      toast.error("Check expense fields", validation.firstMessage);
      return;
    }

    setErrors({});
    onSubmit?.({
      ...formData,
      title: validation.value.title,
      department: validation.value.department,
      category: validation.value.category,
      amount: Math.max(0, Math.round(Number(validation.value.amount))),
      qtyPurchased: Math.max(0, Number(formData.qtyPurchased) || 0),
      supplier: validation.value.supplier,
      billRef: formData.billRef.trim(),
      receiptUrl: validation.value.receiptUrl || "",
      receiptName: formData.receiptName.trim(),
      notes: formData.notes.trim(),
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <span className="block font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#6c736f]">
          Expense Ledger Department
        </span>
        <div className="grid grid-cols-2 gap-2">
          {EXPENSE_DEPARTMENTS.map((dept) => {
            const active = formData.department === dept;
            return (
              <button
                key={dept}
                type="button"
                onClick={() => handleDepartmentChange(dept)}
                className={`h-10 rounded-lg border text-xs font-medium transition-colors ${
                  active
                    ? dept === "Restaurant"
                      ? "border-[#9d6b43] bg-[#9d6b43] text-white"
                      : "border-[#1b4332] bg-[#1b4332] text-white"
                    : "border-[#eceae3] bg-white text-[#5a635e] hover:text-[#181e1b]"
                }`}
              >
                {dept === "Restaurant"
                  ? "Restaurant (Kitchen / F&B)"
                  : "Hotel (Rooms / Resort)"}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Input
          id="exp-title"
          label="Expense / Purchase Description *"
          placeholder={
            formData.department === "Restaurant"
              ? "e.g. Fresh Vegetables Mandi Batch"
              : "e.g. Room AC Servicing / Bath Linen"
          }
          value={formData.title}
          onChange={(e) => handleChange("title", e.target.value)}
          error={errors.title}
        />
        <Select
          id="exp-category"
          label="Category"
          options={categoryOptions}
          value={formData.category}
          onChange={(e) => handleChange("category", e.target.value)}
        />
        <Input
          id="exp-amount"
          type="number"
          min="1"
          label="Amount Spent (₹) *"
          placeholder="e.g. 2400"
          value={formData.amount}
          onChange={(e) => handleChange("amount", e.target.value)}
          error={errors.amount}
        />
        <Input
          id="exp-date"
          type="date"
          label="Expense Date *"
          value={formData.date}
          onChange={(e) => handleChange("date", e.target.value)}
          error={errors.date}
        />
        <Select
          id="exp-type"
          label="Expense Type"
          options={[
            { value: "Inventory Purchase", label: "Inventory Purchase" },
            { value: "Operational Bill", label: "Operational Bill" },
          ]}
          value={formData.entryType}
          onChange={(e) => handleChange("entryType", e.target.value)}
        />
        <Input
          id="exp-supplier"
          label="Vendor / Supplier *"
          placeholder="e.g. Udaipur Agro Foods"
          value={formData.supplier}
          onChange={(e) => handleChange("supplier", e.target.value)}
          error={errors.supplier}
        />
        <Select
          id="exp-pay-method"
          label="Payment Method"
          options={EXPENSE_PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
          value={formData.paymentMethod}
          onChange={(e) => handleChange("paymentMethod", e.target.value)}
        />
        <Select
          id="exp-pay-status"
          label="Payment Status"
          options={[
            { value: "Paid", label: "Paid" },
            { value: "Pending", label: "Pending" },
          ]}
          value={formData.paymentStatus}
          onChange={(e) => handleChange("paymentStatus", e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Input
          id="exp-bill-ref"
          label="Bill / Invoice # (Optional)"
          placeholder="e.g. INV-804"
          value={formData.billRef}
          onChange={(e) => handleChange("billRef", e.target.value)}
        />
        <Input
          id="exp-notes"
          label="Notes (Optional)"
          placeholder="Department or batch remarks"
          value={formData.notes}
          onChange={(e) => handleChange("notes", e.target.value)}
        />
      </div>

      <OptionalReceiptInput
        receiptUrl={formData.receiptUrl}
        receiptName={formData.receiptName}
        error={errors.receiptUrl}
        onChange={({ receiptUrl, receiptName }) => {
          setFormData((prev) => ({ ...prev, receiptUrl, receiptName }));
          if (errors.receiptUrl) {
            setErrors((prev) => ({ ...prev, receiptUrl: undefined }));
          }
        }}
      />

      <div className="flex flex-col-reverse gap-2 border-t border-[#f0eee8] pt-3 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" variant="primary">
          {initialExpense ? "Save Expense" : "Add Expense"}
        </Button>
      </div>
    </form>
  );
}
