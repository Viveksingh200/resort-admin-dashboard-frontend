import { bookingRepository } from "../repositories/booking.repository";

export const bookingService = {
  getBookings(filters) {
    return bookingRepository.findAll(filters);
  },

  getBookingById(id) {
    return bookingRepository.findById(id);
  },

  createBooking(data) {
    return bookingRepository.create(data);
  },

  updateBooking(id, data) {
    return bookingRepository.update(id, data);
  },

  deleteBooking(id) {
    return bookingRepository.remove(id);
  },
};
