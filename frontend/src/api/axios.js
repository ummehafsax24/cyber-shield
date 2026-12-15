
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

// Automatically attach JWT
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

    if (status === 401) {
      localStorage.removeItem("token");

      if (
        !["/", "/login", "/register", "/forgot-password"].includes(
          window.location.pathname
        )
      ) {
        window.location.href = "/login";
      }
    }

    if (status === 403) {
      error.message = "Access denied!";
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
