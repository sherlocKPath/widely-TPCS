import axios from "axios";

const getBaseURL = () => {
  if (typeof window !== "undefined") {
    return `http://${window.location.hostname}:5002/api`;
  }
  return "http://192.168.1.63:5002/swagger/index.html";
};

const api = axios.create({
  baseURL: getBaseURL(),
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
      // Don't redirect if already on signin page or if this is the login request
      const isLoginRequest = error.config?.url?.includes("/auth/login");
      if (!isLoginRequest && !window.location.pathname.includes("/signin")) {
        localStorage.removeItem("tpcs-token");
        document.cookie = "tpcs-auth=; path=/; max-age=0";
        window.location.href = "/signin";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
