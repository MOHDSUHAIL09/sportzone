import axios from "axios";

let memoryAccessToken = null;

export function setMemoryToken(token) {
  memoryAccessToken = token || null;
}

export function getMemoryToken() {
  return memoryAccessToken;
}

export function clearMemoryToken() {
  memoryAccessToken = null;
}

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 30000,

  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// ================= ERROR MESSAGE =================

export const getApiErrorMessage = (
  error,
  fallback = "Something went wrong."
) => {
  const message =
    error?.response?.data?.message ||
    error?.response?.data?.Message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback;

  if (Array.isArray(message)) {
    return message.join(", ");
  }

  return typeof message === "string"
    ? message
    : fallback;
};

// ================= IDEMPOTENCY KEY =================

export function generateIdempotencyKey(prefix = "op") {
  return `${prefix}-${crypto.randomUUID()}`;
}

// ================= REQUEST INTERCEPTOR =================

apiClient.interceptors.request.use(
  (config) => {
    if (memoryAccessToken && !config.headers.Authorization) {
      config.headers.Authorization =
        `Bearer ${memoryAccessToken}`;
    }

    return config;
  },

  (error) => Promise.reject(error)
);

// ================= RESPONSE INTERCEPTOR =================

apiClient.interceptors.response.use(
  (response) => response,

  (error) => {
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }

    const status = error.response?.status;

    if (status === 401) {
      console.warn("Unauthorized API request.");

    } else if (status === 403) {
      console.warn("Access denied.");

    } else if (status === 404) {
      console.error(
        "API endpoint not found:",
        error.config?.url
      );

    } else if (!error.response) {
      console.error("Network connection error:", {
        baseURL: error.config?.baseURL,
        endpoint: error.config?.url,
        message: error.message,
        code: error.code,
      });

    } else {
      console.error(getApiErrorMessage(error));
    }

    return Promise.reject(error);
  }
);

export default apiClient;