const { GoogleGenerativeAI } = require("@google/generative-ai");
const mongoose = require("mongoose");
const Invoice = require("../models/Invoice");
const { sendMail } = require("../config/mailer");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// The model can be changed from .env (GEMINI_MODEL) without touching code.
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

let cachedModel = null;

// Create the Gemini client lazily so a missing key returns a clear API error
// instead of crashing the whole server on startup.
const getModel = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing from .env");
  }

  if (!cachedModel) {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    cachedModel = genAI.getGenerativeModel({ model: GEMINI_MODEL });
  }

  return cachedModel;
};

// Clean AI JSON responses
const cleanJSON = (responseText) => {
  const cleaned = responseText
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fall back to the first {...} block if the model added extra text.
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("AI returned an invalid JSON response");
    return JSON.parse(match[0]);
  }
};

// PARSE INVOICE FROM TEXT
const parseInvoiceFromText = async (req, res) => {
  const { text } = req.body;

  if (!text || typeof text !== "string" || !text.trim()) {
    return res.status(400).json({
      message: "Text is required",
    });
  }

  try {
    const prompt = `
You are an expert invoice data extraction AI.

Extract all information from the invoice text below.

Return ONLY valid JSON. Do not include markdown or explanations.

Use exactly this structure:

{
  "invoiceNumber": "",
  "invoiceDate": "",
  "dueDate": "",
  "paymentTerms": "",
  "businessName": "",
  "businessEmail": "",
  "businessAddress": "",
  "businessPhone": "",
  "clientName": "",
  "email": "",
  "address": "",
  "phone": "",
  "items": [
    {
      "name": "",
      "quantity": 1,
      "unitPrice": 0,
      "taxPercent": 0
    }
  ],
  "notes": ""
}

EXTRACTION RULES:

1. Extract business information from Bill From.
2. Extract client information from Bill To.
3. Extract every invoice item.
4. Extract exact quantity, unit price and tax percentage.
5. Do not confuse tax percentage with tax amount.
6. If tax is unavailable, use 0.
7. Convert quantity, unitPrice and taxPercent into numbers.
8. Extract invoice number and payment terms.
9. Return dates in YYYY-MM-DD format whenever possible.
10. Do not invent missing information.
11. Use empty strings for missing text fields.
12. Use an empty array if no items are provided.
13. Preserve exact business and client names.
14. Do not calculate totals. The application calculates totals.

INVOICE TEXT:
${text}
`;

    const result = await getModel().generateContent(prompt);
    const responseText = result.response.text();

    const parsedData = cleanJSON(responseText);

    const normalizedData = {
      invoiceNumber: parsedData.invoiceNumber ?? "",
      invoiceDate: parsedData.invoiceDate ?? "",
      dueDate: parsedData.dueDate ?? "",
      paymentTerms: parsedData.paymentTerms ?? "Net 15",

      businessName: parsedData.businessName ?? "",
      businessEmail: parsedData.businessEmail ?? "",
      businessAddress: parsedData.businessAddress ?? "",
      businessPhone: parsedData.businessPhone ?? "",

      clientName: parsedData.clientName ?? "",
      email: parsedData.email ?? "",
      address: parsedData.address ?? "",
      phone: parsedData.phone ?? "",

      items: Array.isArray(parsedData.items)
        ? parsedData.items.map((item) => ({
            name: item.name ?? "",
            quantity: Number(item.quantity ?? 1),
            unitPrice: Number(item.unitPrice ?? item.price ?? 0),
            taxPercent: Number(item.taxPercent ?? 0),
          }))
        : [],

      notes: parsedData.notes ?? "",
    };

    return res.status(200).json(normalizedData);
  } catch (error) {
    console.error("AI invoice parsing error:", error);

    return res.status(500).json({
      message: "Failed to parse invoice",
      details: error.message,
    });
  }
};

