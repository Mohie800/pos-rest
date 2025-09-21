import React, { useState, useEffect } from "react";
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Paper,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  CircularProgress,
  Skeleton,
} from "@mui/material";
import {
  TrendingUp,
  ShoppingCart,
  Receipt,
  People,
  MonetizationOn,
  Today,
  AccessTime,
  Restaurant,
  Refresh,
} from "@mui/icons-material";

function Dashboard() {
  const [stats, setStats] = useState({
    todaySales: 0,
    todayOrders: 0,
    totalItems: 0,
    totalCategories: 0,
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get today's date range
      const today = new Date();
      const startOfDay = new Date(today.setHours(0, 0, 0, 0));
      const endOfDay = new Date(today.setHours(23, 59, 59, 999));

      // Load parallel data
      const [
        statsResponse,
        itemsResponse,
        categoriesResponse,
        todayOrdersResponse,
      ] = await Promise.all([
        fetch("http://localhost:3001/api/orders/stats/summary"),
        fetch("http://localhost:3001/api/items"),
        fetch("http://localhost:3001/api/categories"),
        fetch(
          `http://localhost:3001/api/orders/date/${startOfDay.toISOString()}/${endOfDay.toISOString()}`
        ),
      ]);

      // Check if responses are ok
      if (
        !statsResponse.ok ||
        !itemsResponse.ok ||
        !categoriesResponse.ok ||
        !todayOrdersResponse.ok
      ) {
        throw new Error("فشل في تحميل البيانات من الخادم");
      }

      // Parse responses
      const statsData = await statsResponse.json();
      const itemsData = await itemsResponse.json();
      const categoriesData = await categoriesResponse.json();
      const todayOrders = await todayOrdersResponse.json();

      // Update stats
      setStats({
        todaySales: statsData.todayRevenue || 0,
        todayOrders: statsData.todayOrders || 0,
        totalItems: itemsData.length || 0,
        totalCategories: categoriesData.length || 0,
      });

      // Set recent orders (last 5)
      setRecentOrders(todayOrders.slice(0, 5));
    } catch (error) {
      console.error("Error loading dashboard data:", error);
      setError("خطأ في تحميل البيانات. تأكد من تشغيل الخادم.");
      // Set default values on error
      setStats({
        todaySales: 0,
        todayOrders: 0,
        totalItems: 0,
        totalCategories: 0,
      });
      setRecentOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return `${parseFloat(amount).toFixed(2)} جنيه`;
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString("ar-EG", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("ar-EG", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const statsCards = [
    {
      title: "مبيعات اليوم",
      value: formatCurrency(stats.todaySales),
      icon: <MonetizationOn sx={{ fontSize: 40 }} />,
      color: "success.main",
      bgColor: "success.light",
    },
    {
      title: "طلبات اليوم",
      value: stats.todayOrders,
      icon: <ShoppingCart sx={{ fontSize: 40 }} />,
      color: "primary.main",
      bgColor: "primary.light",
    },
    {
      title: "إجمالي الأصناف",
      value: stats.totalItems,
      icon: <Restaurant sx={{ fontSize: 40 }} />,
      color: "warning.main",
      bgColor: "warning.light",
    },
    {
      title: "إجمالي الفئات",
      value: stats.totalCategories,
      icon: <People sx={{ fontSize: 40 }} />,
      color: "info.main",
      bgColor: "info.light",
    },
  ];

  return (
    <Box sx={{ p: 3 }}>
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        mb={3}
      >
        <Typography variant="h4">لوحة التحكم</Typography>
        <Button
          variant="outlined"
          startIcon={loading ? <CircularProgress size={20} /> : <Refresh />}
          onClick={loadDashboardData}
          disabled={loading}
        >
          تحديث
        </Button>
      </Box>

      {error && (
        <Box sx={{ mb: 3 }}>
          <Paper
            sx={{ p: 2, bgcolor: "error.light", color: "error.contrastText" }}
          >
            <Typography variant="body1" align="center">
              {error}
            </Typography>
          </Paper>
        </Box>
      )}

      <Grid container spacing={3}>
        {/* Stats Cards */}
        {statsCards.map((card, index) => (
          <Grid size={{ xs: 12, sm: 6, md: 3 }} key={index}>
            <Card>
              <CardContent>
                <Box
                  display="flex"
                  alignItems="center"
                  justifyContent="space-between"
                >
                  <Box>
                    {loading ? (
                      <>
                        <Skeleton width="80px" height="28px" />
                        <Skeleton width="120px" height="20px" />
                      </>
                    ) : (
                      <>
                        <Typography variant="h6" color={card.color}>
                          {card.value}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {card.title}
                        </Typography>
                      </>
                    )}
                  </Box>
                  <Box
                    sx={{
                      p: 1,
                      borderRadius: 2,
                      backgroundColor: card.bgColor,
                      color: card.color,
                      ml: 1,
                    }}
                  >
                    {card.icon}
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
        {/* Recent Orders */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                الطلبات الأخيرة
              </Typography>
              {loading ? (
                <Box>
                  {[1, 2, 3].map((item) => (
                    <Box key={item} sx={{ mb: 2 }}>
                      <Skeleton width="100%" height="20px" />
                      <Skeleton width="60%" height="16px" />
                      <Skeleton width="40%" height="16px" />
                    </Box>
                  ))}
                </Box>
              ) : recentOrders.length === 0 ? (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  align="center"
                  sx={{ py: 3 }}
                >
                  لا توجد طلبات اليوم
                </Typography>
              ) : (
                <List>
                  {recentOrders.map((order, index) => (
                    <React.Fragment key={order.id}>
                      <ListItem>
                        <ListItemIcon>
                          <Receipt />
                        </ListItemIcon>
                        <ListItemText
                          primary={`طلب رقم: ${order.orderNumber}`}
                          secondary={
                            <Box>
                              <Typography variant="body2">
                                المبلغ: {formatCurrency(order.totalAmount)}
                              </Typography>
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                الوقت: {formatTime(order.createdAt)}
                              </Typography>
                            </Box>
                          }
                        />
                        <Chip
                          label={
                            order.paymentMethod === "cash" ? "كاش" : "بنكك"
                          }
                          size="small"
                          color={
                            order.paymentMethod === "cash"
                              ? "success"
                              : "primary"
                          }
                        />
                      </ListItem>
                      {index < recentOrders.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
        {/* Quick Actions */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                إجراءات سريعة
              </Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12 }}>
                  <Button
                    fullWidth
                    variant="contained"
                    size="large"
                    startIcon={<ShoppingCart />}
                    href="/pos"
                    sx={{ mb: 2 }}
                  >
                    فتح نقطة البيع
                  </Button>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<Receipt />}
                    href="/orders"
                  >
                    الطلبات
                  </Button>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<TrendingUp />}
                    href="/reports"
                  >
                    التقارير
                  </Button>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<Restaurant />}
                    href="/items"
                  >
                    الأصناف
                  </Button>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<People />}
                    href="/categories"
                  >
                    الفئات
                  </Button>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
        {/* Today's Summary */}
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              ملخص اليوم
            </Typography>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Box textAlign="center">
                  <Today sx={{ fontSize: 48, color: "primary.main", mb: 1 }} />
                  <Typography variant="h6">{formatDate(new Date())}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    التاريخ
                  </Typography>
                </Box>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Box textAlign="center">
                  <AccessTime
                    sx={{ fontSize: 48, color: "warning.main", mb: 1 }}
                  />
                  <Typography variant="h6">
                    {new Date().toLocaleTimeString("ar-EG", {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true,
                    })}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    الوقت الحالي
                  </Typography>
                </Box>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Box textAlign="center">
                  <TrendingUp
                    sx={{ fontSize: 48, color: "success.main", mb: 1 }}
                  />
                  <Typography variant="h6">
                    {stats.todayOrders > 0
                      ? `${(stats.todaySales / stats.todayOrders).toFixed(
                          2
                        )} جنيه`
                      : "0 جنيه"}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    متوسط قيمة الطلب
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}

export default Dashboard;
