import React from "react";
import { Box, Typography, Button, Paper } from "@mui/material";
import StorefrontIcon from "@mui/icons-material/Storefront";
import { useNavigate } from "react-router-dom";

export default function Welcome() {
  const navigate = useNavigate();
  return (
    <Box
      sx={{
        minHeight: "80vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: "#f5f6fa",
      }}
    >
      <Paper
        elevation={6}
        sx={{
          p: 5,
          borderRadius: 4,
          maxWidth: 420,
          textAlign: "center",
          boxShadow: "0 8px 32px rgba(44, 62, 80, 0.12)",
        }}
      >
        <Box sx={{ mb: 2 }}>
          <StorefrontIcon sx={{ fontSize: 64, color: "primary.main" }} />
        </Box>
        <Typography
          variant="h4"
          sx={{ fontWeight: "bold", mb: 2, color: "primary.main" }}
        >
          مرحباً بك في نظام نقاط البيع
        </Typography>
        <Typography variant="body1" sx={{ mb: 3, color: "text.secondary" }}>
          نظام متكامل لإدارة المبيعات، الطلبات، الأصناف، الفئات والمستخدمين
          بسهولة وفعالية.
        </Typography>
        <Button
          variant="contained"
          size="large"
          sx={{ borderRadius: 2, fontWeight: "bold", px: 4 }}
          onClick={() => navigate("/pos")}
        >
          ابدأ الآن
        </Button>
      </Paper>
    </Box>
  );
}
