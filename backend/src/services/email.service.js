import {
  getMailMode,
  getMailFrom,
  getMailTransporter,
} from "../config/mailer.js";

import {
  buildVerificationEmail,
  buildPasswordResetEmail,
} from "../templates/authEmail.templates.js";

import {
  isValidAuthToken,
} from "../utils/authToken.js";

function getFrontendOrigin() {
  const production =
    process.env.NODE_ENV === "production";

  const configuredUrl =
    process.env.FRONTEND_URL ||
    (production ? "" : "http://localhost:5173");

  if (!configuredUrl) {
    throw new Error("FRONTEND_URL is not configured.");
  }

  const url = new URL(configuredUrl);

  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("Invalid FRONTEND_URL configuration.");
  }

  if (production && url.protocol !== "https:") {
    throw new Error(
      "Production frontend URLs must use HTTPS.",
    );
  }

  return url.origin;
}

function buildActionUrl(path, token) {
  if (!isValidAuthToken(token)) {
    throw new Error("Invalid authentication token.");
  }

  const url = new URL(path, getFrontendOrigin());

  url.hash = new URLSearchParams({
    token,
  }).toString();

  return url.toString();
}

async function deliverEmail({ to, template }) {
  const mode = getMailMode();
  const from = getMailFrom();

  if (
    typeof to !== "string" ||
    !/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(to)
  ) {
    throw new Error("Invalid email recipient.");
  }

  const transporter = getMailTransporter();

  const result = await transporter.sendMail({
    from,
    to: { address: to, name: "" },
    subject: template.subject,
    html: template.html,
    text: template.text,
    disableFileAccess: true,
    disableUrlAccess: true,
  });

  if (mode === "preview") {
    return {
      success: true,
      delivered: false,
      mode,
      messageId: result.messageId,
      preview: {
        subject: template.subject,
        html: template.html,
        text: template.text,
      },
    };
  }

  if (!result.accepted?.length) {
    throw new Error(
      "The email provider did not accept the recipient.",
    );
  }

  return {
    success: true,
    delivered: true,
    mode,
    messageId: result.messageId,
  };
}

export async function sendVerificationEmail({
  email,
  name,
  token,
}) {
  const actionUrl = buildActionUrl(
    "/verify-email",
    token,
  );

  const template = buildVerificationEmail({
    name,
    actionUrl,
  });

  return deliverEmail({
    to: email,
    template,
  });
}

export async function sendPasswordResetEmail({
  email,
  name,
  token,
}) {
  const actionUrl = buildActionUrl(
    "/reset-password",
    token,
  );

  const template = buildPasswordResetEmail({
    name,
    actionUrl,
  });

  return deliverEmail({
    to: email,
    template,
  });
}
