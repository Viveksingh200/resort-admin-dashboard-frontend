"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { useToast } from "@/components/ui/ToastProvider";
import {
  syncConfigFormSchema,
  validateWithYupSync,
} from "@/lib/validation/schemas";
import PropertyFormModal from "@/features/properties/components/PropertyFormModal";
import { useProperties } from "@/features/properties/hooks/useProperties";
import {
  DEFAULT_CHANNEL_COMMISSIONS,
  SYNC_MODES,
  createDefaultSyncConfig,
} from "@/constants/properties-data";

function SyncSettingsCard({ property, onSaveConfig }) {
  const toast = useToast();
  const defaultSync = createDefaultSyncConfig(property.shortName, property.id);
  const initialSync = { ...defaultSync, ...(property.syncConfig || {}) };
  const initialCommissions = {
    ...DEFAULT_CHANNEL_COMMISSIONS,
    ...(property.channelCommissions || {}),
  };

  const [syncMode, setSyncMode] = useState(initialSync.syncMode);
  const [inboundEmail, setInboundEmail] = useState(
    initialSync.inboundForwardEmail
  );
  const [filterVerified, setFilterVerified] = useState(
    Boolean(initialSync.forwardingEmailVerified)
  );
  const [holdLastRoomBuffer, setHoldLastRoomBuffer] = useState(
    Boolean(initialSync.holdLastRoomBuffer)
  );
  const [commissions, setCommissions] = useState({
    "Booking.com": String(initialCommissions["Booking.com"] ?? 15),
    MakeMyTrip: String(initialCommissions.MakeMyTrip ?? 18),
    Airbnb: String(initialCommissions.Airbnb ?? 3),
    Agoda: String(initialCommissions.Agoda ?? 15),
  });
  const [notice, setNotice] = useState("");
  const [emailError, setEmailError] = useState("");

  function showNotice(text) {
    setNotice(text);
    setTimeout(() => {
      setNotice((prev) => (prev === text ? "" : prev));
    }, 2400);
  }

  function handleCopyForwardAddress() {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(inboundEmail).catch(() => {});
    }
    showNotice("Copied dedicated OTA forwarding email");
    toast.success("Copied OTA email", inboundEmail);
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validation = validateWithYupSync(syncConfigFormSchema, {
      inboundForwardEmail: inboundEmail,
      icalPollIntervalMin: Number(initialSync.icalPollIntervalMin || 15),
    });
    if (!validation.valid) {
      setEmailError(validation.errors.inboundForwardEmail || validation.firstMessage);
      toast.error("Invalid sync settings", validation.firstMessage);
      return;
    }
    setEmailError("");
    onSaveConfig({
      syncConfig: {
        ...initialSync,
        syncMode,
        inboundForwardEmail: validation.value.inboundForwardEmail,
        forwardingEmailVerified: filterVerified,
        holdLastRoomBuffer,
        lastSyncAt: "Saved just now",
      },
      channelCommissions: {
        ...DEFAULT_CHANNEL_COMMISSIONS,
        "Booking.com": Math.max(0, Math.min(50, Number(commissions["Booking.com"]) || 0)),
        MakeMyTrip: Math.max(0, Math.min(50, Number(commissions.MakeMyTrip) || 0)),
        Airbnb: Math.max(0, Math.min(50, Number(commissions.Airbnb) || 0)),
        Agoda: Math.max(0, Math.min(50, Number(commissions.Agoda) || 0)),
      },
    });
    showNotice("Saved OTA sync & commission rules");
    toast.success("Settings saved", "OTA sync & commission rules updated");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#f0eee8] pb-3.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-[#181e1b]">
              Channel Sync &amp; Email Ingestion (₹0 Setup)
            </h2>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                filterVerified
                  ? "bg-[#eaf1ec] text-[#1b4332]"
                  : "bg-[#f4ece4] text-[#9d6b43]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  filterVerified ? "bg-[#1b4332]" : "bg-[#b68964]"
                }`}
              />
              {filterVerified ? "Email filter verified" : "Filter setup pending"}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#7c837e]">
            Safe, privacy-preserving OTA email forwarding + 1-to-1 iCal feeds (no OAuth 7-day expiry, no personal inbox exposure).
          </p>
        </div>

        {notice ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#1b4332] px-2.5 py-1 text-[11px] font-medium text-white">
            <Icon name="check" className="h-3 w-3 text-[#88e2b2]" />
            <span>{notice}</span>
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Select
          id="sync-mode"
          label="Channel Sync Adapter"
          options={SYNC_MODES}
          value={syncMode}
          onChange={(e) => setSyncMode(e.target.value)}
        />

        <div>
          <label
            htmlFor="inbound-forward-email"
            className="mb-1.5 block font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#6c736f]"
          >
            Dedicated OTA Forwarding Email
          </label>
          <div className="flex items-center gap-2">
            <input
              id="inbound-forward-email"
              type="email"
              value={inboundEmail}
              onChange={(e) => {
                setInboundEmail(e.target.value);
                if (emailError) setEmailError("");
              }}
              className={`min-h-11 w-full rounded-lg border bg-[#faf9f6] px-3 py-2 font-mono text-base text-[#181e1b] outline-none focus:bg-white sm:text-xs ${
                emailError
                  ? "border-[#b9503a] focus:border-[#b9503a]"
                  : "border-[#e8e6e0] focus:border-[#1b4332]"
              }`}
            />
            <button
              type="button"
              onClick={handleCopyForwardAddress}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-[#e3e0d7] bg-white px-3 text-xs font-medium text-[#181e1b] hover:bg-[#f2f0ea]"
            >
              <Icon name="copy" className="h-3.5 w-3.5" />
              <span>Copy</span>
            </button>
          </div>
          {emailError ? (
            <p className="mt-1 text-xs text-[#b9503a]">{emailError}</p>
          ) : null}
        </div>
      </div>

      <div className="rounded-lg border border-[#cfe0d5] bg-[#eaf1ec]/55 p-3.5 text-xs text-[#1b4332]">
        <p className="font-semibold">
          Recommended 3-Step Gmail Setup (Protects Owner Privacy):
        </p>
        <ol className="mt-1.5 list-inside list-decimal space-y-1 text-[11.5px] text-[#365c49]">
          <li>
            In your hotel Gmail, create a filter matching{" "}
            <span className="font-mono text-[#181e1b]">
              from:(booking.com OR airbnb.com OR makemytrip.com OR goibibo.com)
            </span>
          </li>
          <li>
            Set the filter to <strong>Forward only OTA confirmations &amp; cancellations</strong> to{" "}
            <span className="font-mono text-[#181e1b]">{inboundEmail}</span>.
          </li>
          <li>
            Manage per-room 1-to-1 .ics feeds directly on the{" "}
            <Link href="/rooms" className="font-semibold underline">
              Rooms page
            </Link>{" "}
            (last-synced: {initialSync.lastSyncAt}).
          </li>
        </ol>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-[#eceae3] bg-[#faf9f6] p-3 text-xs">
          <div>
            <span className="font-semibold text-[#181e1b]">
              Email Forwarding Verified
            </span>
            <p className="mt-0.5 text-[11px] text-[#7c837e]">
              Enable once the test forwarding email confirms active webhook parsing.
            </p>
          </div>
          <input
            type="checkbox"
            checked={filterVerified}
            onChange={(e) => setFilterVerified(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#d6d3cb] accent-[#1b4332]"
          />
        </label>

        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-[#eceae3] bg-[#faf9f6] p-3 text-xs">
          <div>
            <span className="font-semibold text-[#181e1b]">
              Hold Last 1 Room as Peak iCal Buffer
            </span>
            <p className="mt-0.5 text-[11px] text-[#7c837e]">
              Alerts staff when 1 room remains free to offset 30–120m OTA .ics pull lag.
            </p>
          </div>
          <input
            type="checkbox"
            checked={holdLastRoomBuffer}
            onChange={(e) => setHoldLastRoomBuffer(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#d6d3cb] accent-[#1b4332]"
          />
        </label>
      </div>

      <div className="rounded-lg border border-[#eceae3] bg-[#faf9f6] p-3.5 space-y-2.5">
        <div>
          <p className="text-xs font-semibold text-[#181e1b]">
            OTA Commission Rules (%) — Used for Net Bank Payouts in Account
          </p>
          <p className="text-[11px] text-[#7c837e]">
            Prevents Gross OTA booking amounts from inflating expected net bank deposits.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {["Booking.com", "MakeMyTrip", "Airbnb", "Agoda"].map((channel) => (
            <Input
              key={channel}
              id={`comm-${channel}`}
              type="number"
              min="0"
              max="50"
              step="0.5"
              label={`${channel} %`}
              value={commissions[channel]}
              onChange={(e) =>
                setCommissions((prev) => ({
                  ...prev,
                  [channel]: e.target.value,
                }))
              }
              className="!text-base sm:!text-sm"
            />
          ))}
        </div>
      </div>

      <div className="flex justify-end border-t border-[#f0eee8] pt-3">
        <Button type="submit" variant="primary" size="md">
          <Icon name="shield" className="h-3.5 w-3.5" />
          <span>Save Sync &amp; Commission Rules</span>
        </Button>
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const toast = useToast();
  const { activeProperty, updateProperty } = useProperties();

  const [isEditOpen, setIsEditOpen] = useState(false);

  function handleSaveModal(formData) {
    updateProperty(activeProperty.id, formData);
    setIsEditOpen(false);
    toast.success("Resort profile updated", formData.name || activeProperty.name);
  }

  return (
    <div className="space-y-4">
      <section className="flex flex-col gap-3 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#8a908c]">
            Configuration · Resort Profile &amp; Sync
          </span>
          <h1 className="mt-0.5 text-lg font-semibold tracking-[-0.02em] text-[#181e1b]">
            Resort Settings &amp; Channel Sync
          </h1>
          <p className="mt-0.5 text-xs text-[#7c837e]">
            Property profile, free email/.ics sync setup, and OTA commission rules.
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          onClick={() => setIsEditOpen(true)}
          className="w-full shrink-0 sm:w-auto"
        >
          <Icon name="edit" className="h-3.5 w-3.5" />
          <span>Edit resort profile</span>
        </Button>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <article className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8a908c]">
            Property
          </span>
          <p className="mt-2 text-lg font-semibold text-[#181e1b]">
            {activeProperty.name}
          </p>
          <p className="mt-1 text-xs text-[#6c736f]">
            {activeProperty.location} · {activeProperty.totalRooms} rooms
          </p>
        </article>

        <article className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8a908c]">
            Check-in / Check-out
          </span>
          <p className="mt-2 text-lg font-semibold tabular-nums text-[#181e1b]">
            {activeProperty.checkInTime} / {activeProperty.checkOutTime}
          </p>
          <p className="mt-1 text-xs text-[#6c736f]">
            Manager: {activeProperty.managerName}
          </p>
        </article>

        <article className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8a908c]">
            Currency &amp; Tax
          </span>
          <p className="mt-2 text-lg font-semibold tabular-nums text-[#181e1b]">
            INR · {activeProperty.gstRate}% GST
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#6c736f]">
            GSTIN {activeProperty.gstNumber}
          </p>
        </article>
      </section>

      <SyncSettingsCard
        key={activeProperty.id}
        property={activeProperty}
        onSaveConfig={(patch) => updateProperty(activeProperty.id, patch)}
      />

      <PropertyFormModal
        isOpen={isEditOpen}
        property={activeProperty}
        onClose={() => setIsEditOpen(false)}
        onSave={handleSaveModal}
      />
    </div>
  );
}
