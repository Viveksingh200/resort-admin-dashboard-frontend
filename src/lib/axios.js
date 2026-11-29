// Placeholder HTTP client configuration.
// Install `axios` and replace with `axios.create(...)` when configuring your API client.

const axiosInstance = {
  baseURL: process.env.NEXT_PUBLIC_API_URL || "",
};

export default axiosInstance;
