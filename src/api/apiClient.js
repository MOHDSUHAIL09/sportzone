import axios from "axios";

let memoryToken = null;

// Set authenticated server token
export function setMemoryToken(token) {
  memoryToken = token || null;
}

// Clear token on logout
export function clearMemoryToken() {
  memoryToken = null;
}

// API error handler
export function getApiErrorMessage(
  error,
  fallback = "Something went wrong."
) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
}

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 30000,

  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// API headers
apiClient.defaults.headers.common["X-LoginKey"] =
  import.meta.env.VITE_URL_LOGINKEY;

apiClient.defaults.headers.common["X-MSPassword"] =
  import.meta.env.VITE_MS_PASSWORD;

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    if (memoryToken) {
      config.headers.Authorization =
        `Bearer ${memoryToken}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => response,

  (error) => {
    const status = error.response?.status;

    if (status === 401) {
      console.warn(
        "Unauthorized API request:",
        error.config?.url
      );
    }

    if (status === 403) {
      console.warn("Access denied.");
    }

    if (!error.response) {
      console.warn("Network connection error.");
    }

    return Promise.reject(error);
  }
);

export default apiClient;