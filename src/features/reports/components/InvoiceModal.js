"use client";

import Button from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icons";

function formatInr(amount) {
  return `₹${(Number(amount) || 0).toLocaleString("en-IN")}`;
}

export function InvoiceSheet({ invoice, property }) {
  if (!invoice) return null;

  const propertyName = property?.name || "Resortia Resort";
  const propertyInitial = propertyName.trim()[0]?.toUpperCase() || "R";
  const propertyLocation = property?.location || "Udaipur, Rajasthan";
  const propertyGstin = property?.gstNumber || "08AABCR1234F1Z5";

  return (
    <div className="space-y-4 text-xs text-[#181e1b]">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e8e6e0] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#1b4332] font-serif text-base font-semibold italic text-white">
            {propertyInitial}
          </span>
          <div>
            <p className="text-sm font-semibold text-[#181e1b]">
              {propertyName}
            </p>
            <p className="text-[11px] text-[#7c837e]">
              {propertyLocation} · GSTIN {propertyGstin}
            </p>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <span className="rounded-md bg-[#faf9f6] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#5a635e] border border-[#eceae3]">
            {invoice.type === "Restaurant"
              ? "Restaurant Tax Bill"
              : "Room Folio Invoice"}
          </span>
          <p className="mt-1 font-mono text-sm font-semibold text-[#181e1b]">
            {invoice.id}
          </p>
          <p className="text-[11px] text-[#7c837e]">
            {invoice.date} · {invoice.time}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#eceae3] bg-[#faf9f6] p-3.5 sm:grid-cols-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#8a908c]">
            Billed To
          </p>
          <p className="mt-0.5 font-semibold text-[#181e1b]">
            {invoice.customerName}
          </p>
          <p className="text-[11px] text-[#5a635e]">{invoice.reference}</p>
          <p className="text-[11px] text-[#7c837e]">{invoice.zone}</p>
        </div>
        <div className="sm:text-right">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#8a908c]">
            Payment Details
          </p>
          <p className="mt-0.5 font-medium text-[#181e1b]">
            {invoice.paymentMethod}
          </p>
          <p className="font-mono text-[11px] text-[#7c837e]">
            Ref: {invoice.paymentRef}
          </p>
          <span
            className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
              invoice.status === "Paid"
                ? "bg-[#eaf1ec] text-[#1b4332]"
                : "bg-[#fcece8] text-[#b9503a]"
            }`}
          >
            {invoice.status}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[#eceae3]">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="border-b border-[#eceae3] bg-[#faf9f6] font-mono text-[10px] uppercase tracking-wider text-[#8a908c]">
            <tr>
              <th className="px-3 py-2 font-medium">Particulars</th>
              <th className="px-3 py-2 text-right font-medium">Qty</th>
              <th className="px-3 py-2 text-right font-medium">Rate</th>
              <th className="px-3 py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f0eee8]">
            {invoice.items.map((item, idx) => (
              <tr key={`${item.name}-${idx}`}>
                <td className="px-3 py-2.5 font-medium text-[#181e1b]">
                  {item.name}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-[#5a635e]">
                  {item.qty}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-[#5a635e]">
                  {formatInr(item.rate)}
                </td>
                <td className="px-3 py-2.5 text-right font-medium tabular-nums text-[#181e1b]">
                  {formatInr(item.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="ml-auto max-w-xs space-y-1.5 border-t border-[#eceae3] pt-3">
        <div className="flex items-center justify-between text-[#5a635e]">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatInr(invoice.subtotal)}</span>
        </div>
        <div className="flex items-center justify-between text-[#5a635e]">
          <span>{invoice.taxLabel}</span>
          <span className="tabular-nums">{formatInr(invoice.taxAmount)}</span>
        </div>
        <div className="flex items-center justify-between border-t border-[#e8e6e0] pt-2 text-sm font-semibold text-[#181e1b]">
          <span>Grand Total</span>
          <span className="tabular-nums">{formatInr(invoice.totalAmount)}</span>
        </div>
      </div>
    </div>
  );
}

export default function InvoiceModal({
  invoice,
  property,
  onClose,
  onTogglePaid,
}) {
  if (!invoice) return null;

  const propertyName = property?.name || "Resortia Resort";
  const propertyLocation = property?.location || "Udaipur, Rajasthan";
  const propertyGstin = property?.gstNumber || "08AABCR1234F1Z5";

  function handleDownloadText() {
    const lines = [
      `${propertyName.toUpperCase()} (${propertyLocation}) - ${invoice.type.toUpperCase()} INVOICE`,
      `GSTIN: ${propertyGstin}`,
      `Invoice No: ${invoice.id}`,
      `Date: ${invoice.date} ${invoice.time}`,
      `Guest / Ref: ${invoice.customerName} (${invoice.reference})`,
      `Payment: ${invoice.paymentMethod} (${invoice.paymentRef}) - ${invoice.status}`,
      "--------------------------------------------------",
      ...invoice.items.map(
        (i) => `${i.name} x${i.qty} @ ${formatInr(i.rate)} = ${formatInr(i.amount)}`
      ),
      "--------------------------------------------------",
      `Subtotal: ${formatInr(invoice.subtotal)}`,
      `${invoice.taxLabel}: ${formatInr(invoice.taxAmount)}`,
      `TOTAL: ${formatInr(invoice.totalAmount)}`,
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/plain;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${invoice.id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <InvoiceSheet invoice={invoice} property={property} />

      <div className="flex flex-col gap-2 border-t border-[#f0eee8] pt-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        {onTogglePaid ? (
          <Button
            variant={invoice.status === "Paid" ? "secondary" : "outline"}
            size="md"
            onClick={() => onTogglePaid(invoice.id)}
            className="w-full sm:w-auto"
          >
            <Icon name="check" className="h-3.5 w-3.5" />
            <span>
              {invoice.status === "Paid" ? "Marked Paid" : "Mark Bill Paid"}
            </span>
          </Button>
        ) : (
          <span />
        )}

        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Button
            variant="outline"
            size="md"
            onClick={handleDownloadText}
            className="w-full sm:w-auto"
          >
            <Icon name="download" className="h-3.5 w-3.5" />
            <span>Download</span>
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={() => window.print()}
            className="w-full sm:w-auto"
          >
            <Icon name="printer" className="h-3.5 w-3.5" />
            <span>Print / PDF</span>
          </Button>
        </div>
      </div>

      {onClose ? (
        <div className="sm:hidden print:hidden">
          <Button variant="ghost" onClick={onClose} className="w-full">
            Close
          </Button>
        </div>
      ) : null}
    </div>
  );
}
