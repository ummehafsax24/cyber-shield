
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

console.log("Backend API URL:", API_URL);

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 20000,
});

// Attach JWT
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle API errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || "";

    console.error("API Error:", {
      url: requestUrl,
      status,
      response: error.response?.data,
    });

    if (status === 401) {
      // These endpoints can return 401 for invalid credentials or OTP.
      // That does not necessarily mean the login session has expired.
      const isOtpVerificationRequest =
        requestUrl.includes("/auth/2fa/enable") ||
        requestUrl.includes("/auth/2fa/disable");

      const isLoginRequest =
        requestUrl.includes("/auth/login");

      if (!isOtpVerificationRequest && !isLoginRequest) {
        localStorage.removeItem("token");

        if (window.location.pathname !== "/login") {
          window.location.href = "/login";
        }
      }
    }

    if (status === 403) {
      error.message =
        error.response?.data?.message || "Access denied!";
    }

    if (status === 429) {
      error.message = "Too many attempts. Please wait.";
    }

    if (status === 400) {
      error.message =
        error.response?.data?.message || "Invalid information.";
    }

    return Promise.reject(error);
  }
);

export default api;
