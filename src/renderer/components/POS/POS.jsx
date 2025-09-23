import React, { useState, useEffect } from "react";
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  List,
  ListItem,
  ListItemText,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Chip,
  IconButton,
  Tabs,
  Tab,
  CardMedia,
  Paper,
  Badge,
} from "@mui/material";
import { Add, Remove, Delete, Print, Receipt } from "@mui/icons-material";

function POS({ user }) {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(0); // Use index instead of ID
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [settings, setSettings] = useState({});

  useEffect(() => {
    loadData();
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    if (window.electronAPI?.getSettings) {
      try {
        const result = await window.electronAPI.getSettings();
        if (result.success) {
          setSettings(result.data || {});
        }
      } catch (err) {
        // ignore settings error
      }
    }
  };

  const loadData = async () => {
    try {
      // Use the new REST API endpoints
      const [categoriesResponse, itemsResponse] = await Promise.all([
        fetch("http://localhost:3001/api/categories"),
        fetch("http://localhost:3001/api/items"),
      ]);

      if (categoriesResponse.ok && itemsResponse.ok) {
        const categoriesData = await categoriesResponse.json();
        const itemsData = await itemsResponse.json();

        // Filter active categories and items
        const activeCategories = categoriesData.filter((cat) => cat.isActive);
        const activeItems = itemsData.filter((item) => item.isActive);

        setCategories([
          { id: null, nameAr: "جميع الأصناف", nameEn: "All Items" },
          ...activeCategories,
        ]);
        setItems(activeItems);
      }
    } catch (error) {
      console.error("Error loading data:", error);
      setMessage("خطأ في تحميل البيانات");
    }
  };

  const filteredItems =
    selectedCategory === 0
      ? items
      : items.filter(
          (item) => item.categoryId === categories[selectedCategory]?.id
        );

  const addToCart = (item) => {
    const existingItem = cart.find((cartItem) => cartItem.id === item.id);

    if (existingItem) {
      setCart(
        cart.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        )
      );
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
    }
  };

  const updateQuantity = (itemId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(itemId);
      return;
    }

    setCart(
      cart.map((cartItem) =>
        cartItem.id === itemId
          ? { ...cartItem, quantity: newQuantity }
          : cartItem
      )
    );
  };

  const removeFromCart = (itemId) => {
    setCart(cart.filter((cartItem) => cartItem.id !== itemId));
  };

  const getTotalAmount = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const getTotalItems = () => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "SDG",
    }).format(price);
  };

  const handleConfirmOrder = async () => {
    if (cart.length === 0) {
      setMessage("يرجى إضافة منتجات للطلب");
      return;
    }

    setLoading(true);
    try {
      const orderData = {
        totalAmount: getTotalAmount(),
        paymentMethod,
        userId: user?.id || 1, // Default to user ID 1 if no user provided
        items: cart.map((item) => ({
          itemId: item.id,
          quantity: item.quantity,
          unitPrice: item.price,
          totalPrice: item.price * item.quantity,
        })),
      };

      const response = await fetch("http://localhost:3001/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.log("Error creating order:", JSON.stringify(errorData));
        throw new Error(errorData.error || "Failed to create order");
      }

      const result = await response.json();

      // Prepare receipt data for printing using settings
      const receiptData = {
        restaurantName: settings.restaurant_name || "اسم المطعم",
        address: settings.restaurant_address || "العنوان هنا",
        orderNumber: result.orderNumber,
        date: new Date().toLocaleString("en-US"),
        items: cart.map((item) => ({
          name: item.nameAr,
          quantity: item.quantity,
          total: item.price * item.quantity,
        })),
        total: getTotalAmount(),
        paymentMethod: paymentMethod === "cash" ? "كاش" : "بنكك",
        footer: settings.receipt_footer || "شكرًا لزيارتكم!",
      };

      // Print receipt using Electron IPC (if available)

      if (window.electronAPI?.printReceipt) {
        try {
          const printResult = await window.electronAPI?.printReceipt(
            receiptData
          );
          if (!printResult.success) {
            setMessage(
              "تم إنشاء الطلب لكن فشل طباعة الفاتورة: " +
                (printResult.error || "خطأ غير معروف")
            );
          } else {
            setMessage(
              `تم إنشاء الطلب رقم ${result.orderNumber} بنجاح وتمت طباعة الفاتورة`
            );
          }
        } catch (printErr) {
          setMessage(
            `تم إنشاء الطلب رقم ${result.orderNumber} بنجاح لكن حدث خطأ أثناء الطباعة: ${printErr.message}`
          );
        }
      } else {
        setMessage(
          `تم إنشاء الطلب رقم ${result.orderNumber} بنجاح (الطباعة غير مدعومة في هذا الوضع)`
        );
      }

      setCart([]);
      setShowConfirmDialog(false);
    } catch (error) {
      setMessage("حدث خطأ أثناء إنشاء الطلب: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: 3, minHeight: "85vh", bgcolor: "#f5f5f5" }}>
      <Typography
        variant="h4"
        gutterBottom
        sx={{ fontWeight: "bold", color: "#2c3e50" }}
      >
        نقطة البيع
      </Typography>

      {message && (
        <Alert
          severity={message.includes("نجاح") ? "success" : "error"}
          sx={{ mb: 2 }}
          onClose={() => setMessage("")}
        >
          {message}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Products Section */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper elevation={2} sx={{ mb: 2 }}>
            {/* Category Tabs */}
            <Tabs
              value={selectedCategory}
              onChange={(e, newValue) => setSelectedCategory(newValue)}
              variant="scrollable"
              scrollButtons="auto"
              sx={{
                borderBottom: 1,
                borderColor: "divider",
                "& .MuiTab-root": {
                  fontSize: "1.1rem",
                  fontWeight: "bold",
                  minWidth: 120,
                },
              }}
            >
              {categories.map((category, index) => (
                <Tab
                  key={category.id || "all"}
                  label={category.nameAr}
                  sx={{
                    textTransform: "none",
                    fontSize: "1rem",
                  }}
                />
              ))}
            </Tabs>
          </Paper>

          <Paper
            elevation={2}
            sx={{ p: 3, overflowY: "auto", maxHeight: "65vh" }}
          >
            <Grid container spacing={2}>
              {filteredItems.map((item) => (
                <Grid size={{ xs: 6, sm: 4, md: 3 }} key={item.id}>
                  <Card
                    sx={{
                      cursor: "pointer",
                      transition: "all 0.2s",
                      "&:hover": {
                        transform: "scale(1.02)",
                        boxShadow: 4,
                      },
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                      boxShadow: 0,
                      border: "1px solid #e0e0e0",
                    }}
                    onClick={() => addToCart(item)}
                  >
                    {item.image && (
                      <CardMedia
                        component="img"
                        height="120"
                        image={item.image}
                        alt={item.nameAr}
                        sx={{ objectFit: "cover" }}
                      />
                    )}
                    <CardContent
                      sx={{
                        p: 2,
                        flexGrow: 1,
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                      }}
                    >
                      <Typography
                        variant="subtitle1"
                        noWrap
                        sx={{
                          fontWeight: "bold",
                          mb: 1,
                        }}
                      >
                        {item.nameAr}
                      </Typography>
                      <Box sx={{ mt: "auto" }}>
                        <Typography
                          variant="h6"
                          color="primary"
                          sx={{
                            fontWeight: "bold",
                            textAlign: "center",
                          }}
                        >
                          {formatPrice(item.price)}
                        </Typography>
                        {item.Category && (
                          <Chip
                            label={item.Category.nameAr}
                            size="small"
                            variant="outlined"
                            sx={{ mt: 1, fontSize: "0.75rem" }}
                          />
                        )}
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>

            {filteredItems.length === 0 && (
              <Box sx={{ textAlign: "center", py: 4 }}>
                <Typography variant="h6" color="text.secondary">
                  لا توجد أصناف في هذه الفئة
                </Typography>
              </Box>
            )}
          </Paper>
        </Grid>

        {/* Cart Section */}
        <Grid size={{ xs: 12, md: 4 }} sx={{ position: "relative" }}>
          <div style={{ position: "" }}>
            <Box
              sx={{
                // position: { xs: "relative", md: "fixed" },
                top: { xs: "auto", md: 80 },
                right: { xs: "auto", md: 24 },
                width: { xs: "100%" },
                maxHeight: { xs: "auto", md: "calc(100vh - 100px)" },
                overflow: { xs: "visible", md: "hidden" },
                zIndex: 10,
              }}
            >
              <Paper
                elevation={3}
                sx={{
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <Box
                  sx={{
                    p: 2,
                    bgcolor: "primary.main",
                    color: "white",
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                  }}
                >
                  <Badge badgeContent={getTotalItems()} color="error">
                    <Receipt />
                  </Badge>
                  <Typography variant="h6" sx={{ fontWeight: "bold" }}>
                    الفاتورة
                  </Typography>
                </Box>
                <CardContent
                  sx={{
                    p: 0,
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    overflow: "hidden",
                  }}
                >
                  <List
                    sx={{
                      maxHeight: { xs: 350, md: "35vh" },
                      overflow: "auto",
                      flex: "0 0 auto",
                    }}
                  >
                    {cart.map((item, index) => (
                      <React.Fragment key={item.id}>
                        <ListItem sx={{ py: 2 }}>
                          <ListItemText
                            primary={
                              <Typography
                                variant="subtitle1"
                                sx={{ fontWeight: "bold" }}
                              >
                                {item.nameAr}
                              </Typography>
                            }
                            secondary={
                              <Typography
                                variant="body2"
                                color="text.secondary"
                              >
                                {formatPrice(item.price)} × {item.quantity} ={" "}
                                {formatPrice(item.price * item.quantity)}
                              </Typography>
                            }
                          />
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1,
                            }}
                          >
                            <IconButton
                              size="small"
                              onClick={() =>
                                updateQuantity(item.id, item.quantity - 1)
                              }
                              sx={{
                                bgcolor: "grey.100",
                                "&:hover": { bgcolor: "grey.200" },
                              }}
                            >
                              <Remove fontSize="small" />
                            </IconButton>
                            <Typography
                              sx={{
                                minWidth: 40,
                                textAlign: "center",
                                fontWeight: "bold",
                                fontSize: "1.1rem",
                              }}
                            >
                              {item.quantity}
                            </Typography>
                            <IconButton
                              size="small"
                              onClick={() =>
                                updateQuantity(item.id, item.quantity + 1)
                              }
                              sx={{
                                bgcolor: "grey.100",
                                "&:hover": { bgcolor: "grey.200" },
                              }}
                            >
                              <Add fontSize="small" />
                            </IconButton>
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => removeFromCart(item.id)}
                            >
                              <Delete fontSize="small" />
                            </IconButton>
                          </Box>
                        </ListItem>
                        {index < cart.length - 1 && <Divider />}
                      </React.Fragment>
                    ))}
                  </List>
                  {cart.length === 0 && (
                    <Box sx={{ textAlign: "center", py: 4 }}>
                      <Receipt
                        sx={{ fontSize: 60, color: "grey.300", mb: 2 }}
                      />
                      <Typography variant="body1" color="text.secondary">
                        الفاتورة فارغة
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        اضغط على الأصناف لإضافتها
                      </Typography>
                    </Box>
                  )}
                  <Box sx={{ p: 2 }}>
                    <Divider sx={{ mb: 2 }} />
                    <Box
                      sx={{ mb: 2, p: 2, bgcolor: "grey.50", borderRadius: 1 }}
                    >
                      <Typography
                        variant="h5"
                        sx={{ fontWeight: "bold", textAlign: "center" }}
                      >
                        المجموع: {formatPrice(getTotalAmount())}
                      </Typography>
                    </Box>
                    <FormControl fullWidth sx={{ mb: 2 }}>
                      <InputLabel>طريقة الدفع</InputLabel>
                      <Select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        label="طريقة الدفع"
                      >
                        <MenuItem value="cash">كاش</MenuItem>
                        <MenuItem value="bank">بنكك</MenuItem>
                      </Select>
                    </FormControl>
                    <Button
                      fullWidth
                      variant="contained"
                      size="large"
                      disabled={cart.length === 0}
                      onClick={() => setShowConfirmDialog(true)}
                      startIcon={<Print />}
                      sx={{
                        py: 1.5,
                        fontSize: "1.1rem",
                        fontWeight: "bold",
                      }}
                    >
                      تأكيد الطلب وطباعة الفاتورة
                    </Button>
                  </Box>
                </CardContent>
              </Paper>
            </Box>
          </div>
        </Grid>
      </Grid>

      {/* Confirmation Dialog */}
      <Dialog
        open={showConfirmDialog}
        onClose={() => setShowConfirmDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ bgcolor: "primary.main", color: "white" }}>
          تأكيد الطلب
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Typography gutterBottom sx={{ fontSize: "1.1rem" }}>
            هل أنت متأكد من تأكيد الطلب؟
          </Typography>
          <Box sx={{ mt: 2, p: 2, bgcolor: "grey.50", borderRadius: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: "bold" }}>
              المجموع: {formatPrice(getTotalAmount())}
            </Typography>
            <Typography sx={{ mt: 1 }}>
              طريقة الدفع: {paymentMethod === "cash" ? "كاش" : "بنكك"}
            </Typography>
            <Typography sx={{ mt: 1 }}>
              عدد الأصناف: {getTotalItems()} صنف
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setShowConfirmDialog(false)} size="large">
            إلغاء
          </Button>
          <Button
            onClick={handleConfirmOrder}
            variant="contained"
            disabled={loading}
            size="large"
          >
            {loading ? "جاري المعالجة..." : "تأكيد"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default POS;
