export const CALENDAR_TODAY_ISO = "2026-11-29";
export const CALENDAR_DEFAULT_START_ISO = "2026-11-27";

export function addDaysIso(isoDate, deltaDays) {
  const base = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(base.getTime())) return isoDate;
  base.setUTCDate(base.getUTCDate() + deltaDays);
  return base.toISOString().slice(0, 10);
}

export function buildDateColumns(startIso, count = 14) {
  return Array.from({ length: count }, (_, idx) => {
    const iso = addDaysIso(startIso, idx);
    const date = new Date(`${iso}T00:00:00Z`);
    const dayOfWeek = date.getUTCDay();
    return {
      iso,
      dayName: date.toLocaleDateString("en-US", {
        weekday: "short",
        timeZone: "UTC",
      }),
      dayNum: date.toLocaleDateString("en-US", {
        day: "2-digit",
        timeZone: "UTC",
      }),
      monthShort: date.toLocaleDateString("en-US", {
        month: "short",
        timeZone: "UTC",
      }),
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
      isToday: iso === CALENDAR_TODAY_ISO,
    };
  });
}

export function formatDayLabel(isoDate) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "2-digit",
    timeZone: "UTC",
  });
}

export function isBookingActive(booking) {
  return (
    booking &&
    booking.status !== "Cancelled" &&
    booking.status !== "Checked Out"
  );
}

export function doesBookingCoverDate(booking, dateIso) {
  if (!isBookingActive(booking)) return false;
  if (!booking.checkInDate) return false;
  if (!booking.checkOutDate || booking.checkOutDate <= booking.checkInDate) {
    return booking.checkInDate === dateIso;
  }
  return dateIso >= booking.checkInDate && dateIso < booking.checkOutDate;
}

export function bookingMatchesUnit(booking, unit, category) {
  if (!booking || !unit) return false;
  if (booking.unitId && booking.unitId === unit.id) return true;
  if (String(booking.roomNumber) !== String(unit.roomNumber)) return false;

  const bCat = (booking.roomCategory || "").toLowerCase().trim();
  if (!bCat) return true;
  const cName = (category?.name || "").toLowerCase().trim();
  const cPlural = (category?.pluralName || "").toLowerCase().trim();
  return (
    bCat === cName ||
    bCat === cPlural ||
    cName.includes(bCat) ||
    bCat.includes(cName)
  );
}
