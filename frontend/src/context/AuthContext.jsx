/* eslint-disable react-refresh/only-export-components */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../api/axios";
import toast from "react-hot-toast";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Get logged-in user's profile
  const getProfile = useCallback(async () => {
    try {
      const response = await api.get("/users/profile");

      const userData = response.data.user || response.data;

      setUser(userData);

      return userData;
    } catch (error) {
      console.error(
        "Get Profile Error:",
        error.response?.data || error.message
      );

      setUser(null);

      localStorage.removeItem("token");

      return null;
    }
  }, []);

  // Register user
  const register = async (userData) => {
    try {
      const response = await api.post("/auth/register", userData);

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
  console.log("STATUS:", error.response?.status);
  console.log("ERROR DATA:", error.response?.data);
  console.log("ERROR MESSAGE:", error.message);

  toast.error(
    error.response?.data?.message ||
    "Registration failed. Please try again."
  );
}
  };

  // Login user
  const login = async (credentials) => {
    try {
      const response = await api.post("/auth/login", credentials);

      const token =
        response.data.token ||
        response.data.accessToken;

      if (!token) {
        throw new Error("Authentication token not found.");
      }

      localStorage.setItem("token", token);

      const profile = await getProfile();

      if (!profile) {
        throw new Error("Unable to load user profile.");
      }

      return {
        success: true,
        data: response.data,
        user: profile,
      };
    } catch (error) {
      console.error(
        "Login Error:",
        error.response?.data || error.message
      );

      localStorage.removeItem("token");
      setUser(null);

      return {
        success: false,
        message:
          error.response?.data?.message ||
          error.message ||
          "Login failed. Please try again.",
      };
    }
  };

  // Logout user
  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  // Check authentication when app loads
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("token");

      if (token) {
        await getProfile();
      }

      setLoading(false);
    };

    checkAuth();
  }, [getProfile]);

  const contextValue = {
    user,
    setUser,
    loading,
    register,
    login,
    logout,
    getProfile,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used within an AuthProvider"
    );
  }

  return context;
};

export default AuthProvider;
