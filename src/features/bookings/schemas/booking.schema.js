export const PAYMENT_METHODS = ["Cash", "Online"];
export const PAYMENT_STATUSES = ["Paid", "Deposit Only", "Pending"];

export const bookingSchema = {
  guestName: { required: true, type: "string" },
  roomId: { required: true, type: "string" },
  checkInDate: { required: true, type: "date" },
  checkOutDate: { required: true, type: "date" },
  guestsCount: { required: true, type: "number", min: 1 },
  paymentMethod: { required: true, enum: PAYMENT_METHODS },
};

export function validateBooking(payload = {}) {
  const errors = {};

  if (!payload.guestName?.trim()) {
    errors.guestName = "Guest name is required";
  }
  if (!payload.roomId) {
    errors.roomId = "Room is required";
  }
  if (!payload.checkInDate) {
    errors.checkInDate = "Check-in date is required";
  }
  if (!payload.checkOutDate) {
    errors.checkOutDate = "Check-out date is required";
  }
  if (
    payload.checkInDate &&
    payload.checkOutDate &&
    payload.checkOutDate < payload.checkInDate
  ) {
    errors.checkOutDate = "Check-out must be on or after check-in";
  }
  if (!PAYMENT_METHODS.includes(payload.paymentMethod)) {
    errors.paymentMethod = "Select Cash or Online payment";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
