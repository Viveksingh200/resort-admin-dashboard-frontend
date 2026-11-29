export const BOOKING_STATUS_DOTS = {
  Confirmed: {
    pill: "bg-[#f3f5f2] text-[#3d4742]",
    dot: "bg-[#4d6b59]",
  },
  "Checked in": {
    pill: "bg-[#eaf1ec] text-[#1b4332]",
    dot: "bg-[#1b4332]",
  },
  "Checked In": {
    pill: "bg-[#eaf1ec] text-[#1b4332]",
    dot: "bg-[#1b4332]",
  },
  Arriving: {
    pill: "bg-[#f4ece4] text-[#9d6b43]",
    dot: "bg-[#b68964]",
  },
  Pending: {
    pill: "bg-[#fcece8] text-[#b9503a]",
    dot: "bg-[#b9503a]",
  },
  "Checked Out": {
    pill: "bg-[#f2f1ec] text-[#5a635e]",
    dot: "bg-[#8a908c]",
  },
};

export function getBookingStatusTokens(status) {
  return (
    BOOKING_STATUS_DOTS[status] || {
      pill: "bg-[#f2f1ec] text-[#5a635e]",
      dot: "bg-[#8a908c]",
    }
  );
}
