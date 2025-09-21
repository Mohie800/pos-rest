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
} from "@mui/material";

function ActivationScreen({ onActivation }) {
  const [activationCode, setActivationCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleActivation = async () => {
    if (!activationCode.trim()) {
      setError("يرجى إدخال رمز التفعيل");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await window.electronAPI.activateApp(activationCode);

      if (result.success) {
        onActivation();
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError("حدث خطأ أثناء التفعيل. يرجى المحاولة مرة أخرى.");
    } finally {
      setLoading(false);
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
        <Card sx={{ width: "100%", maxWidth: 400 }}>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h4" align="center" gutterBottom>
              تفعيل البرنامج
            </Typography>

            <Typography
              variant="body1"
              align="center"
              color="text.secondary"
              sx={{ mb: 3 }}
            >
              يرجى إدخال رمز التفعيل لبدء استخدام البرنامج
            </Typography>

            {error && (
              <div dir="rtl">
                <Alert severity="error" sx={{ mb: 2 }}>
                  {error}
                </Alert>
              </div>
            )}

            <TextField
              fullWidth
              label="رمز التفعيل"
              value={activationCode}
              onChange={(e) => setActivationCode(e.target.value)}
              sx={{ mb: 3 }}
              disabled={loading}
              placeholder="أدخل رمز التفعيل المكون من 16 رقم"
            />

            <Button
              fullWidth
              variant="contained"
              size="large"
              onClick={handleActivation}
              disabled={loading}
            >
              {loading ? <CircularProgress size={24} /> : "تفعيل"}
            </Button>

            <Typography
              variant="caption"
              display="block"
              align="center"
              sx={{ mt: 2 }}
            >
              ملاحظة: يتطلب التفعيل اتصال بالإنترنت لمرة واحدة فقط
            </Typography>
          </CardContent>
        </Card>
      </Box>
    </Container>
  );
}

export default ActivationScreen;
