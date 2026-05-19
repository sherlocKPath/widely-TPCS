import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("tpcs-token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      const isLoginRequest = error.config?.url?.includes("/auth/login");
      if (!isLoginRequest && !window.location.pathname.includes("/signin")) {
        const message = error.response?.data?.message;
        const isSessionRevoked = message === "session_revoked";

        localStorage.removeItem("tpcs-token");
        document.cookie = "tpcs-auth=; path=/; max-age=0";

        if (isSessionRevoked) {
          alert("บัญชีของคุณถูกเข้าใช้งานจากอุปกรณ์อื่น");
        }

        window.location.href = "/signin";
      }
    }
    return Promise.reject(error);
  }
);

export default api;