// GENERATE REMINDER EMAIL
const generateReminderEmail = async (req, res) => {
  const { invoiceId } = req.body;

  if (!invoiceId) {
    return res.status(400).json({
      message: "Invoice ID is required",
    });
  }

  try {
    if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
      return res.status(404).json({
        message: "Invoice not found",
      });
    }

    // Only allow reminders for the logged-in user's own invoices.
    const invoice = await Invoice.findOne({
      _id: invoiceId,
      user: req.user._id,
    });

    if (!invoice) {
      return res.status(404).json({
        message: "Invoice not found",
      });
    }

    // Get actual company information
    const companyName =
      invoice.billFrom?.businessName || "Our Company";

    const companyEmail =
      invoice.billFrom?.email || "";

    const companyPhone =
      invoice.billFrom?.phone || "";

    const companyAddress =
      invoice.billFrom?.address || "";

    // Get actual client information
    const clientName =
      invoice.billTo?.clientName || "Valued Client";

    const invoiceNumber =
      invoice.invoiceNumber || "N/A";

    const amount =
      Number(invoice.total || 0).toFixed(2);

    const dueDate = invoice.dueDate
      ? new Date(invoice.dueDate).toLocaleDateString()
      : "";

    const prompt = `
You are a professional business communication assistant.

Generate a polite, professional invoice payment reminder email.

Use the following REAL invoice information:

COMPANY NAME: ${companyName}
COMPANY EMAIL: ${companyEmail}
COMPANY PHONE: ${companyPhone}
COMPANY ADDRESS: ${companyAddress}

CLIENT NAME: ${clientName}
INVOICE NUMBER: ${invoiceNumber}
OUTSTANDING AMOUNT: $${amount} USD
DUE DATE: ${dueDate || "Not specified"}

IMPORTANT INSTRUCTIONS:

1. Start with "Subject:" followed by a professional email subject.
2. Address the client using their actual name.
3. Mention the actual invoice number.
4. Mention the outstanding amount in USD.
5. Politely request payment.
6. Mention the due date only if available.
7. End the email with "Best regards,".
8. Sign using the actual company name: ${companyName}.
9. Include the actual company email and phone if available.
10. Never write placeholders such as:
   [Your Name]
   [Your Company Name]
   [Your Title]
   [Your Contact Information]
11. Never invent company or client information.
12. Keep the email concise and professional.
13. Return only the email text.

The signature MUST use ${companyName}.
`;

    const result = await getModel().generateContent(prompt);

    const reminderText = result.response.text().trim();

    return res.status(200).json({
      reminderText,
      recipientEmail: invoice.billTo?.email || "",
    });

  } catch (error) {
    console.error("Reminder generation error:", error);

    return res.status(500).json({
      message: "Failed to generate reminder email",
      details: error.message,
    });
  }
};

// Turn SMTP failures into a message the user can act on.
const describeMailError = (error) => {
  if (error.code === "SMTP_NOT_CONFIGURED") {
    return {
      status: 503,
      message:
        "Email sending isn't set up on the server. Add SMTP_USER and SMTP_PASS to the environment variables (in Vercel: Settings → Environment Variables) and redeploy.",
    };
  }
  if (error.code === "EAUTH" || error.responseCode === 535 || error.responseCode === 534) {
    return {
      status: 502,
      message:
        "The email server rejected the login. For Gmail, SMTP_PASS must be a 16-character App Password (myaccount.google.com/apppasswords), not your normal password, and SMTP_USER must be the same Gmail address.",
    };
  }
  if (["ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS", "ECONNREFUSED"].includes(error.code)) {
    return {
      status: 502,
      message: "Could not connect to the email server. Check SMTP_HOST and SMTP_PORT.",
    };
  }
  if (error.code === "EENVELOPE") {
    return { status: 400, message: `The email address was rejected: ${error.message}` };
  }
  return { status: 500, message: `Failed to send reminder email: ${error.message}` };
};

// SEND REMINDER EMAIL TO THE CLIENT
// The recipient is always the client email stored on the invoice, never one
// sent by the browser, so this endpoint can't be used to email arbitrary people.
const sendReminderEmail = async (req, res) => {
  const { invoiceId, reminderText } = req.body;

  if (!invoiceId || typeof reminderText !== "string" || !reminderText.trim()) {
    return res.status(400).json({ message: "Invoice ID and reminder text are required" });
  }

  try {
    if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    const invoice = await Invoice.findOne({ _id: invoiceId, user: req.user._id });
    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    const to = (invoice.billTo?.email || "").trim();
    if (!EMAIL_RE.test(to)) {
      return res.status(400).json({
        message: "This invoice has no valid client email. Add one to the invoice first.",
      });
    }

    // Pull the "Subject:" line the AI writes at the top out of the body.
    let subject = `Payment reminder: Invoice ${invoice.invoiceNumber || ""}`.trim();
    let body = reminderText.trim();
    const subjectMatch = body.match(/^\**\s*Subject\s*:\s*\**\s*(.+)$/im);
    if (subjectMatch && subjectMatch.index < 5) {
      subject = subjectMatch[1].replace(/\*+/g, "").trim() || subject;
      body = body.slice(subjectMatch.index + subjectMatch[0].length).trim();
    }

    // Replies go to the business, not to the app's sending account.
    const replyTo = invoice.billFrom?.email || req.user.email;
    const senderName = invoice.billFrom?.businessName || req.user.businessName || req.user.name;
    const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER;

    await sendMail({
      to,
      subject,
      text: body,
      replyTo: EMAIL_RE.test(replyTo || "") ? replyTo : undefined,
      from: senderName ? { name: senderName, address: fromAddress } : fromAddress,
    });

    return res.status(200).json({ message: `Reminder sent to ${to}`, to });
  } catch (error) {
    console.error("Send reminder error:", error);
    const { status, message } = describeMailError(error);
    return res.status(status).json({ message, details: error.message });
  }
};

