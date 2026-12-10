const nodemailer = require("nodemailer");

let cachedTransporter = null;

// Built lazily so a missing SMTP config returns a clear API error instead of
// crashing the server on startup.
const getTransporter = () => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (!SMTP_USER || !SMTP_PASS) {
    throw new Error(
      "Email sending is not configured. Add SMTP_USER and SMTP_PASS (and optionally SMTP_HOST, SMTP_PORT) to .env"
    );
  }

  if (!cachedTransporter) {
    const port = Number(SMTP_PORT) || 465;
    cachedTransporter = nodemailer.createTransport({
      host: SMTP_HOST || "smtp.gmail.com",
      port,
      secure: port === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
  }

  return cachedTransporter;
};

const sendMail = (options) =>
  getTransporter().sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    ...options,
  });

module.exports = { sendMail };
