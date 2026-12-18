const nodemailer = require('nodemailer');

// Create reusable transporter using SMTP settings from environment variables
// Required env vars:
// SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, FROM_EMAIL
// Optionally: SMTP_SECURE ("true" for port 465) and SMTP_NAME for display name.

let transporter;

function getTransporter() {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_SECURE } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
    throw new Error('Missing SMTP configuration environment variables');
  }
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: parseInt(SMTP_PORT, 10),
    secure: SMTP_SECURE === 'true', // true for 465, false for other ports
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
  return transporter;
}

async function sendEmail({ to, subject, html, text }) {
  const { FROM_EMAIL, SMTP_NAME } = process.env;
  const from = SMTP_NAME ? `${SMTP_NAME} <${FROM_EMAIL}>` : FROM_EMAIL;
  if (!from) throw new Error('Missing FROM_EMAIL env var');
  const mailOptions = { from, to, subject, html, text };
  const transporterInstance = getTransporter();
  return transporterInstance.sendMail(mailOptions);
}

module.exports = { sendEmail };