// CHAT ABOUT THE LOGGED-IN USER'S INVOICES
const CHAT_MAX_MESSAGE = 1000;
const CHAT_MAX_TURNS = 6;
const CHAT_MAX_INVOICES = 200;

const toDay = (date) => (date ? new Date(date).toISOString().slice(0, 10) : "none");

const chatAboutInvoices = async (req, res) => {
  const { message, history } = req.body;

  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ message: "Message is required" });
  }
  if (message.length > CHAT_MAX_MESSAGE) {
    return res
      .status(400)
      .json({ message: `Message must be ${CHAT_MAX_MESSAGE} characters or fewer` });
  }

  try {
    const invoices = await Invoice.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(CHAT_MAX_INVOICES)
      .select("invoiceNumber billTo.clientName total status invoiceDate dueDate")
      .lean();

    const summary = invoices.length
      ? invoices
          .map(
            (inv) =>
              `${inv.invoiceNumber || "N/A"} | ${inv.billTo?.clientName || "Unknown"} | ${Number(
                inv.total || 0
              ).toFixed(2)} | ${inv.status || "UnPaid"} | ${toDay(inv.invoiceDate)} | ${toDay(
                inv.dueDate
              )}`
          )
          .join("\n")
      : "(no invoices)";

    const systemPrompt = `You are an assistant inside an invoicing app. You answer questions about the user's own invoices.
Today's date: ${toDay(new Date())}

The user's invoices (newest first, up to ${CHAT_MAX_INVOICES}), one per line:
invoice number | client | total | status | issue date | due date
${summary}

Rules:
- Answer only from this data. Never invent numbers, invoices or clients.
- If the data doesn't contain the answer, say so.
- An unpaid invoice whose due date is before today is overdue.
- Keep it short.`;

    // Previous turns from the browser: only the last few, only text, only valid roles.
    const contents = (Array.isArray(history) ? history : [])
      .slice(-CHAT_MAX_TURNS)
      .filter(
        (turn) =>
          turn &&
          (turn.role === "user" || turn.role === "assistant") &&
          typeof turn.content === "string" &&
          turn.content.trim()
      )
      .map((turn) => ({
        role: turn.role === "assistant" ? "model" : "user",
        parts: [{ text: turn.content.slice(0, CHAT_MAX_MESSAGE) }],
      }));

    // Gemini expects the conversation to start with a user turn.
    while (contents.length && contents[0].role !== "user") contents.shift();
    contents.push({ role: "user", parts: [{ text: message.trim() }] });

    const result = await getModel().generateContent({
      systemInstruction: { role: "system", parts: [{ text: systemPrompt }] },
      contents,
    });

    const reply = result.response.text().trim();
    return res.status(200).json({ reply });
  } catch (error) {
    console.error("AI chat error:", error);
    return res
      .status(500)
      .json({ message: "Sorry, the assistant couldn't answer right now. Please try again." });
  }
};

// DASHBOARD SUMMARY AND AI INSIGHTS
const getDashboardSummary = async (req, res) => {
  try {
    const invoices = await Invoice.find({
      user: req.user._id,
    });

    if (invoices.length === 0) {
      return res.status(200).json({
        insights: [
          "No invoice data available to generate insights.",
        ],
      });
    }

    const paidInvoices = invoices.filter(
      (inv) => inv.status === "Paid"
    );

    const unpaidInvoices = invoices.filter(
      (inv) => inv.status !== "Paid"
    );

    const totalRevenue = paidInvoices.reduce(
      (acc, inv) => acc + (Number(inv.total) || 0),
      0
    );

    const totalOutstanding = unpaidInvoices.reduce(
      (acc, inv) => acc + (Number(inv.total) || 0),
      0
    );

    const dataSummary = `
Total invoices: ${invoices.length}
Paid invoices: ${paidInvoices.length}
Unpaid invoices: ${unpaidInvoices.length}
Total revenue: ${totalRevenue.toFixed(2)}
Outstanding amount: ${totalOutstanding.toFixed(2)}
`;

    const prompt = `
You are a financial analyst.

Analyze the following invoice data and provide
2-3 actionable business insights.

Return ONLY valid JSON:

{
  "insights": ["insight 1", "insight 2"]
}

DATA:
${dataSummary}
`;

    const result = await getModel().generateContent(prompt);
    const responseText = result.response.text();

    const parsedData = cleanJSON(responseText);

    const insights = Array.isArray(parsedData.insights)
      ? parsedData.insights.filter((insight) => typeof insight === "string")
      : [];

    return res.status(200).json({ insights });
  } catch (error) {
    console.error("Dashboard AI error:", error);

    return res.status(500).json({
      message: "Failed to generate dashboard insights",
      details: error.message,
    });
  }
};

module.exports = {
  parseInvoiceFromText,
  generateReminderEmail,
  sendReminderEmail,
  chatAboutInvoices,
  getDashboardSummary,
};
