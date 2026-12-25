import nodemailer from "nodemailer";

let transporter;

export function getMailMode() {
  const production = process.env.NODE_ENV === "production";

  const mode =
    process.env.MAIL_MODE ||
    (production ? "smtp" : "preview");

  if (!["preview", "smtp"].includes(mode)) {
    throw new Error("Invalid MAIL_MODE configuration.");
  }

  if (production && mode === "preview") {
    throw new Error(
      "Email preview mode is disabled in production.",
    );
  }

  return mode;
}

export function getMailFrom() {
  const from = process.env.MAIL_FROM;

  if (getMailMode() === "smtp" && !from) {
    throw new Error("MAIL_FROM is not configured.");
  }

  return from || "DevHire <no-reply@devhire.test>";
}

export function getMailTransporter() {
  if (transporter) return transporter;

  const mode = getMailMode();

  if (mode === "preview") {
    transporter = nodemailer.createTransport({
      jsonTransport: true,
    });

    return transporter;
  }

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    throw new Error(
      "SMTP credentials are not fully configured.",
    );
  }

  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error("Invalid SMTP port.");
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: {
      user,
      pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    tls: {
      minVersion: "TLSv1.2",
      rejectUnauthorized: true,
    },
  });

  return transporter;
}
