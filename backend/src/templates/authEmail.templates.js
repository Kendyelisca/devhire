function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[character],
  );
}

function renderEmail({
  name,
  heading,
  description,
  actionLabel,
  actionUrl,
  expiration,
  securityNote,
}) {
  const safeName = escapeHtml(name || "there");
  const safeUrl = escapeHtml(actionUrl);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport"
    content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(heading)} | DevHire</title>
</head>
<body style="margin:0;padding:0;background:#101321;color:#f1f2fa;font-family:Arial,sans-serif;">
  <table role="presentation" width="100%"
    cellspacing="0" cellpadding="0"
    style="background:#101321;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%"
          cellspacing="0" cellpadding="0"
          style="max-width:560px;background:#171b2d;border:1px solid #30354b;border-radius:16px;">
          <tr>
            <td style="padding:32px;">
              <div style="font-size:25px;font-weight:bold;">
                <span style="color:#a5a3ff;">&lt;/&gt;</span>
                dev<span style="color:#a5a3ff;">hire</span>
              </div>

              <div style="height:1px;background:#30354b;margin:24px 0;"></div>

              <p style="color:#a5a3ff;font-size:12px;font-weight:bold;letter-spacing:2px;">
                ACCOUNT SECURITY
              </p>

              <h1 style="font-size:28px;line-height:1.3;color:#f1f2fa;">
                ${escapeHtml(heading)}
              </h1>

              <p style="font-size:15px;color:#d4d7e5;">
                Hi ${safeName},
              </p>

              <p style="font-size:15px;line-height:1.8;color:#b5bbce;">
                ${escapeHtml(description)}
              </p>

              <table role="presentation"
                cellspacing="0" cellpadding="0"
                style="margin:28px 0;">
                <tr>
                  <td style="background:#7775ff;border-radius:9px;">
                    <a href="${safeUrl}"
                      style="display:inline-block;padding:15px 24px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;">
                      ${escapeHtml(actionLabel)}
                    </a>
                  </td>
                </tr>
              </table>

              <p style="font-size:13px;color:#a5a3ff;">
                ${escapeHtml(expiration)}
              </p>

              <p style="font-size:13px;line-height:1.7;color:#9299ad;">
                If the button does not work, copy this link
                into your browser:
              </p>

              <p style="font-size:12px;word-break:break-all;color:#a5a3ff;">
                ${safeUrl}
              </p>

              <p style="font-size:13px;line-height:1.7;color:#9299ad;">
                ${escapeHtml(securityNote)}
              </p>

              <div style="height:1px;background:#30354b;margin:28px 0;"></div>

              <p style="font-size:12px;color:#9299ad;line-height:1.7;">
                &copy; ${new Date().getFullYear()} DevHire.<br>
                Connecting talent with opportunity.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildEmail(options) {
  return {
    subject: options.subject,
    html: renderEmail(options),
    text: [
      `Hi ${options.name || "there"},`,
      "",
      options.heading,
      options.description,
      "",
      `${options.actionLabel}:`,
      options.actionUrl,
      "",
      options.expiration,
      options.securityNote,
      "",
      "DevHire - Connecting talent with opportunity.",
    ].join("\n"),
  };
}

export function buildVerificationEmail({
  name,
  actionUrl,
}) {
  return buildEmail({
    name,
    actionUrl,
    subject: "Verify your DevHire email address",
    heading: "Verify your email.",
    description:
      "Welcome to DevHire! Confirm your email address to secure your account.",
    actionLabel: "Verify email address",
    expiration: "This link expires in 24 hours.",
    securityNote:
      "If you did not create a DevHire account, you can ignore this email.",
  });
}

export function buildPasswordResetEmail({
  name,
  actionUrl,
}) {
  return buildEmail({
    name,
    actionUrl,
    subject: "Reset your DevHire password",
    heading: "Reset your password.",
    description:
      "We received a request to reset the password associated with your DevHire account.",
    actionLabel: "Reset password",
    expiration: "This link expires in 30 minutes.",
    securityNote:
      "If you did not request a password reset, ignore this email. Your password will remain unchanged.",
  });
}
