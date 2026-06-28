// pages/api/getVacationDays.js
export default async function handler(req, res) {
  try {
    const sheetId = process.env.GOOGLE_SHEET_ID_VACATION; // separate sheet ID for vacation days
    const apiKey = process.env.GOOGLE_API_KEY;             // shared API key
    const range = "Sheet1!A2:A"; // adjust if vacation days are in a different column

    if (!sheetId || !apiKey) {
      return res.status(500).json({ error: "Missing Google Sheets environment variables" });
    }

    const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${range}?key=${apiKey}`;
    const response = await fetch(url);

    if (!response.ok) {
      return res.status(response.status).json({ error: `Google Sheets API error: ${response.statusText}` });
    }

    const data = await response.json();

    // data.values is an array of arrays: [[ '2026-02-15' ], [ '2026-02-22' ], ...]
    const vacationDays = (data.values || []).map(row => row[0]).filter(Boolean);

    res.status(200).json({ vacationDays });
  } catch (err) {
    console.error("Error fetching vacation days:", err);
    res.status(500).json({ error: "Failed to fetch vacation days" });
  }
}
