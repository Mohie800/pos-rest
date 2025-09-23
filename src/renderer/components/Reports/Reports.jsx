import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  Button,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Alert,
  Chip,
  List,
  ListItem,
  ListItemText,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterMoment } from "@mui/x-date-pickers/AdapterMoment";
import {
  PictureAsPdf,
  TrendingUp,
  Assessment,
  People,
  Restaurant,
  MonetizationOn,
  ShoppingCart,
  Download,
  Today,
  DateRange,
  CalendarToday,
  Event,
} from "@mui/icons-material";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";
import { Line, Bar, Pie } from "react-chartjs-2";
import jsPDF from "jspdf";
import moment from "moment";
import {
  generateDetailedPDFReport,
  generateHTMLPDFReport,
  exportToExcel,
} from "../../utils/reportExports";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

// Configure moment for Arabic
moment.locale("ar");

function Reports() {
  const [activeTab, setActiveTab] = useState(0);
  const [selectedPeriod, setSelectedPeriod] = useState("daily");
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [salesData, setSalesData] = useState(null);
  const [itemsData, setItemsData] = useState(null);
  const [usersData, setUsersData] = useState(null);
  const [analyticsData, setAnalyticsData] = useState(null);

  useEffect(() => {
    loadReportsData();
  }, [selectedPeriod, startDate, endDate]);

  const loadReportsData = async () => {
    if (selectedPeriod === "custom" && (!startDate || !endDate)) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (selectedPeriod === "custom") {
        params.append("startDate", startDate.toISOString());
        params.append("endDate", endDate.toISOString());
      }

      const queryString = params.toString();
      const urlSuffix = queryString ? `?${queryString}` : "";

      // Load parallel data
      const [salesResponse, itemsResponse, usersResponse, analyticsResponse] =
        await Promise.all([
          fetch(
            `http://localhost:3001/api/reports/sales-summary/${selectedPeriod}${urlSuffix}`
          ),
          fetch(
            `http://localhost:3001/api/reports/items-performance/${selectedPeriod}${urlSuffix}`
          ),
          fetch(
            `http://localhost:3001/api/reports/users-performance/${selectedPeriod}${urlSuffix}`
          ),
          fetch(
            `http://localhost:3001/api/reports/analytics/${selectedPeriod}${urlSuffix}`
          ),
        ]);

      if (
        !salesResponse.ok ||
        !itemsResponse.ok ||
        !usersResponse.ok ||
        !analyticsResponse.ok
      ) {
        throw new Error("فشل في تحميل البيانات");
      }

      const [salesResult, itemsResult, usersResult, analyticsResult] =
        await Promise.all([
          salesResponse.json(),
          itemsResponse.json(),
          usersResponse.json(),
          analyticsResponse.json(),
        ]);

      setSalesData(salesResult);
      setItemsData(itemsResult);
      setUsersData(usersResult);
      setAnalyticsData(analyticsResult);
    } catch (error) {
      console.error("Error loading reports data:", error);
      setError("خطأ في تحميل بيانات التقارير");
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return `${parseFloat(amount || 0).toFixed(2)} جنيه`;
  };

  const formatDate = (dateString) => {
    return moment(dateString).format("YYYY/MM/DD");
  };

  const getPeriodDisplayName = (period) => {
    const periods = {
      daily: "يومي",
      weekly: "أسبوعي",
      monthly: "شهري",
      yearly: "سنوي",
      custom: "مخصص",
    };
    return periods[period] || period;
  };

  const exportToPDF = async () => {
    if (!salesData) return;

    try {
      // Use HTML-based PDF generation for better Arabic support
      await generateHTMLPDFReport(
        salesData,
        itemsData,
        usersData,
        selectedPeriod
      );
    } catch (error) {
      console.error("Error generating PDF:", error);
      setError("خطأ في إنشاء ملف PDF");
    }
  };

  const exportToCSV = () => {
    if (!salesData) return;

    try {
      exportToExcel(salesData, itemsData, usersData);
    } catch (error) {
      console.error("Error exporting to CSV:", error);
      setError("خطأ في تصدير ملفات CSV");
    }
  };

  const renderSalesChart = () => {
    if (!salesData || !salesData.dailyTrend) return null;

    const chartData = {
      labels: salesData.dailyTrend.map((day) => formatDate(day.date)),
      datasets: [
        {
          label: "الإيرادات",
          data: salesData.dailyTrend.map((day) => day.revenue),
          borderColor: "rgb(75, 192, 192)",
          backgroundColor: "rgba(75, 192, 192, 0.2)",
          tension: 0.1,
        },
        {
          label: "عدد الطلبات",
          data: salesData.dailyTrend.map((day) => day.orders),
          borderColor: "rgb(255, 99, 132)",
          backgroundColor: "rgba(255, 99, 132, 0.2)",
          tension: 0.1,
          yAxisID: "y1",
        },
      ],
    };

    const options = {
      responsive: true,
      plugins: {
        legend: {
          position: "top",
        },
        title: {
          display: true,
          text: "اتجاه المبيعات",
        },
      },
      scales: {
        y: {
          type: "linear",
          display: true,
          position: "left",
        },
        y1: {
          type: "linear",
          display: true,
          position: "right",
          grid: {
            drawOnChartArea: false,
          },
        },
      },
    };

    return <Line data={chartData} options={options} />;
  };

  const renderCategoryChart = () => {
    if (!salesData || !salesData.categoryBreakdown) return null;

    const chartData = {
      labels: salesData.categoryBreakdown.map((cat) => cat.name),
      datasets: [
        {
          data: salesData.categoryBreakdown.map((cat) => cat.revenue),
          backgroundColor: [
            "#FF6384",
            "#36A2EB",
            "#FFCE56",
            "#FF9F40",
            "#FF6384",
            "#C9CBCF",
            "#4BC0C0",
          ],
          hoverBackgroundColor: [
            "#FF6384",
            "#36A2EB",
            "#FFCE56",
            "#FF9F40",
            "#FF6384",
            "#C9CBCF",
            "#4BC0C0",
          ],
        },
      ],
    };

    const options = {
      responsive: true,
      plugins: {
        legend: {
          position: "right",
        },
        title: {
          display: true,
          text: "توزيع الإيرادات حسب الفئة",
        },
      },
    };

    return <Pie data={chartData} options={options} />;
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const handlePeriodChange = (event) => {
    setSelectedPeriod(event.target.value);
    if (event.target.value !== "custom") {
      setStartDate(null);
      setEndDate(null);
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 3, display: "flex", justifyContent: "center" }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterMoment}>
      <Box sx={{ p: 3 }}>
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          mb={3}
        >
          <Typography variant="h4">التقارير والإحصائيات</Typography>
          <Box>
            {/* <Button
              variant="outlined"
              startIcon={<Download />}
              onClick={exportToCSV}
              disabled={!salesData}
              sx={{ mr: 2 }}
            >
              تصدير Excel
            </Button> */}
            <Button
              variant="contained"
              startIcon={<PictureAsPdf />}
              onClick={exportToPDF}
              disabled={!salesData}
              color="error"
            >
              تصدير PDF
            </Button>
          </Box>
        </Box>

        {/* Period Selection */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid size={{ xs: 12, md: 3 }}>
              <FormControl fullWidth>
                <InputLabel>الفترة الزمنية</InputLabel>
                <Select
                  value={selectedPeriod}
                  label="الفترة الزمنية"
                  onChange={handlePeriodChange}
                  size="small"
                >
                  <MenuItem value="daily">
                    <Today sx={{ mr: 1 }} />
                    يومي
                  </MenuItem>
                  <MenuItem value="weekly">
                    <DateRange sx={{ mr: 1 }} />
                    أسبوعي
                  </MenuItem>
                  <MenuItem value="monthly">
                    <CalendarToday sx={{ mr: 1 }} />
                    شهري
                  </MenuItem>
                  <MenuItem value="yearly">
                    <Event sx={{ mr: 1 }} />
                    سنوي
                  </MenuItem>
                  <MenuItem value="custom">
                    <DateRange sx={{ mr: 1 }} />
                    مخصص
                  </MenuItem>
                </Select>
              </FormControl>
            </Grid>
            {selectedPeriod === "custom" && (
              <>
                <Grid size={{ xs: 12, md: 3 }}>
                  <DatePicker
                    label="تاريخ البداية"
                    value={startDate}
                    onChange={setStartDate}
                    slotProps={{ textField: { fullWidth: true } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 3 }}>
                  <DatePicker
                    label="تاريخ النهاية"
                    value={endDate}
                    onChange={setEndDate}
                    slotProps={{ textField: { fullWidth: true } }}
                  />
                </Grid>
              </>
            )}
            <Grid size={{ xs: 12, md: 3 }}>
              <Button
                fullWidth
                variant="outlined"
                onClick={loadReportsData}
                disabled={loading}
              >
                تحديث البيانات
              </Button>
            </Grid>
          </Grid>
        </Paper>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {salesData && (
          <>
            {/* Summary Cards */}
            <Grid container spacing={3} sx={{ mb: 3 }}>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Card>
                  <CardContent>
                    <Box display="flex" alignItems="center">
                      <MonetizationOn
                        color="success"
                        sx={{ fontSize: 40, mr: 2 }}
                      />
                      <Box>
                        <Typography variant="h6" color="success.main">
                          {formatCurrency(salesData.summary.totalRevenue)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          إجمالي الإيرادات
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Card>
                  <CardContent>
                    <Box display="flex" alignItems="center">
                      <ShoppingCart
                        color="primary"
                        sx={{ fontSize: 40, mr: 2 }}
                      />
                      <Box>
                        <Typography variant="h6" color="primary.main">
                          {salesData.summary.totalOrders}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          إجمالي الطلبات
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Card>
                  <CardContent>
                    <Box display="flex" alignItems="center">
                      <TrendingUp
                        color="warning"
                        sx={{ fontSize: 40, mr: 2 }}
                      />
                      <Box>
                        <Typography variant="h6" color="warning.main">
                          {formatCurrency(salesData.summary.averageOrderValue)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          متوسط قيمة الطلب
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Card>
                  <CardContent>
                    <Box display="flex" alignItems="center">
                      <Assessment color="info" sx={{ fontSize: 40, mr: 2 }} />
                      <Box>
                        <Typography variant="h6" color="info.main">
                          {Math.round(
                            (salesData.summary.cashOrders /
                              salesData.summary.totalOrders) *
                              100 || 0
                          )}
                          %
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          مدفوعات نقدية
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            {/* Tabs for different reports */}
            <Paper>
              <Tabs
                value={activeTab}
                onChange={handleTabChange}
                variant="fullWidth"
              >
                <Tab label="اتجاه المبيعات" />
                <Tab label="الأصناف الأكثر مبيعاً" />
                <Tab label="توزيع الفئات" />
                <Tab label="أداء المستخدمين" />
                <Tab label="تحليلات متقدمة" />
              </Tabs>

              <Box sx={{ p: 3 }}>
                {/* Sales Trend Tab */}
                {activeTab === 0 && (
                  <Box>
                    <Typography variant="h6" gutterBottom>
                      اتجاه المبيعات
                    </Typography>
                    <Box sx={{ height: 400 }}>{renderSalesChart()}</Box>
                  </Box>
                )}

                {/* Top Items Tab */}
                {activeTab === 1 && (
                  <Box>
                    <Typography variant="h6" gutterBottom>
                      الأصناف الأكثر مبيعاً
                    </Typography>
                    <TableContainer>
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableCell>الترتيب</TableCell>
                            <TableCell>اسم الصنف</TableCell>
                            <TableCell>الفئة</TableCell>
                            <TableCell align="center">الكمية المباعة</TableCell>
                            <TableCell align="center">الإيرادات</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {salesData.topSellingItems
                            .slice(0, 10)
                            .map((item, index) => (
                              <TableRow key={item.id}>
                                <TableCell>
                                  <Chip
                                    label={index + 1}
                                    color={index < 3 ? "primary" : "default"}
                                    size="small"
                                  />
                                </TableCell>
                                <TableCell>{item.name}</TableCell>
                                <TableCell>{item.categoryName}</TableCell>
                                <TableCell align="center">
                                  {item.quantity}
                                </TableCell>
                                <TableCell align="center">
                                  {formatCurrency(item.revenue)}
                                </TableCell>
                              </TableRow>
                            ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                )}

                {/* Category Distribution Tab */}
                {activeTab === 2 && (
                  <Grid container spacing={3}>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="h6" gutterBottom>
                        توزيع الإيرادات حسب الفئة
                      </Typography>
                      <Box sx={{ height: 400 }}>{renderCategoryChart()}</Box>
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="h6" gutterBottom>
                        تفاصيل الفئات
                      </Typography>
                      <List>
                        {salesData.categoryBreakdown.map((category, index) => (
                          <React.Fragment key={index}>
                            <ListItem>
                              <ListItemText
                                primary={category.name}
                                secondary={
                                  <Box>
                                    <Typography variant="body2">
                                      الإيرادات:{" "}
                                      {formatCurrency(category.revenue)}
                                    </Typography>
                                    <Typography variant="body2">
                                      الكمية: {category.quantity} • الطلبات:{" "}
                                      {category.orders}
                                    </Typography>
                                  </Box>
                                }
                              />
                            </ListItem>
                            {index < salesData.categoryBreakdown.length - 1 && (
                              <Divider />
                            )}
                          </React.Fragment>
                        ))}
                      </List>
                    </Grid>
                  </Grid>
                )}

                {/* Users Performance Tab */}
                {activeTab === 3 && usersData && (
                  <Box>
                    <Typography variant="h6" gutterBottom>
                      أداء المستخدمين
                    </Typography>
                    <TableContainer>
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableCell>اسم المستخدم</TableCell>
                            <TableCell align="center">عدد الطلبات</TableCell>
                            <TableCell align="center">
                              إجمالي الإيرادات
                            </TableCell>
                            <TableCell align="center">
                              متوسط قيمة الطلب
                            </TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {usersData.userPerformance.map((user) => (
                            <TableRow key={user.id}>
                              <TableCell>{user.name}</TableCell>
                              <TableCell align="center">
                                {user.totalOrders}
                              </TableCell>
                              <TableCell align="center">
                                {formatCurrency(user.totalRevenue)}
                              </TableCell>
                              <TableCell align="center">
                                {formatCurrency(user.averageOrderValue)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                )}

                {/* Advanced Analytics Tab */}
                {activeTab === 4 && analyticsData && (
                  <Box>
                    <Typography variant="h6" gutterBottom>
                      تحليلات متقدمة
                    </Typography>

                    <Grid container spacing={3}>
                      {/* Key Metrics Cards */}
                      <Grid size={{ xs: 12, md: 6 }}>
                        <Card>
                          <CardContent>
                            <Typography variant="h6" gutterBottom>
                              مؤشرات أساسية
                            </Typography>
                            <List>
                              <ListItem>
                                <ListItemText
                                  primary="إجمالي الأصناف"
                                  secondary={
                                    analyticsData.keyMetrics.totalItems
                                  }
                                />
                              </ListItem>
                              <Divider />
                              <ListItem>
                                <ListItemText
                                  primary="أفضل صنف مبيعاً"
                                  secondary={
                                    analyticsData.keyMetrics.bestSellingItem
                                  }
                                />
                              </ListItem>
                              <Divider />
                              <ListItem>
                                <ListItemText
                                  primary="الطلبات في اليوم"
                                  secondary={analyticsData.salesVelocity.ordersPerDay.toFixed(
                                    1
                                  )}
                                />
                              </ListItem>
                              <Divider />
                              <ListItem>
                                <ListItemText
                                  primary="الإيرادات في اليوم"
                                  secondary={formatCurrency(
                                    analyticsData.salesVelocity.revenuePerDay
                                  )}
                                />
                              </ListItem>
                            </List>
                          </CardContent>
                        </Card>
                      </Grid>

                      {/* Order Statistics */}
                      <Grid size={{ xs: 12, md: 6 }}>
                        <Card>
                          <CardContent>
                            <Typography variant="h6" gutterBottom>
                              إحصائيات الطلبات
                            </Typography>
                            <List>
                              <ListItem>
                                <ListItemText
                                  primary="إجمالي الطلبات"
                                  secondary={`${analyticsData.keyMetrics.totalOrders} طلب`}
                                />
                                <Chip label="كامل" color="info" size="small" />
                              </ListItem>
                              <Divider />
                              <ListItem>
                                <ListItemText
                                  primary="متوسط قيمة الطلب"
                                  secondary={formatCurrency(
                                    analyticsData.keyMetrics.averageOrderValue
                                  )}
                                />
                                <Chip
                                  label="متوسط"
                                  color="warning"
                                  size="small"
                                />
                              </ListItem>
                              <Divider />
                              <ListItem>
                                <ListItemText
                                  primary="الطلبات في الساعة"
                                  secondary={analyticsData.salesVelocity.averageOrdersPerHour.toFixed(
                                    2
                                  )}
                                />
                                <Chip
                                  label="سرعة"
                                  color="success"
                                  size="small"
                                />
                              </ListItem>
                            </List>
                          </CardContent>
                        </Card>
                      </Grid>

                      {/* ABC Analysis */}
                      <Grid size={{ xs: 12 }}>
                        <Card>
                          <CardContent>
                            <Typography variant="h6" gutterBottom>
                              تحليل ABC للأصناف (حسب الإيرادات)
                            </Typography>
                            <TableContainer>
                              <Table>
                                <TableHead>
                                  <TableRow>
                                    <TableCell>الصنف</TableCell>
                                    <TableCell>الفئة</TableCell>
                                    <TableCell align="center">
                                      الكمية المباعة
                                    </TableCell>
                                    <TableCell align="center">
                                      الإيرادات
                                    </TableCell>
                                    <TableCell align="center">
                                      نسبة الإيرادات
                                    </TableCell>
                                  </TableRow>
                                </TableHead>
                                <TableBody>
                                  {analyticsData.abcAnalysis
                                    .slice(0, 10)
                                    .map((item, index) => (
                                      <TableRow key={index}>
                                        <TableCell>{item.name}</TableCell>
                                        <TableCell>
                                          <Chip
                                            label={item.category}
                                            color={
                                              item.category === "A"
                                                ? "success"
                                                : item.category === "B"
                                                ? "warning"
                                                : "default"
                                            }
                                            size="small"
                                          />
                                        </TableCell>
                                        <TableCell align="center">
                                          {item.totalQuantity}
                                        </TableCell>
                                        <TableCell align="center">
                                          {formatCurrency(item.totalRevenue)}
                                        </TableCell>
                                        <TableCell align="center">
                                          {item.percentageOfTotal.toFixed(1)}%
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                </TableBody>
                              </Table>
                            </TableContainer>
                          </CardContent>
                        </Card>
                      </Grid>

                      {/* Payment Methods Analysis */}
                      <Grid size={{ xs: 12, md: 6 }}>
                        <Card>
                          <CardContent>
                            <Typography variant="h6" gutterBottom>
                              تحليل طرق الدفع
                            </Typography>
                            <List>
                              <ListItem>
                                <ListItemText
                                  primary="نقداً"
                                  secondary={
                                    <Box>
                                      <Typography variant="body2">
                                        {analyticsData.paymentTrends.cash.count}{" "}
                                        طلب
                                      </Typography>
                                      <Typography variant="body2">
                                        {formatCurrency(
                                          analyticsData.paymentTrends.cash
                                            .revenue
                                        )}
                                      </Typography>
                                    </Box>
                                  }
                                />
                                <Chip
                                  label="نقدي"
                                  color="success"
                                  size="small"
                                />
                              </ListItem>
                              <Divider />
                              <ListItem>
                                <ListItemText
                                  primary="بنكك"
                                  secondary={
                                    <Box>
                                      <Typography variant="body2">
                                        {analyticsData.paymentTrends.bank.count}{" "}
                                        طلب
                                      </Typography>
                                      <Typography variant="body2">
                                        {formatCurrency(
                                          analyticsData.paymentTrends.bank
                                            .revenue
                                        )}
                                      </Typography>
                                    </Box>
                                  }
                                />
                                <Chip
                                  label="إلكتروني"
                                  color="primary"
                                  size="small"
                                />
                              </ListItem>
                            </List>
                          </CardContent>
                        </Card>
                      </Grid>

                      {/* Sales Velocity */}
                      <Grid size={{ xs: 12, md: 6 }}>
                        <Card>
                          <CardContent>
                            <Typography variant="h6" gutterBottom>
                              سرعة المبيعات
                            </Typography>
                            <List>
                              <ListItem>
                                <ListItemText
                                  primary="الطلبات في الساعة"
                                  secondary={analyticsData.salesVelocity.averageOrdersPerHour.toFixed(
                                    2
                                  )}
                                />
                              </ListItem>
                              <Divider />
                              <ListItem>
                                <ListItemText
                                  primary="الطلبات في اليوم"
                                  secondary={analyticsData.salesVelocity.ordersPerDay.toFixed(
                                    1
                                  )}
                                />
                              </ListItem>
                              <Divider />
                              <ListItem>
                                <ListItemText
                                  primary="الإيرادات في اليوم"
                                  secondary={formatCurrency(
                                    analyticsData.salesVelocity.revenuePerDay
                                  )}
                                />
                              </ListItem>
                            </List>
                          </CardContent>
                        </Card>
                      </Grid>
                    </Grid>
                  </Box>
                )}
              </Box>
            </Paper>
          </>
        )}
      </Box>
    </LocalizationProvider>
  );
}

export default Reports;
