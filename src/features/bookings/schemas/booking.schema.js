import {
  bookingFormSchema,
  validateWithYupSync,
} from "@/lib/validation/schemas";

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
  const result = validateWithYupSync(bookingFormSchema, {
    ...payload,
    roomNumber: payload.roomNumber || payload.roomId || "104",
  });
  return {
    valid: result.valid,
    errors: result.errors,
    firstMessage: result.firstMessage,
  };
}
