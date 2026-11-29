import { apiClient } from "@/lib/api-client";

const BASE_PATH = "/bookings";

export const bookingRepository = {
  findAll(params) {
    const query = params ? `?${new URLSearchParams(params).toString()}` : "";
    return apiClient.get(`${BASE_PATH}${query}`);
  },

  findById(id) {
    return apiClient.get(`${BASE_PATH}/${id}`);
  },

  create(payload) {
    return apiClient.post(BASE_PATH, payload);
  },

  update(id, payload) {
    return apiClient.put(`${BASE_PATH}/${id}`, payload);
  },

  remove(id) {
    return apiClient.delete(`${BASE_PATH}/${id}`);
  },
};
