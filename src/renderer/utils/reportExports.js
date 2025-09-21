// Helper function to generate comprehensive PDF reports
import jsPDF from "jspdf";
import reshapeArabic from "arabic-persian-reshaper";
import html2pdf from "html2pdf.js";

// Alternative PDF generation using HTML for better Arabic support
export const generateHTMLPDFReport = (
  salesData,
  itemsData,
  usersData,
  period
) => {
  // Helper function to format currency
  const formatCurrency = (amount) => {
    return `${parseFloat(amount || 0).toFixed(2)} SDG`;
  };

  // Helper function to format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("ar-SD");
  };

  // Create HTML content with proper Arabic styling
  const htmlContent = `
    <div style="
      font-family: 'Tajawal', Arial, sans-serif;
      direction: rtl;
      text-align: right;
      line-height: 1.6;
      color: #333;
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
    ">
      <style>
        .header { text-align: center; margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: bold; color: #2c3e50; margin-bottom: 10px; }
        .subtitle { font-size: 14px; color: #7f8c8d; margin-bottom: 5px; }
        .section { margin-bottom: 25px; }
        .section-title { font-size: 18px; font-weight: bold; color: #34495e; margin-bottom: 15px; border-bottom: 2px solid #3498db; padding-bottom: 5px; }
        .summary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px; }
        .summary-item { background: #f8f9fa; padding: 15px; border-radius: 5px; text-align: center; }
        .summary-value { font-size: 20px; font-weight: bold; color: #2980b9; }
        .summary-label { font-size: 12px; color: #6c757d; margin-top: 5px; }
        .item-list { margin-bottom: 15px; }
        .item { margin-bottom: 12px; padding: 10px; background: #ffffff; border: 1px solid #dee2e6; border-radius: 3px; }
        .item-name { font-weight: bold; color: #2c3e50; font-size: 14px; }
        .item-details { font-size: 12px; color: #6c757d; margin-top: 3px; }
        .page-break { page-break-before: always; }
      </style>

      <div class="header">
        <div class="title">تقرير المبيعات</div>
        <div class="subtitle">تم إنتاجه في: ${formatDate(new Date())}</div>
        <div class="subtitle">الفترة: ${period.toUpperCase()}</div>
        <div class="subtitle">
          من ${formatDate(salesData.dateRange.startDate)} إلى ${formatDate(
    salesData.dateRange.endDate
  )}
        </div>
      </div>

      <div class="section">
        <div class="section-title">ملخص تنفيذي</div>
        <div class="summary-grid">
          <div class="summary-item">
            <div class="summary-value">${formatCurrency(
              salesData.summary.totalRevenue
            )}</div>
            <div class="summary-label">إجمالي الإيرادات</div>
          </div>
          <div class="summary-item">
            <div class="summary-value">${salesData.summary.totalOrders}</div>
            <div class="summary-label">إجمالي الطلبات</div>
          </div>
          <div class="summary-item">
            <div class="summary-value">${formatCurrency(
              salesData.summary.averageOrderValue
            )}</div>
            <div class="summary-label">متوسط قيمة الطلب</div>
          </div>
          <div class="summary-item">
            <div class="summary-value">${salesData.summary.cashOrders}</div>
            <div class="summary-label">طلبات كاش (${formatCurrency(
              salesData.summary.cashRevenue
            )})</div>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="section-title">الأصناف الأكثر مبيعاً</div>
        <div class="item-list">
          ${salesData.topSellingItems
            .slice(0, 10)
            .map(
              (item, index) => `
            <div class="item">
              <div class="item-name">${index + 1}. ${item.name}</div>
              <div class="item-details">
                الفئة: ${item.categoryName} | الكمية المباعة: ${
                item.quantity
              } | الإيراد: ${formatCurrency(item.revenue)}
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>

      <div class="section">
        <div class="section-title">أداء الفئات</div>
        <div class="item-list">
          ${salesData.categoryBreakdown
            .map(
              (category, index) => `
            <div class="item">
              <div class="item-name">${index + 1}. ${category.name}</div>
              <div class="item-details">
                الإيراد: ${formatCurrency(category.revenue)} | الكمية: ${
                category.quantity
              } | الطلبات: ${category.orders}
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>

      ${
        usersData && usersData.userPerformance.length > 0
          ? `
        <div class="section page-break">
          <div class="section-title">أداء المستخدمين</div>
          <div class="item-list">
            ${usersData.userPerformance
              .map(
                (user, index) => `
              <div class="item">
                <div class="item-name">${index + 1}. ${user.name}</div>
                <div class="item-details">
                  إجمالي الطلبات: ${
                    user.totalOrders
                  } | إجمالي الإيراد: ${formatCurrency(
                  user.totalRevenue
                )} | متوسط قيمة الطلب: ${formatCurrency(user.averageOrderValue)}
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      `
          : ""
      }

      ${
        salesData.dailyTrend && salesData.dailyTrend.length > 0
          ? `
        <div class="section page-break">
          <div class="section-title">الاتجاه اليومي للمبيعات</div>
          <div class="item-list">
            ${salesData.dailyTrend
              .map(
                (day) => `
              <div class="item">
                <div class="item-name">${formatDate(day.date)}</div>
                <div class="item-details">
                  الإيراد: ${formatCurrency(day.revenue)} | الطلبات: ${
                  day.orders
                }
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      `
          : ""
      }

      <div style="text-align: center; margin-top: 50px; font-size: 12px; color: #6c757d;">
        تم إنتاجه بواسطة نظام نقاط البيع
      </div>
    </div>
  `;

  // Configure html2pdf options
  const opt = {
    margin: 1,
    filename: `sales-report-${period}-${new Date()
      .toISOString()
      .slice(0, 10)}.pdf`,
    image: { type: "jpeg", quality: 0.98 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      allowTaint: true,
    },
    jsPDF: {
      unit: "in",
      format: "a4",
      orientation: "portrait",
    },
  };

  // Generate and download PDF
  return html2pdf().set(opt).from(htmlContent).save();
};

export const generateDetailedPDFReport = (
  salesData,
  itemsData,
  usersData,
  period
) => {
  const pdf = new jsPDF();

  // Set up Arabic support with proper font
  // Use Times font which has better Unicode support than Arial
  pdf.setFont("times");

  // Helper function to handle Arabic text properly
  const processArabicText = (text) => {
    if (!text) return "";
    // Reshape Arabic text for proper display
    try {
      const reshaped = reshapeArabic(text.toString());
      return reshaped;
    } catch (error) {
      console.warn("Error reshaping Arabic text:", error);
      return text.toString();
    }
  };

  let yPosition = 20;
  const lineHeight = 10;
  const pageWidth = pdf.internal.pageSize.width;
  const margin = 20;

  // Helper function to add text and manage page breaks
  const addText = (text, fontSize = 10, isBold = false) => {
    if (yPosition > 270) {
      pdf.addPage();
      yPosition = 20;
    }

    pdf.setFontSize(fontSize);
    if (isBold) {
      pdf.setFont("times", "bold");
    } else {
      pdf.setFont("times", "normal");
    }

    // Process Arabic text properly
    const processedText = processArabicText(text);
    pdf.text(processedText, margin, yPosition);
    yPosition += lineHeight;
  };

  // Helper function to format currency
  const formatCurrency = (amount) => {
    return `${parseFloat(amount || 0).toFixed(2)} SDG`;
  };

  // Helper function to format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US");
  };

  // Title and Header
  addText("SALES REPORT", 20, true);
  addText(`Generated on: ${new Date().toLocaleDateString("en-US")}`, 10);
  addText(`Period: ${period.toUpperCase()}`, 12, true);
  addText(
    `Date Range: ${formatDate(salesData.dateRange.startDate)} - ${formatDate(
      salesData.dateRange.endDate
    )}`,
    10
  );

  yPosition += 10;

  // Executive Summary
  addText("EXECUTIVE SUMMARY", 16, true);
  addText(
    `Total Revenue: ${formatCurrency(salesData.summary.totalRevenue)}`,
    12
  );
  addText(`Total Orders: ${salesData.summary.totalOrders}`, 12);
  addText(
    `Average Order Value: ${formatCurrency(
      salesData.summary.averageOrderValue
    )}`,
    12
  );
  addText(
    `Cash Orders: ${salesData.summary.cashOrders} (${formatCurrency(
      salesData.summary.cashRevenue
    )})`,
    10
  );
  addText(
    `Bank Orders: ${salesData.summary.bankOrders} (${formatCurrency(
      salesData.summary.bankRevenue
    )})`,
    10
  );

  yPosition += 10;

  // Top Selling Items
  addText("TOP SELLING ITEMS", 16, true);
  salesData.topSellingItems.slice(0, 10).forEach((item, index) => {
    addText(`${index + 1}. ${processArabicText(item.name)}`, 11, true);
    addText(`   Category: ${processArabicText(item.categoryName)}`, 9);
    addText(`   Quantity Sold: ${item.quantity}`, 9);
    addText(`   Revenue: ${formatCurrency(item.revenue)}`, 9);
    yPosition += 2;
  });

  yPosition += 10;

  // Category Performance
  addText("CATEGORY PERFORMANCE", 16, true);
  salesData.categoryBreakdown.forEach((category, index) => {
    addText(`${index + 1}. ${processArabicText(category.name)}`, 11, true);
    addText(`   Revenue: ${formatCurrency(category.revenue)}`, 9);
    addText(`   Quantity: ${category.quantity}`, 9);
    addText(`   Orders: ${category.orders}`, 9);
    yPosition += 2;
  });

  // Add new page for user performance if data exists
  if (usersData && usersData.userPerformance.length > 0) {
    pdf.addPage();
    yPosition = 20;

    addText("USER PERFORMANCE", 16, true);
    usersData.userPerformance.forEach((user, index) => {
      addText(`${index + 1}. ${processArabicText(user.name)}`, 11, true);
      addText(`   Total Orders: ${user.totalOrders}`, 9);
      addText(`   Total Revenue: ${formatCurrency(user.totalRevenue)}`, 9);
      addText(
        `   Average Order Value: ${formatCurrency(user.averageOrderValue)}`,
        9
      );
      yPosition += 2;
    });
  }

  // Add new page for sales trend if data exists
  if (salesData.dailyTrend && salesData.dailyTrend.length > 0) {
    pdf.addPage();
    yPosition = 20;

    addText("DAILY SALES TREND", 16, true);
    salesData.dailyTrend.forEach((day) => {
      addText(
        `${formatDate(day.date)}: ${formatCurrency(day.revenue)} (${
          day.orders
        } orders)`,
        10
      );
    });
  }

  // Footer with generation info
  const pageCount = pdf.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    pdf.setPage(i);
    pdf.setFontSize(8);
    pdf.text(`Page ${i} of ${pageCount}`, pageWidth - 40, 290);
    pdf.text("Generated by POS System", margin, 290);
  }

  return pdf;
};

export const exportToExcel = (salesData, itemsData, usersData) => {
  // This would require additional libraries like SheetJS
  // For now, we'll create a CSV export
  const createCSV = (data, headers) => {
    const csvContent = [
      headers.join(","),
      ...data.map((row) =>
        headers
          .map((header) => {
            const value =
              row[header.toLowerCase().replace(" ", "")] || row[header] || "";
            return `"${value}"`;
          })
          .join(",")
      ),
    ].join("\n");

    return csvContent;
  };

  // Sales summary CSV
  const salesHeaders = ["Date", "Revenue", "Orders"];
  const salesCSV = createCSV(salesData.dailyTrend || [], salesHeaders);

  // Top items CSV
  const itemsHeaders = ["Name", "Category", "Quantity", "Revenue"];
  const itemsCSV = createCSV(salesData.topSellingItems || [], itemsHeaders);

  // Download function with proper UTF-8 encoding for Arabic
  const downloadCSV = (content, filename) => {
    // Add UTF-8 BOM for proper Arabic character display
    const BOM = "\uFEFF";
    const blob = new Blob([BOM + content], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Download multiple CSV files
  downloadCSV(salesCSV, "sales-trend.csv");
  downloadCSV(itemsCSV, "top-items.csv");

  if (usersData && usersData.userPerformance) {
    const usersHeaders = [
      "Name",
      "Total Orders",
      "Total Revenue",
      "Average Order Value",
    ];
    const usersCSV = createCSV(usersData.userPerformance, usersHeaders);
    downloadCSV(usersCSV, "user-performance.csv");
  }
};
