"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/ToastProvider";
import {
  roomUnitIcalSchema,
  validateWithYupSync,
} from "@/lib/validation/schemas";

const UNIT_STATUS_OPTIONS = ["Available", "Occupied", "Reserved", "Maintenance"];

function RoomIcalFormBody({ unit, onSave, onCopyExport, onCancel }) {
  const toast = useToast();
  const [roomNumber, setRoomNumber] = useState(unit.roomNumber || "");
  const [status, setStatus] = useState(unit.status || "Available");
  const [bookingCom, setBookingCom] = useState(unit.icalFeeds?.bookingCom || "");
  const [airbnb, setAirbnb] = useState(unit.icalFeeds?.airbnb || "");
  const [makemytrip, setMakemytrip] = useState(unit.icalFeeds?.makemytrip || "");
  const [errors, setErrors] = useState({});

  function handleSubmit(event) {
    event.preventDefault();
    const validation = validateWithYupSync(roomUnitIcalSchema, {
      bookingCom,
      airbnb,
      makemytrip,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      toast.error("Invalid iCal URL", validation.firstMessage);
      return;
    }

    setErrors({});
    onSave(unit.id, {
      roomNumber: roomNumber.trim() || unit.roomNumber,
      status,
      icalFeeds: {
        bookingCom: validation.value.bookingCom || "",
        airbnb: validation.value.airbnb || "",
        makemytrip: validation.value.makemytrip || "",
      },
      lastIcalSyncAt: "Synced just now",
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-lg border border-[#cfe0d5] bg-[#eaf1ec]/60 p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#1b4332]">
              CRM Master Outbound .ics (Paste into OTAs)
            </p>
            <p className="text-[11px] text-[#3f6452]">
              Combines Walk-ins + Booking.com + Airbnb + MMT for this physical room (RESORTIA-* UID guarded).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onCopyExport?.(unit)}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md bg-[#1b4332] px-2.5 text-[11px] font-medium text-white hover:bg-[#143527] touch-manipulation"
          >
            <Icon name="copy" className="h-3 w-3" />
            <span>Copy URL</span>
          </button>
        </div>
        <p className="break-all rounded-md border border-[#cfe0d5] bg-white px-2.5 py-2 font-mono text-[11px] text-[#181e1b]">
          {unit.exportIcalUrl}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input
          id="unit-room-number"
          label="Physical Room #"
          value={roomNumber}
          onChange={(e) => setRoomNumber(e.target.value)}
          className="!text-base sm:!text-sm"
        />
        <Select
          id="unit-status"
          label="Unit Status"
          options={UNIT_STATUS_OPTIONS}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        />
      </div>

      <div className="rounded-lg border border-[#eceae3] bg-[#faf9f6] p-3.5 space-y-3">
        <div>
          <p className="text-xs font-semibold text-[#181e1b]">
            Inbound OTA Export Links (.ics)
          </p>
          <p className="text-[11px] text-[#7c837e]">
            Paste once per room (list each room 1-to-1 in Homes/Villas mode). Failed/empty fetches never wipe existing bookings.
          </p>
        </div>

        <Input
          id="ical-bookingcom"
          label="Booking.com Export .ics URL"
          placeholder="https://admin.booking.com/.../ical.ics"
          value={bookingCom}
          onChange={(e) => {
            setBookingCom(e.target.value);
            if (errors.bookingCom) setErrors((p) => ({ ...p, bookingCom: undefined }));
          }}
          error={errors.bookingCom}
          className="!text-base sm:!text-xs font-mono"
        />
        <Input
          id="ical-airbnb"
          label="Airbnb Export .ics URL"
          placeholder="https://www.airbnb.com/calendar/ical/..."
          value={airbnb}
          onChange={(e) => {
            setAirbnb(e.target.value);
            if (errors.airbnb) setErrors((p) => ({ ...p, airbnb: undefined }));
          }}
          error={errors.airbnb}
          className="!text-base sm:!text-xs font-mono"
        />
        <Input
          id="ical-mmt"
          label="MakeMyTrip / Goibibo .ics URL (Optional)"
          placeholder="https://in.go-mmt.com/.../calendar.ics"
          value={makemytrip}
          onChange={(e) => {
            setMakemytrip(e.target.value);
            if (errors.makemytrip) setErrors((p) => ({ ...p, makemytrip: undefined }));
          }}
          error={errors.makemytrip}
          className="!text-base sm:!text-xs font-mono"
        />
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-[#f0eee8] pt-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" size="md" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" size="md">
          <Icon name="refresh" className="h-3.5 w-3.5" />
          <span>Save &amp; Sync Feeds</span>
        </Button>
      </div>
    </form>
  );
}

export default function RoomIcalModal({
  isOpen,
  roomCategory = null,
  unit = null,
  onClose,
  onSave,
  onCopyExport,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        unit ? `${unit.label} · 2-Way iCal Sync` : "Room iCal Feed Settings"
      }
      subtitle={
        roomCategory
          ? `${roomCategory.name} (${roomCategory.rate}) · 1-to-1 calendar bridge`
          : ""
      }
    >
      {isOpen && unit ? (
        <RoomIcalFormBody
          key={unit.id}
          unit={unit}
          onSave={onSave}
          onCopyExport={onCopyExport}
          onCancel={onClose}
        />
      ) : null}
    </Modal>
  );
}
