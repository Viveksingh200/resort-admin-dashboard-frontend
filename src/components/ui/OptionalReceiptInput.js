"use client";

import { useRef } from "react";
import { Icon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/ToastProvider";

const MAX_INLINE_BYTES = 400 * 1024;

export default function OptionalReceiptInput({
  receiptUrl = "",
  receiptName = "",
  onChange,
  error = "",
}) {
  const fileInputRef = useRef(null);
  const toast = useToast();

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_INLINE_BYTES) {
      toast.error(
        "Receipt image too large",
        "Keep uploads under 400 KB for now, or paste a Google Drive / Cloudinary URL."
      );
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      onChange?.({
        receiptUrl: typeof reader.result === "string" ? reader.result : "",
        receiptName: file.name,
      });
      toast.success("Receipt attached", file.name);
    };
    reader.readAsDataURL(file);
  }

  function clearReceipt() {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onChange?.({ receiptUrl: "", receiptName: "" });
  }

  const isInlineData = receiptUrl.startsWith("data:");

  return (
    <div className="space-y-2 rounded-lg border border-dashed border-[#dcd9cf] bg-[#faf9f6] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#6c736f]">
            Product Receipt (Optional for now)
          </span>
          <p className="text-[11px] text-[#7c837e]">
            Attach a photo/PDF bill (up to 400 KB) or paste a storage link later.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#dcd9cf] bg-white px-2.5 text-[11px] font-medium text-[#181e1b] hover:bg-[#f2f0ea]"
          >
            <Icon name="expenses" className="h-3.5 w-3.5 text-[#1b4332]" />
            <span>{receiptUrl ? "Replace file" : "Attach file"}</span>
          </button>
          {receiptUrl ? (
            <button
              type="button"
              onClick={clearReceipt}
              className="inline-flex h-8 items-center rounded-md border border-[#f0cbc3] bg-[#fdf5f3] px-2 text-[11px] font-medium text-[#b9503a] hover:bg-[#fcece8]"
            >
              Remove
            </button>
          ) : null}
        </div>
      </div>

      {isInlineData ? (
        <div className="flex items-center justify-between rounded-md border border-[#cfe0d5] bg-[#eaf1ec]/70 px-2.5 py-1.5 text-[11px] text-[#1b4332]">
          <span className="truncate font-medium">
            Attached: {receiptName || "Bill Receipt"}
          </span>
          <span className="ml-2 shrink-0 font-mono text-[10px] uppercase">
            Ready
          </span>
        </div>
      ) : (
        <input
          type="url"
          placeholder="Optional: paste Cloudinary / S3 / Google Drive receipt URL"
          value={receiptUrl}
          onChange={(e) =>
            onChange?.({
              receiptUrl: e.target.value,
              receiptName: e.target.value ? receiptName || "Receipt Link" : "",
            })
          }
          className={`h-9 w-full rounded-md border bg-white px-3 text-xs text-[#181e1b] placeholder:text-[#8a908c] outline-none ${
            error
              ? "border-[#b9503a] focus:border-[#b9503a]"
              : "border-[#e3e0d7] focus:border-[#1b4332]"
          }`}
        />
      )}

      {error ? <p className="text-xs text-[#b9503a]">{error}</p> : null}
    </div>
  );
}
