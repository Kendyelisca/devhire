import "dotenv/config";
import nodemailer from "nodemailer";

let transporter;

const production = process.env.NODE_ENV === "production";

export function getMailMode() {
  const mode = (
    process.env.MAIL_MODE ||
    (production ? "smtp" : "preview")
  ).trim().toLowerCase();

  if (!["preview", "smtp"].includes(mode)) {
    throw new Error("Invalid MAIL_MODE configuration.");
  }

  if (production && mode !== "smtp") {
    throw new Error(
      "Production email delivery requires SMTP.",
    );
  }

  return mode;
}

export function getMailFrom() {
  const from = process.env.MAIL_FROM?.trim();

  if (getMailMode() === "smtp" && !from) {
    throw new Error("MAIL_FROM is not configured.");
  }

  if (from && /[\r\n]/.test(from)) {
    throw new Error("Invalid MAIL_FROM configuration.");
  }

  return from || "DevHire <no-reply@devhire.test>";
}

export function validateMailConfig() {
  const mode = getMailMode();
  const from = getMailFrom();

  if (mode === "preview") {
    return { mode, from };
  }

  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    throw new Error(
      "SMTP credentials are not fully configured.",
    );
  }

  if (![465, 587, 2465, 2587].includes(port)) {
    throw new Error("Unsupported SMTP port.");
  }

  if (
    production &&
    /^(smtp\.gmail\.com|smtp\.googlemail\.com)$/i.test(host)
  ) {
    throw new Error(
      "Personal Gmail SMTP is not permitted in production.",
    );
  }

  if (
    host.toLowerCase() === "smtp.resend.com" &&
    user !== "resend"
  ) {
    throw new Error("Invalid Resend SMTP username.");
  }

  return {
    mode,
    from,
    host,
    port,
    user,
    pass,
  };
}

export function getMailTransporter() {
  if (transporter) return transporter;

  const config = validateMailConfig();

  if (config.mode === "preview") {
    transporter = nodemailer.createTransport({
      jsonTransport: true,
    });

    return transporter;
  }

  const secure = [465, 2465].includes(config.port);

  transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure,
    requireTLS: !secure,

    auth: {
      user: config.user,
      pass: config.pass,
    },

    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,

    disableFileAccess: true,
    disableUrlAccess: true,

    logger: false,
    debug: false,

    tls: {
      minVersion: "TLSv1.2",
      rejectUnauthorized: true,
    },
  });

  return transporter;
}

export async function verifyMailConnection() {
  const mode = getMailMode();

  if (mode === "preview") {
    return {
      mode,
      verified: false,
    };
  }

  await getMailTransporter().verify();

  return {
    mode,
    verified: true,
  };
}
