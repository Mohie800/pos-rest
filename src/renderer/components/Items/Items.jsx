import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Paper,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControlLabel,
  Switch,
  Chip,
  Alert,
  CircularProgress,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  InputAdornment,
} from "@mui/material";
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from "@mui/icons-material";

function Items() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [openDialog, setOpenDialog] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    nameAr: "",
    nameEn: "",
    description: "",
    price: "",
    categoryId: "",
    isActive: true,
    barcode: "",
    image: "",
  });

  // Fetch items from API
  const fetchItems = async () => {
    setLoading(true);
    try {
      const response = await fetch("http://localhost:3001/api/items");
      if (!response.ok) {
        throw new Error("Failed to fetch items");
      }
      const data = await response.json();
      setItems(data);
      setError("");
    } catch (err) {
      setError("خطأ في تحميل الأصناف: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch categories from API
  const fetchCategories = async () => {
    try {
      const response = await fetch("http://localhost:3001/api/categories");
      if (!response.ok) {
        throw new Error("Failed to fetch categories");
      }
      const data = await response.json();
      setCategories(data.filter((cat) => cat.isActive));
    } catch (err) {
      setError("خطأ في تحميل الفئات: " + err.message);
    }
  };

  useEffect(() => {
    fetchItems();
    fetchCategories();
  }, []);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // Open dialog for adding/editing
  const handleOpenDialog = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        nameAr: item.nameAr || "",
        nameEn: item.nameEn || "",
        description: item.description || "",
        price: item.price || "",
        categoryId: item.categoryId || "",
        isActive: item.isActive,
        barcode: item.barcode || "",
        image: item.image || "",
      });
    } else {
      setEditingItem(null);
      setFormData({
        nameAr: "",
        nameEn: "",
        description: "",
        price: "",
        categoryId: "",
        isActive: true,
        barcode: "",
        image: "",
      });
    }
    setOpenDialog(true);
  };

  // Close dialog
  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingItem(null);
    setFormData({
      nameAr: "",
      nameEn: "",
      description: "",
      price: "",
      categoryId: "",
      isActive: true,
      barcode: "",
      image: "",
    });
  };

  // Save item (create or update)
  const handleSaveItem = async () => {
    if (!formData.nameAr.trim()) {
      setError("الاسم باللغة العربية مطلوب");
      return;
    }

    if (!formData.price || parseFloat(formData.price) <= 0) {
      setError("السعر مطلوب ويجب أن يكون أكبر من صفر");
      return;
    }

    setLoading(true);
    try {
      const url = editingItem
        ? `http://localhost:3001/api/items/${editingItem.id}`
        : "http://localhost:3001/api/items";

      const method = editingItem ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          price: parseFloat(formData.price),
          categoryId: formData.categoryId || null,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to save item");
      }

      await fetchItems();
      handleCloseDialog();
      setError("");
    } catch (err) {
      setError("خطأ في حفظ الصنف: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Delete item
  const handleDeleteItem = async (id) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا الصنف؟")) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`http://localhost:3001/api/items/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete item");
      }

      await fetchItems();
      setError("");
    } catch (err) {
      setError("خطأ في حذف الصنف: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Format price for display
  const formatPrice = (price) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "SDG",
    }).format(price);
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
        }}
      >
        <Typography variant="h4" gutterBottom>
          إدارة الأصناف
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          disabled={loading}
        >
          إضافة صنف جديد
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Paper sx={{ width: "100%", overflow: "hidden" }}>
        <TableContainer sx={{ maxHeight: 440 }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>الاسم بالعربية</TableCell>
                <TableCell>الاسم بالإنجليزية</TableCell>
                <TableCell>السعر</TableCell>
                <TableCell>الفئة</TableCell>
                <TableCell>الباركود</TableCell>
                <TableCell>الحالة</TableCell>
                <TableCell>الإجراءات</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    لا توجد أصناف
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => (
                  <TableRow key={item.id} hover>
                    <TableCell>{item.nameAr}</TableCell>
                    <TableCell>{item.nameEn || "-"}</TableCell>
                    <TableCell>{formatPrice(item.price)}</TableCell>
                    <TableCell>
                      {item.Category ? item.Category.nameAr : "بدون فئة"}
                    </TableCell>
                    <TableCell>{item.barcode || "-"}</TableCell>
                    <TableCell>
                      <Chip
                        label={item.isActive ? "نشط" : "غير نشط"}
                        color={item.isActive ? "success" : "default"}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <IconButton
                        onClick={() => handleOpenDialog(item)}
                        disabled={loading}
                        color="primary"
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton
                        onClick={() => handleDeleteItem(item.id)}
                        disabled={loading}
                        color="error"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Add/Edit Dialog */}
      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {editingItem ? "تعديل الصنف" : "إضافة صنف جديد"}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <div dir="rtl">
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, 1fr)",
                  gap: 2,
                }}
              >
                <TextField
                  fullWidth
                  label="الاسم بالعربية *"
                  name="nameAr"
                  value={formData.nameAr}
                  onChange={handleInputChange}
                  margin="normal"
                  required
                />
                <TextField
                  fullWidth
                  label="الاسم بالإنجليزية"
                  name="nameEn"
                  value={formData.nameEn}
                  onChange={handleInputChange}
                  margin="normal"
                />
                <TextField
                  fullWidth
                  label="السعر *"
                  name="price"
                  type="number"
                  value={formData.price}
                  onChange={handleInputChange}
                  margin="normal"
                  required
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="start">ج.س</InputAdornment>
                    ),
                  }}
                  inputProps={{
                    min: 0,
                    step: 0.01,
                  }}
                />
                <FormControl fullWidth margin="normal">
                  <InputLabel>الفئة</InputLabel>
                  <Select
                    name="categoryId"
                    value={formData.categoryId}
                    onChange={handleInputChange}
                    label="الفئة"
                  >
                    <MenuItem value="">
                      <em>بدون فئة</em>
                    </MenuItem>
                    {categories.map((category) => (
                      <MenuItem key={category.id} value={category.id}>
                        {category.nameAr}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  fullWidth
                  label="الباركود"
                  name="barcode"
                  value={formData.barcode}
                  onChange={handleInputChange}
                  margin="normal"
                />
                <TextField
                  fullWidth
                  label="رابط الصورة"
                  name="image"
                  value={formData.image}
                  onChange={handleInputChange}
                  margin="normal"
                />
              </Box>
            </div>
            <TextField
              fullWidth
              label="الوصف"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              margin="normal"
              multiline
              rows={3}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={formData.isActive}
                  onChange={handleInputChange}
                  name="isActive"
                />
              }
              label="نشط"
              sx={{ mt: 2 }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog} disabled={loading}>
            إلغاء
          </Button>
          <Button
            onClick={handleSaveItem}
            variant="contained"
            disabled={loading || !formData.nameAr.trim() || !formData.price}
          >
            {loading ? <CircularProgress size={20} /> : "حفظ"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default Items;
