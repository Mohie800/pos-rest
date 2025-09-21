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
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Alert,
  Snackbar,
  CircularProgress,
  Tooltip,
} from "@mui/material";
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
} from "@mui/icons-material";

function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    fullName: "",
    role: "cashier",
    isActive: true,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Fetch users
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await fetch("http://localhost:3001/api/users");
      if (response.ok) {
        const data = await response.json();
        setUsers(data);
      } else {
        throw new Error("Failed to fetch users");
      }
    } catch (error) {
      setSnackbar({
        open: true,
        message: "خطأ في جلب بيانات المستخدمين",
        severity: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Handle form validation
  const validateForm = () => {
    const newErrors = {};

    if (!formData.username.trim()) {
      newErrors.username = "اسم المستخدم مطلوب";
    } else if (formData.username.length < 3) {
      newErrors.username = "اسم المستخدم يجب أن يكون 3 أحرف على الأقل";
    }

    if (!editingUser && !formData.password) {
      newErrors.password = "كلمة المرور مطلوبة";
    } else if (formData.password && formData.password.length < 6) {
      newErrors.password = "كلمة المرور يجب أن تكون 6 أحرف على الأقل";
    }

    if (!formData.fullName.trim()) {
      newErrors.fullName = "الاسم الكامل مطلوب";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission
  const handleSubmit = async () => {
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const url = editingUser
        ? `http://localhost:3001/api/users/${editingUser.id}`
        : "http://localhost:3001/api/users";
      const method = editingUser ? "PUT" : "POST";

      const submitData = { ...formData };
      if (editingUser && !submitData.password) {
        delete submitData.password; // Don't send empty password for updates
      }

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(submitData),
      });

      if (response.ok) {
        setSnackbar({
          open: true,
          message: editingUser
            ? "تم تحديث المستخدم بنجاح"
            : "تم إضافة المستخدم بنجاح",
          severity: "success",
        });
        handleCloseDialog();
        fetchUsers();
      } else {
        const error = await response.json();
        setSnackbar({
          open: true,
          message: error.error || "حدث خطأ أثناء الحفظ",
          severity: "error",
        });
      }
    } catch (error) {
      setSnackbar({
        open: true,
        message: "حدث خطأ أثناء الحفظ",
        severity: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Handle delete user
  const handleDelete = async (user) => {
    if (window.confirm(`هل أنت متأكد من حذف المستخدم "${user.fullName}"؟`)) {
      try {
        const response = await fetch(
          `http://localhost:3001/api/users/${user.id}`,
          {
            method: "DELETE",
          }
        );

        if (response.ok) {
          setSnackbar({
            open: true,
            message: "تم حذف المستخدم بنجاح",
            severity: "success",
          });
          fetchUsers();
        } else {
          const error = await response.json();
          setSnackbar({
            open: true,
            message: error.error || "فشل في حذف المستخدم",
            severity: "error",
          });
        }
      } catch (error) {
        setSnackbar({
          open: true,
          message: "حدث خطأ أثناء الحذف",
          severity: "error",
        });
      }
    }
  };

  // Toggle user status
  const handleToggleStatus = async (user) => {
    try {
      const response = await fetch(
        `http://localhost:3001/api/users/${user.id}/toggle-status`,
        {
          method: "PATCH",
        }
      );

      if (response.ok) {
        setSnackbar({
          open: true,
          message: `تم ${user.isActive ? "تعطيل" : "تفعيل"} المستخدم بنجاح`,
          severity: "success",
        });
        fetchUsers();
      } else {
        const error = await response.json();
        setSnackbar({
          open: true,
          message: error.error || "فشل في تغيير حالة المستخدم",
          severity: "error",
        });
      }
    } catch (error) {
      setSnackbar({
        open: true,
        message: "حدث خطأ أثناء تغيير الحالة",
        severity: "error",
      });
    }
  };

  // Handle dialog open/close
  const handleOpenDialog = (user = null) => {
    setEditingUser(user);
    setFormData(
      user
        ? {
            username: user.username,
            password: "",
            fullName: user.fullName,
            role: user.role,
            isActive: user.isActive,
          }
        : {
            username: "",
            password: "",
            fullName: "",
            role: "cashier",
            isActive: true,
          }
    );
    setErrors({});
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingUser(null);
    setFormData({
      username: "",
      password: "",
      fullName: "",
      role: "cashier",
      isActive: true,
    });
    setErrors({});
    setShowPassword(false);
  };

  // Handle form input changes
  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const getRoleLabel = (role) => {
    return role === "admin" ? "مدير" : "كاشير";
  };

  const getRoleColor = (role) => {
    return role === "admin" ? "primary" : "default";
  };

  if (loading) {
    return (
      <Box sx={{ p: 3, display: "flex", justifyContent: "center" }}>
        <CircularProgress />
      </Box>
    );
  }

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
          إدارة المستخدمين
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
        >
          إضافة مستخدم جديد
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>الاسم الكامل</TableCell>
              <TableCell>اسم المستخدم</TableCell>
              <TableCell>الدور</TableCell>
              <TableCell>الحالة</TableCell>
              <TableCell>الإجراءات</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>{user.fullName}</TableCell>
                <TableCell>{user.username}</TableCell>
                <TableCell>
                  <Chip
                    label={getRoleLabel(user.role)}
                    color={getRoleColor(user.role)}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={user.isActive}
                        onChange={() => handleToggleStatus(user)}
                        color="primary"
                      />
                    }
                    label={user.isActive ? "نشط" : "معطل"}
                  />
                </TableCell>
                <TableCell>
                  <Tooltip title="تعديل">
                    <IconButton
                      onClick={() => handleOpenDialog(user)}
                      color="primary"
                    >
                      <EditIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="حذف">
                    <IconButton
                      onClick={() => handleDelete(user)}
                      color="error"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
            {users.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  <Typography color="text.secondary">
                    لا توجد مستخدمين
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add/Edit Dialog */}
      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {editingUser ? "تعديل المستخدم" : "إضافة مستخدم جديد"}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              fullWidth
              label="اسم المستخدم"
              value={formData.username}
              onChange={(e) => handleInputChange("username", e.target.value)}
              error={!!errors.username}
              helperText={errors.username}
              dir="ltr"
            />

            <TextField
              fullWidth
              label={
                editingUser ? "كلمة المرور الجديدة (اختياري)" : "كلمة المرور"
              }
              type={showPassword ? "text" : "password"}
              value={formData.password}
              onChange={(e) => handleInputChange("password", e.target.value)}
              error={!!errors.password}
              helperText={errors.password}
              dir="ltr"
              InputProps={{
                endAdornment: (
                  <IconButton
                    onClick={() => setShowPassword(!showPassword)}
                    edge="end"
                  >
                    {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </IconButton>
                ),
              }}
            />

            <TextField
              fullWidth
              label="الاسم الكامل"
              value={formData.fullName}
              onChange={(e) => handleInputChange("fullName", e.target.value)}
              error={!!errors.fullName}
              helperText={errors.fullName}
            />

            <FormControl fullWidth>
              <InputLabel>الدور</InputLabel>
              <Select
                value={formData.role}
                label="الدور"
                onChange={(e) => handleInputChange("role", e.target.value)}
              >
                <MenuItem value="cashier">كاشير</MenuItem>
                <MenuItem value="admin">مدير</MenuItem>
              </Select>
            </FormControl>

            <FormControlLabel
              control={
                <Switch
                  checked={formData.isActive}
                  onChange={(e) =>
                    handleInputChange("isActive", e.target.checked)
                  }
                />
              }
              label="نشط"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>إلغاء</Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={submitting}
          >
            {submitting ? (
              <CircularProgress size={20} />
            ) : editingUser ? (
              "تحديث"
            ) : (
              "إضافة"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default Users;
