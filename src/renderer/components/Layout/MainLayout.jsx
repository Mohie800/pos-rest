import React, { useState, useEffect } from "react";
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  Typography,
  Divider,
  IconButton,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Menu,
  MenuItem,
  Badge,
  Tooltip,
} from "@mui/material";
import {
  Menu as MenuIcon,
  Dashboard,
  PointOfSale,
  Category,
  Restaurant,
  Receipt,
  Assessment,
  People,
  Settings,
  AccountCircle,
  Logout,
  NotificationsNone,
} from "@mui/icons-material";
import { useNavigate, useLocation } from "react-router-dom";

const drawerWidth = 280;

function MainLayout({ children, user, onLogout }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [restaurantName, setRestaurantName] = useState("مطعم الأصالة");
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Load restaurant name from settings
    const loadRestaurantName = async () => {
      try {
        if (window.electronAPI && window.electronAPI.getSettings) {
          const result = await window.electronAPI.getSettings();
          if (result.success && result.data.restaurant_name) {
            setRestaurantName(result.data.restaurant_name);
          }
        }
      } catch (error) {
        console.error("Error loading restaurant name:", error);
        // Keep default name if loading fails
      }
    };

    loadRestaurantName();
  }, []);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    handleProfileMenuClose();
    onLogout();
  };

  const menuItems = [
    {
      text: "لوحة التحكم",
      icon: <Dashboard />,
      path: "/dashboard",
      roles: ["admin", "cashier"],
    },
    {
      text: "نقطة البيع",
      icon: <PointOfSale />,
      path: "/pos",
      roles: ["admin", "cashier"],
    },
    {
      text: "الفئات",
      icon: <Category />,
      path: "/categories",
      roles: ["admin", "cashier"],
    },
    {
      text: "الأصناف",
      icon: <Restaurant />,
      path: "/items",
      roles: ["admin", "cashier"],
    },
    {
      text: "الطلبات",
      icon: <Receipt />,
      path: "/orders",
      roles: ["admin", "cashier"],
    },
    {
      text: "التقارير",
      icon: <Assessment />,
      path: "/reports",
      roles: ["admin", "cashier"],
    },
    {
      text: "المستخدمون",
      icon: <People />,
      path: "/users",
      roles: ["admin"],
    },
    {
      text: "الإعدادات",
      icon: <Settings />,
      path: "/settings",
      roles: ["admin"],
    },
  ];

  const filteredMenuItems = menuItems.filter((item) =>
    item.roles.includes(user?.role)
  );

  const isActive = (path) => location.pathname === path;

  const drawer = (
    <div dir="rtl">
      <Toolbar>
        <Box sx={{ display: "flex", alignItems: "center", width: "100%" }}>
          <Avatar sx={{ bgcolor: "primary.main", ml: 2 }}>
            <Restaurant />
          </Avatar>
          <Box sx={{ ml: 2 }}>
            <Typography variant="h6" noWrap>
              {restaurantName}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              نظام بيريست لنقاط البيع
            </Typography>
          </Box>
        </Box>
      </Toolbar>
      <Divider />
      <List>
        {filteredMenuItems.map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              selected={isActive(item.path)}
              onClick={() => {
                navigate(item.path);
                setMobileOpen(false);
              }}
              sx={{
                "&.Mui-selected": {
                  backgroundColor: "primary.light",
                  "&:hover": {
                    backgroundColor: "primary.light",
                  },
                },
              }}
            >
              <ListItemIcon
                sx={{
                  color: isActive(item.path) ? "white" : "inherit",
                }}
              >
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.text}
                sx={{
                  "& .MuiListItemText-primary": {
                    fontWeight: isActive(item.path) ? "bold" : "normal",
                    color: isActive(item.path) ? "white" : "inherit",
                  },
                }}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
      <Divider />
      <Box sx={{ p: 2, mt: "auto" }}>
        <Typography variant="caption" color="text.secondary">
          المستخدم: {user?.fullName}
        </Typography>
        <br />
        <Typography variant="caption" color="text.secondary">
          الدور: {user?.role === "admin" ? "مدير" : "كاشير"}
        </Typography>
      </Box>
    </div>
  );

  return (
    <Box sx={{ display: "flex", direction: "rtl" }}>
      <AppBar
        position="fixed"
        sx={{
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          zIndex: (theme) => theme.zIndex.drawer + 1,
        }}
        elevation={0}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: "none" } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            {filteredMenuItems.find((item) => isActive(item.path))?.text ||
              "نظام نقاط البيع"}
          </Typography>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Tooltip title="الملف الشخصي">
              <IconButton
                size="large"
                edge="end"
                aria-label="account of current user"
                aria-controls="primary-search-account-menu"
                aria-haspopup="true"
                onClick={handleProfileMenuOpen}
                color="inherit"
              >
                <AccountCircle />
              </IconButton>
            </Tooltip>
          </Box>
        </Toolbar>
      </AppBar>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleProfileMenuClose}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
      >
        <MenuItem onClick={handleLogout}>
          <ListItemIcon>
            <Logout fontSize="small" />
          </ListItemIcon>
          تسجيل الخروج
        </MenuItem>
      </Menu>

      <Box
        component="nav"
        sx={{
          width: { sm: drawerWidth },
          flexShrink: { sm: 0 },
          order: { sm: 2 }, // Place drawer after main content in RTL
        }}
        aria-label="mailbox folders"
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: "block", sm: "none" },
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: drawerWidth,
            },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: "none", sm: "block" },
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: `${drawerWidth}px`,
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          padding: 2,
          marginTop: { xs: "56px", sm: "64px" }, // Account for AppBar height
          order: { sm: 1 }, // Place main content before drawer in RTL
          direction: "rtl",
        }}
      >
        <div dir="rtl">{children}</div>
      </Box>
    </Box>
  );
}

export default MainLayout;
