/**
 * Aurexion P2P — OTP verification email (HTML + plain text)
 */
function buildOtpEmailTemplate({ code, email, expiresInMinutes = 2 }) {
  const appName = process.env.APP_NAME || 'Aurexion';
  const supportEmail = process.env.SUPPORT_EMAIL || process.env.EMAIL_USER || '';
  const year = new Date().getFullYear();
  const digits = String(code)
    .split('')
    .map(
      (d) =>
        `<td style="width:40px;height:48px;text-align:center;vertical-align:middle;font-size:22px;font-weight:700;color:#0f172a;letter-spacing:1px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">${d}</td>`
    )
    .join('<td style="width:8px;"></td>');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${appName} verification code</title>
</head>
<body style="margin:0;padding:0;background:#eef2ff;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2ff;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 12px 40px rgba(30,58,138,0.12);">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#1e3a8a 0%,#2563eb 55%,#0ea5e9 100%);padding:28px 28px 24px;">
              <p style="margin:0 0 6px;font-size:12px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:rgba(255,255,255,0.78);">
                P2P investment platform
              </p>
              <h1 style="margin:0;font-size:26px;line-height:1.2;font-weight:700;color:#ffffff;">
                ${appName}
              </h1>
              <p style="margin:10px 0 0;font-size:14px;line-height:1.5;color:rgba(255,255,255,0.9);">
                Verify your email to continue investing securely.
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:28px 28px 8px;">
              <h2 style="margin:0 0 10px;font-size:20px;color:#0f172a;">Your verification code</h2>
              <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#475569;">
                Use this one-time password (OTP) to verify
                <strong style="color:#1e293b;">${email}</strong>
                and finish creating your ${appName} account.
              </p>

              <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:8px auto 20px;">
                <tr>${digits}</tr>
              </table>

              <p style="margin:0 0 6px;text-align:center;font-size:28px;font-weight:700;letter-spacing:8px;color:#1d4ed8;font-family:Consolas,Monaco,monospace;">
                ${code}
              </p>
              <p style="margin:0 0 22px;text-align:center;font-size:13px;color:#64748b;">
                Expires in <strong style="color:#0f172a;">${expiresInMinutes} minutes</strong>
              </p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;">
                <tr>
                  <td style="padding:14px 16px;">
                    <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#0f172a;">Security tip</p>
                    <p style="margin:0;font-size:13px;line-height:1.55;color:#64748b;">
                      ${appName} will never ask for your password or OTP over phone or chat.
                      If you did not request this code, you can ignore this email.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:22px 28px 28px;">
              <p style="margin:0 0 8px;font-size:12px;line-height:1.5;color:#94a3b8;">
                Peer-to-peer investing involves risk. ${appName} does not guarantee returns or capital protection.
              </p>
              <p style="margin:0;font-size:12px;color:#94a3b8;">
                © ${year} ${appName}${supportEmail ? ` · ${supportEmail}` : ''}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `${appName} — Email verification`,
    '',
    `Your OTP code is: ${code}`,
    `This code expires in ${expiresInMinutes} minutes.`,
    '',
    `Sent to: ${email}`,
    '',
    `If you did not request this, ignore this email.`,
    '',
    `© ${year} ${appName}`,
  ].join('\n');

  return {
    subject: `${code} is your ${appName} verification code`,
    html,
    text,
  };
}

module.exports = { buildOtpEmailTemplate };
