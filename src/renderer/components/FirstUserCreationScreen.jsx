import React, { useState } from "react";
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Alert,
  CircularProgress,
  Container,
  InputAdornment,
  IconButton,
} from "@mui/material";
import {
  Visibility,
  VisibilityOff,
  Person,
  Lock,
  Email,
} from "@mui/icons-material";

function FirstUserCreationScreen({ onUserCreated }) {
  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleInputChange = (field) => (event) => {
    setFormData({
      ...formData,
      [field]: event.target.value,
    });
    // Clear error when user starts typing
    if (error) setError("");
  };

  const handleCreateUser = async () => {
    // Validation
    if (!formData.fullName.trim()) {
      setError("يرجى إدخال الاسم الكامل");
      return;
    }
    if (!formData.username.trim()) {
      setError("يرجى إدخال اسم المستخدم");
      return;
    }
    if (!formData.password.trim()) {
      setError("يرجى إدخال كلمة المرور");
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError("كلمة المرور وتأكيد كلمة المرور غير متطابقين");
      return;
    }
    if (formData.password.length < 6) {
      setError("كلمة المرور يجب أن تكون 6 أحرف على الأقل");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const userData = {
        fullName: formData.fullName,
        username: formData.username,
        password: formData.password,
        role: "admin", // First user is always admin
      };

      const result = await window.electronAPI.createUser(userData);

      if (result.success) {
        onUserCreated(result.data);
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError("حدث خطأ أثناء إنشاء المستخدم. يرجى المحاولة مرة أخرى.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (event) => {
    if (event.key === "Enter") {
      handleCreateUser();
    }
  };

  return (
    <Container maxWidth="sm">
      <Box
        display="flex"
        flexDirection="column"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
      >
        <Card sx={{ width: "100%", maxWidth: 500 }}>
          <CardContent sx={{ p: 4 }}>
            <Box textAlign="center" mb={3}>
              <Typography variant="h4" gutterBottom>
                إنشاء حساب المدير
              </Typography>
              <Typography variant="body1" color="text.secondary">
                أنشئ أول حساب مدير للنظام
              </Typography>
            </Box>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <TextField
              fullWidth
              label="الاسم الكامل"
              value={formData.fullName}
              onChange={handleInputChange("fullName")}
              onKeyPress={handleKeyPress}
              sx={{ mb: 2 }}
              disabled={loading}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Person />
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              fullWidth
              label="اسم المستخدم"
              value={formData.username}
              onChange={handleInputChange("username")}
              onKeyPress={handleKeyPress}
              sx={{ mb: 2 }}
              disabled={loading}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Person />
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              fullWidth
              label="كلمة المرور"
              type={showPassword ? "text" : "password"}
              value={formData.password}
              onChange={handleInputChange("password")}
              onKeyPress={handleKeyPress}
              sx={{ mb: 2 }}
              disabled={loading}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Lock />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              fullWidth
              label="تأكيد كلمة المرور"
              type={showConfirmPassword ? "text" : "password"}
              value={formData.confirmPassword}
              onChange={handleInputChange("confirmPassword")}
              onKeyPress={handleKeyPress}
              sx={{ mb: 3 }}
              disabled={loading}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Lock />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      edge="end"
                    >
                      {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <Button
              fullWidth
              variant="contained"
              size="large"
              onClick={handleCreateUser}
              disabled={loading}
              sx={{ mb: 2 }}
            >
              {loading ? <CircularProgress size={24} /> : "إنشاء حساب المدير"}
            </Button>

            <Typography
              variant="caption"
              display="block"
              align="center"
              color="text.secondary"
            >
              هذا المستخدم سيكون له صلاحيات المدير الكاملة
            </Typography>
          </CardContent>
        </Card>
      </Box>
    </Container>
  );
}

export default FirstUserCreationScreen;
