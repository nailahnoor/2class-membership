// pages/api/validateCoupon.js
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { code, email } = req.body;

  const validCouponName = "NEWSTUDENT";
  const validCouponId = "DED3tRfX";

  // ✅ STRICT case-sensitive match (must be exactly NEWSTUDENT)
  if (!code || code.trim() !== validCouponName) {
    return res.status(400).json({ valid: false, error: "Invalid coupon code." });
  }

  if (!email || !email.trim()) {
    return res.status(400).json({ valid: false, error: "Please complete all required fields before applying a coupon code." });
  }

  try {
    const sheetId = process.env.GOOGLE_SHEET_ID_COUPON; // separate sheet ID for coupon check
    const apiKey = process.env.GOOGLE_API_KEY;          // same API key as getVacationDays
    const sheetName = "stripe summary";

    if (!sheetId || !apiKey) {
      return res.status(500).json({ valid: false, error: "Missing Google Sheets environment variables" });
    }

    const range = `${sheetName}!F2:F`; // column F (emails)
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${range}?key=${apiKey}`;

    const response = await fetch(url);
    if (!response.ok) {
      return res.status(response.status).json({ valid: false, error: "Failed to fetch Google Sheet." });
    }

    const data = await response.json();

    // data.values is array of arrays: [[email1], [email2], ...]
    const emails = (data.values || [])
      .map(row => row[0]?.toLowerCase())
      .filter(Boolean);

    if (emails.includes(email.trim().toLowerCase())) {
      return res.status(400).json({
        valid: false,
        error: "This coupon code is only valid for new students."
      });
    }

    // ✅ All checks passed
    return res.status(200).json({ valid: true, couponId: validCouponId });

  } catch (err) {
    console.error("Error checking coupon/email:", err);
    return res.status(500).json({ valid: false, error: "Server error. Try again." });
  }
}
