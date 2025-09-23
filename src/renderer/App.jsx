import React, { useState, useEffect } from "react";
import {
  createBrowserRouter,
  RouterProvider,
  Navigate,
} from "react-router-dom";
import { Box, CircularProgress } from "@mui/material";

// Import components (to be created)
import ActivationScreen from "./components/ActivationScreen";
import FirstUserCreationScreen from "./components/FirstUserCreationScreen";
import LoginScreen from "./components/LoginScreen";
import MainLayout from "./components/Layout/MainLayout";
import Dashboard from "./components/Dashboard/Dashboard";
import POS from "./components/POS/POS";
import Categories from "./components/Categories/Categories";
import Items from "./components/Items/Items";
import Orders from "./components/Orders/Orders";
import Reports from "./components/Reports/Reports";
import Users from "./components/Users/Users";
import Settings from "./components/Settings/Settings";
import Welcome from "./components/Welcome";

function App() {
  const [isActivated, setIsActivated] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [needsFirstUser, setNeedsFirstUser] = useState(false);

  useEffect(() => {
    checkActivationStatus();
  }, []);

  const checkActivationStatus = async () => {
    try {
      // Check if app is activated
      // const activated = localStorage.getItem("app_activated") === "true";

      const isActivated = await window.electronAPI.checkActivation();
      console.log(
        "Activation status from main process:",
        JSON.stringify(isActivated)
      );

      if (isActivated && isActivated?.data) {
        setIsActivated(isActivated.data);
      }

      // If activated, check if we need to create the first user
      if (isActivated?.data) {
        const usersResult = await window.electronAPI.getUsers();
        if (usersResult.success && usersResult.data.length === 0) {
          setNeedsFirstUser(true);
        }
      }

      // Check if user is logged in
      const savedUser = localStorage.getItem("current_user");
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
    } catch (error) {
      console.error("Error checking activation:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleActivation = () => {
    setIsActivated(true);
    localStorage.setItem("app_activated", "true");
    // After activation, check if we need to create first user
    checkActivationStatus();
  };

  const handleFirstUserCreated = (userData) => {
    setNeedsFirstUser(false);
    setUser(userData);
    localStorage.setItem("current_user", JSON.stringify(userData));
  };

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem("current_user", JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("current_user");
  };

  if (loading) {
    console.log("App loading...");
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        height="100vh"
      >
        <CircularProgress />
      </Box>
    );
  }

  if (!isActivated) {
    console.log("App not activated");
    return <ActivationScreen onActivation={handleActivation} />;
  }

  if (needsFirstUser) {
    console.log("Needs first user");
    return <FirstUserCreationScreen onUserCreated={handleFirstUserCreated} />;
  }

  if (!user) {
    console.log("No user logged in");
    return <LoginScreen onLogin={handleLogin} />;
  }

  console.log("Rendering MainLayout and flat routes", { user });

  // Define routes as objects for createBrowserRouter
  const routes = [
    {
      path: "/",
      element: <MainLayout user={user} onLogout={handleLogout} />,
      children: [
        { index: true, element: <Navigate to="/dashboard" replace /> },
        { path: "dashboard", element: <Dashboard /> },
        { path: "pos", element: <POS user={user} /> },
        { path: "categories", element: <Categories /> },
        { path: "items", element: <Items /> },
        { path: "orders", element: <Orders /> },
        { path: "reports", element: <Reports /> },
        ...(user.role === "admin"
          ? [
              { path: "users", element: <Users /> },
              { path: "settings", element: <Settings /> },
            ]
          : []),
        {
          path: "*",
          element: <Welcome />,
        },
      ],
    },
  ];

  const router = createBrowserRouter(routes);

  return <RouterProvider router={router} />;
}

export default App;
