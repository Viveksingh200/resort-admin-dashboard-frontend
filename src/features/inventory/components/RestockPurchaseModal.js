"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import OptionalReceiptInput from "@/components/ui/OptionalReceiptInput";
import { useToast } from "@/components/ui/ToastProvider";
import { EXPENSE_PAYMENT_METHODS } from "@/constants/expenses-data";
import {
  restockPurchaseFormSchema,
  validateWithYupSync,
} from "@/lib/validation/schemas";

function parseInitialCost(estimatedCost) {
  const digits = String(estimatedCost || "").replace(/[^\d]/g, "");
  return digits ? String(Number(digits)) : "0";
}

function RestockPurchaseBody({ item, onConfirm, onCancel }) {
  const toast = useToast();
  const deficit = Math.max(1, (item.requiredQty || 1) - (item.currentStock || 0));
  const expenseDept = item.department === "Restaurant" ? "Restaurant" : "Hotel";

  const [formData, setFormData] = useState({
    qtyPurchased: String(deficit),
    totalAmount: parseInitialCost(item.estimatedCost),
    date: "2026-11-29",
    supplier: item.supplier || "Local Vendor",
    billRef: "",
    paymentMethod: "Cash",
    paymentStatus: "Paid",
    receiptUrl: "",
    receiptName: "",
    notes: "",
  });
  const [errors, setErrors] = useState({});

  const qtyNum = Number(formData.qtyPurchased) || 0;
  const amtNum = Number(formData.totalAmount) || 0;
  const unitPricePreview = qtyNum > 0 ? Math.round(amtNum / qtyNum) : 0;

  function handleChange(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validation = validateWithYupSync(restockPurchaseFormSchema, {
      qtyPurchased:
        formData.qtyPurchased === "" ? NaN : Number(formData.qtyPurchased),
      totalAmount:
        formData.totalAmount === "" ? NaN : Number(formData.totalAmount),
      date: formData.date,
      supplier: formData.supplier,
      paymentMethod: formData.paymentMethod,
      paymentStatus: formData.paymentStatus,
      receiptUrl: formData.receiptUrl,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      toast.error("Check add stock fields", validation.firstMessage);
      return;
    }

    setErrors({});
    onConfirm({
      qtyPurchased: Math.max(1, Math.round(Number(validation.value.qtyPurchased))),
      totalAmount: Math.max(0, Math.round(Number(validation.value.totalAmount))),
      date: validation.value.date,
      supplier: validation.value.supplier,
      billRef: formData.billRef.trim(),
      paymentMethod: validation.value.paymentMethod,
      paymentStatus: validation.value.paymentStatus,
      receiptUrl: validation.value.receiptUrl || "",
      receiptName: formData.receiptName.trim(),
      notes: formData.notes.trim(),
      logExpense: true,
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#eceae3] bg-[#faf9f6] px-3.5 py-2.5 text-xs">
        <div>
          <p className="font-semibold text-[#181e1b]">
            {item.name} ({item.currentStock} → {item.currentStock + Math.max(0, qtyNum)} {item.unit})
          </p>
          <p className="text-[11px] text-[#7c837e]">
            Logs separately from Booking Revenue under{" "}
            <strong className="font-semibold text-[#181e1b]">
              {expenseDept} Expenses
            </strong>
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium ${
            expenseDept === "Restaurant"
              ? "bg-[#f4ece4] text-[#9d6b43]"
              : "bg-[#eaf1ec] text-[#1b4332]"
          }`}
        >
          {expenseDept} Ledger
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Input
          id="restock-qty"
          type="number"
          min="1"
          label={`Quantity to Add (${item.unit})`}
          value={formData.qtyPurchased}
          onChange={(e) => handleChange("qtyPurchased", e.target.value)}
          error={errors.qtyPurchased}
        />
        <Input
          id="restock-amount"
          type="number"
          min="0"
          label="Total Bill Spent (₹)"
          hint={
            unitPricePreview > 0
              ? `≈ ₹${unitPricePreview.toLocaleString("en-IN")} per ${item.unit}`
              : "Enter ₹0 for internal replenishment"
          }
          value={formData.totalAmount}
          onChange={(e) => handleChange("totalAmount", e.target.value)}
          error={errors.totalAmount}
        />
        <Input
          id="restock-supplier"
          label="Vendor / Supplier"
          value={formData.supplier}
          onChange={(e) => handleChange("supplier", e.target.value)}
          error={errors.supplier}
        />
        <Input
          id="restock-date"
          type="date"
          label="Purchase Date"
          value={formData.date}
          onChange={(e) => handleChange("date", e.target.value)}
          error={errors.date}
        />
        <Select
          id="restock-pay-method"
          label="Payment Method"
          options={EXPENSE_PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
          value={formData.paymentMethod}
          onChange={(e) => handleChange("paymentMethod", e.target.value)}
        />
        <Select
          id="restock-pay-status"
          label="Payment Status"
          options={[
            { value: "Paid", label: "Paid" },
            { value: "Pending", label: "Pending Vendor Payment" },
          ]}
          value={formData.paymentStatus}
          onChange={(e) => handleChange("paymentStatus", e.target.value)}
        />
        <Input
          id="restock-billref"
          label="Bill / Challan # (Optional)"
          placeholder="e.g. INV-904"
          value={formData.billRef}
          onChange={(e) => handleChange("billRef", e.target.value)}
        />
        <Input
          id="restock-notes"
          label="Note (Optional)"
          placeholder="Quality, discount, or batch note"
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
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary">
          Add Stock &amp; Log {expenseDept} Expense
        </Button>
      </div>
    </form>
  );
}

export default function RestockPurchaseModal({
  item = null,
  isOpen,
  onClose,
  onConfirm,
}) {
  return (
    <Modal
      isOpen={isOpen && Boolean(item)}
      onClose={onClose}
      title={item ? `Add Stock · ${item.name}` : "Add Stock"}
      subtitle="Adds stock quantity and records how much was spent directly on the Expenses page."
    >
      {isOpen && item ? (
        <RestockPurchaseBody
          key={item.id}
          item={item}
          onConfirm={onConfirm}
          onCancel={onClose}
        />
      ) : null}
    </Modal>
  );
}
