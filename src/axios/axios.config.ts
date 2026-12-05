import axios from "axios";

import { getAccessToken, clearAuthData } from "../utils/session-storage";

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",

  headers: {
    "Content-Type": "application/json",
  },

  timeout: 10000,
});

// Request Interceptor
axiosInstance.interceptors.request.use(
  (config) => {
    const token = getAccessToken();

    if (token && config.url !== "/auth/login") {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response Interceptor
axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401 && error.config?.url !== "/auth/login") {
      const token = getAccessToken();
      const requestToken = error.config?.headers?.Authorization;

      if (token && requestToken === `Bearer ${token}`) {
        clearAuthData();

        if (window.location.pathname !== "/login") {
          window.location.replace("/login");
        }
      }
    }

    return Promise.reject(error);
  },
);

export default axiosInstance;
