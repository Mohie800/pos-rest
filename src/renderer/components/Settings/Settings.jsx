import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Grid,
  Divider,
  Alert,
  Snackbar,
  CircularProgress,
  Card,
  CardContent,
  CardHeader,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from "@mui/material";
import {
  Save as SaveIcon,
  Restaurant as RestaurantIcon,
  Settings as SettingsIcon,
  Receipt as ReceiptIcon,
  ExpandMore as ExpandMoreIcon,
  Refresh as RefreshIcon,
} from "@mui/icons-material";

function Settings() {
  const [settings, setSettings] = useState({
    restaurant_name: "",
    restaurant_address: "",
    restaurant_phone: "",
    tax_rate: "",
    currency: "",
    receipt_footer: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [expanded, setExpanded] = useState("restaurant");

  useEffect(() => {
    // Wait for electronAPI to be available
    const checkAPIAndLoadSettings = async () => {
      let attempts = 0;
      const maxAttempts = 10;

      while (attempts < maxAttempts) {
        if (window.electronAPI && window.electronAPI.getSettings) {
          loadSettings();
          return;
        }

        console.log(`Waiting for electronAPI... attempt ${attempts + 1}`);
        await new Promise((resolve) => setTimeout(resolve, 100));
        attempts++;
      }

      // If we get here, electronAPI is not available
      setLoading(false);
      setSnackbar({
        open: true,
        message: "خطأ: API غير متوفر. يرجى إعادة تشغيل التطبيق",
        severity: "error",
      });
    };

    checkAPIAndLoadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);

      console.log("Calling electronAPI.getSettings...");
      const result = await window.electronAPI.getSettings();
      console.log("Settings result:", result);

      if (result.success) {
        setSettings({
          restaurant_name: result.data.restaurant_name || "",
          restaurant_address: result.data.restaurant_address || "",
          restaurant_phone: result.data.restaurant_phone || "",
          tax_rate: result.data.tax_rate || "",
          currency: result.data.currency || "",
          receipt_footer: result.data.receipt_footer || "",
        });
      } else {
        console.error("Settings loading failed:", result.error);
        setSnackbar({
          open: true,
          message: `فشل في تحميل الإعدادات: ${result.error || "خطأ غير معروف"}`,
          severity: "error",
        });
      }
    } catch (error) {
      console.error("Error in loadSettings:", error);
      setSnackbar({
        open: true,
        message: `خطأ في تحميل الإعدادات: ${error.message}`,
        severity: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (key, value) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      // Check if electronAPI is available
      if (!window.electronAPI || !window.electronAPI.updateSettings) {
        console.error("electronAPI.updateSettings is not available");
        setSnackbar({
          open: true,
          message: "خطأ: API غير متوفر. يرجى إعادة تشغيل التطبيق",
          severity: "error",
        });
        return;
      }

      console.log("Saving settings:", settings);
      const result = await window.electronAPI.updateSettings(settings);
      console.log("Save result:", result);

      if (result.success) {
        setSnackbar({
          open: true,
          message: result.message || "تم حفظ الإعدادات بنجاح",
          severity: "success",
        });
      } else {
        console.error("Settings save failed:", result.error);
        setSnackbar({
          open: true,
          message: `فشل في حفظ الإعدادات: ${result.error || "خطأ غير معروف"}`,
          severity: "error",
        });
      }
    } catch (error) {
      console.error("Error in handleSave:", error);
      setSnackbar({
        open: true,
        message: `خطأ في حفظ الإعدادات: ${error.message}`,
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAccordionChange = (panel) => (event, isExpanded) => {
    setExpanded(isExpanded ? panel : false);
  };

  const closeSnackbar = () => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "400px",
        }}
      >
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
          الإعدادات
        </Typography>
        <Box sx={{ display: "flex", gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadSettings}
            disabled={loading}
          >
            تحديث
          </Button>
          <Button
            variant="contained"
            startIcon={<SaveIcon />}
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? <CircularProgress size={20} /> : "حفظ الإعدادات"}
          </Button>
        </Box>
      </Box>

      <Box sx={{ width: "100%" }}>
        {/* Restaurant Information */}
        <Accordion
          expanded={expanded === "restaurant"}
          onChange={handleAccordionChange("restaurant")}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <RestaurantIcon color="primary" />
              <Typography variant="h6">معلومات المطعم</Typography>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="اسم المطعم"
                  value={settings.restaurant_name}
                  onChange={(e) =>
                    handleInputChange("restaurant_name", e.target.value)
                  }
                  variant="outlined"
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="رقم الهاتف"
                  value={settings.restaurant_phone}
                  onChange={(e) =>
                    handleInputChange("restaurant_phone", e.target.value)
                  }
                  variant="outlined"
                />
              </Grid>
              <Grid size={12}>
                <TextField
                  fullWidth
                  label="عنوان المطعم"
                  value={settings.restaurant_address}
                  onChange={(e) =>
                    handleInputChange("restaurant_address", e.target.value)
                  }
                  variant="outlined"
                  multiline
                  rows={2}
                />
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        {/* System Settings */}
        <Accordion
          expanded={expanded === "system"}
          onChange={handleAccordionChange("system")}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <SettingsIcon color="primary" />
              <Typography variant="h6">إعدادات النظام</Typography>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="معدل الضريبة (%)"
                  type="number"
                  value={settings.tax_rate}
                  onChange={(e) =>
                    handleInputChange("tax_rate", e.target.value)
                  }
                  variant="outlined"
                  inputProps={{ min: 0, max: 100, step: 0.01 }}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>العملة</InputLabel>
                  <Select
                    value={settings.currency}
                    label="العملة"
                    onChange={(e) =>
                      handleInputChange("currency", e.target.value)
                    }
                  >
                    <MenuItem value="جنيه سودني">جنيه سودني</MenuItem>
                    <MenuItem value="ريال سعودي">ريال سعودي</MenuItem>
                    <MenuItem value="درهم إماراتي">درهم إماراتي</MenuItem>
                    <MenuItem value="دينار كويتي">دينار كويتي</MenuItem>
                    <MenuItem value="دولار أمريكي">دولار أمريكي</MenuItem>
                    <MenuItem value="يورو">يورو</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        {/* Receipt Settings */}
        <Accordion
          expanded={expanded === "receipt"}
          onChange={handleAccordionChange("receipt")}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <ReceiptIcon color="primary" />
              <Typography variant="h6">إعدادات الفاتورة</Typography>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={3}>
              <Grid size={12}>
                <TextField
                  fullWidth
                  label="تذييل الفاتورة"
                  value={settings.receipt_footer}
                  onChange={(e) =>
                    handleInputChange("receipt_footer", e.target.value)
                  }
                  variant="outlined"
                  multiline
                  rows={3}
                  placeholder="رسالة تظهر في أسفل الفاتورة"
                />
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>
      </Box>

      {/* Preview Card */}
      <Card sx={{ mt: 3 }}>
        <CardHeader title="معاينة الإعدادات" />
        <CardContent>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography variant="subtitle2" color="text.secondary">
                اسم المطعم:
              </Typography>
              <Typography variant="body1">
                {settings.restaurant_name || "غير محدد"}
              </Typography>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography variant="subtitle2" color="text.secondary">
                رقم الهاتف:
              </Typography>
              <Typography variant="body1">
                {settings.restaurant_phone || "غير محدد"}
              </Typography>
            </Grid>
            <Grid size={12}>
              <Typography variant="subtitle2" color="text.secondary">
                العنوان:
              </Typography>
              <Typography variant="body1">
                {settings.restaurant_address || "غير محدد"}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="subtitle2" color="text.secondary">
                معدل الضريبة:
              </Typography>
              <Typography variant="body1">
                {settings.tax_rate ? `${settings.tax_rate}%` : "غير محدد"}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="subtitle2" color="text.secondary">
                العملة:
              </Typography>
              <Typography variant="body1">
                {settings.currency || "غير محدد"}
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={closeSnackbar}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={closeSnackbar}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default Settings;
