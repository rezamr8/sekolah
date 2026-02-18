import axios from "axios";

export const api = axios.create({
    baseURL: "http://localhost:3000",
    withCredentials: true, // Important for auth cookies if we use them
});

// Response Interceptor for handling errors globally
api.interceptors.response.use(
    (response) => response,
    (error) => {
        // Handle common errors like 401 Unauthorized
        if (error.response?.status === 401) {
            // Redirect to login or handle logout
            console.warn("Unauthorized access");
        }
        return Promise.reject(error);
    }
);
