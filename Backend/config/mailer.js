const nodemailer = require("nodemailer");

let cachedTransporter = null;

// Built lazily so a missing SMTP config returns a clear API error instead of
// crashing the server on startup.
const getTransporter = () => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (!SMTP_USER || !SMTP_PASS) {
    const error = new Error("SMTP_USER and SMTP_PASS are not set");
    error.code = "SMTP_NOT_CONFIGURED";
    throw error;
  }

  if (!cachedTransporter) {
    const port = Number(SMTP_PORT) || 465;
    cachedTransporter = nodemailer.createTransport({
      host: (SMTP_HOST || "smtp.gmail.com").trim(),
      port,
      secure: port === 465,
      // Gmail shows App Passwords with spaces; strip them so a pasted value works.
      auth: { user: SMTP_USER.trim(), pass: SMTP_PASS.replace(/\s+/g, "") },
      // Fail fast instead of hitting the serverless function timeout.
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }

  return cachedTransporter;
};

const sendMail = async (options) =>
  getTransporter().sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    ...options,
  });

module.exports = { sendMail };
