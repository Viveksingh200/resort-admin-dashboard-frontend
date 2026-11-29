"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { AVAILABLE_BOOKING_APPS } from "@/constants/account-data";

export default function BankAccountForm({
  initialAccount = null,
  onSubmit,
  onCancel,
}) {
  const [formData, setFormData] = useState({
    bankName: initialAccount?.bankName || "",
    accountHolder:
      initialAccount?.accountHolder || "Resortia Hospitality Pvt Ltd",
    accountLast4: initialAccount?.accountLast4 || "",
    ifsc: initialAccount?.ifsc || "",
    upiId: initialAccount?.upiId || "",
    accountType: initialAccount?.accountType || "Current A/C",
    attachedApps: initialAccount?.attachedApps || [],
    isPrimary: Boolean(initialAccount?.isPrimary),
  });
  const [error, setError] = useState("");

  function toggleApp(appName) {
    setFormData((prev) => {
      const exists = prev.attachedApps.includes(appName);
      return {
        ...prev,
        attachedApps: exists
          ? prev.attachedApps.filter((a) => a !== appName)
          : [...prev.attachedApps, appName],
      };
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!formData.bankName.trim()) {
      setError("Please enter the bank name (e.g., HDFC Bank, SBI).");
      return;
    }
    if (!/^\d{4}$/.test(formData.accountLast4.trim())) {
      setError("Enter the last 4 digits of the account number.");
      return;
    }

    onSubmit?.(formData);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div className="rounded-lg border border-[#f4d2c9] bg-[#fcece8] px-3 py-2 text-xs text-[#b9503a]">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Input
          id="bank-name"
          label="Bank Name"
          placeholder="e.g. HDFC Bank, SBI"
          value={formData.bankName}
          onChange={(e) => {
            setError("");
            setFormData((prev) => ({ ...prev, bankName: e.target.value }));
          }}
        />
        <Input
          id="bank-last4"
          label="Account Last 4 Digits"
          maxLength={4}
          placeholder="e.g. 4821"
          value={formData.accountLast4}
          onChange={(e) => {
            setError("");
            setFormData((prev) => ({ ...prev, accountLast4: e.target.value }));
          }}
        />
        <Input
          id="bank-holder"
          label="Account Holder"
          value={formData.accountHolder}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, accountHolder: e.target.value }))
          }
        />
        <Input
          id="bank-ifsc"
          label="IFSC Code"
          placeholder="e.g. HDFC0001420"
          value={formData.ifsc}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, ifsc: e.target.value }))
          }
        />
        <Input
          id="bank-upi"
          label="Merchant UPI ID"
          placeholder="e.g. resortia@hdfcbank"
          value={formData.upiId}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, upiId: e.target.value }))
          }
        />
        <Input
          id="bank-type"
          label="Account Purpose"
          placeholder="e.g. Current A/C · Primary OTA"
          value={formData.accountType}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, accountType: e.target.value }))
          }
        />
      </div>

      <div className="space-y-2 rounded-lg border border-[#eceae3] bg-[#faf9f6] p-3.5">
        <span className="block font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#6c736f]">
          Attach Booking Apps to This Bank
        </span>
        <p className="text-[11px] text-[#7c837e]">
          Payouts from selected OTA apps or Walk-in Online payments settle into this account.
        </p>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {AVAILABLE_BOOKING_APPS.map((appName) => {
            const active = formData.attachedApps.includes(appName);
            return (
              <button
                key={appName}
                type="button"
                onClick={() => toggleApp(appName)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#1b4332] text-white"
                    : "border border-[#eceae3] bg-white text-[#5a635e] hover:text-[#181e1b]"
                }`}
              >
                {active ? "✓ " : "+ "}
                {appName}
              </button>
            );
          })}
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs text-[#424b47]">
        <input
          type="checkbox"
          checked={formData.isPrimary}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, isPrimary: e.target.checked }))
          }
          className="h-4 w-4 rounded border-[#d5d2c9] accent-[#1b4332]"
        />
        <span>Set as primary resort settlement account</span>
      </label>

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
          {initialAccount ? "Save bank & apps" : "Connect bank account"}
        </Button>
      </div>
    </form>
  );
}
