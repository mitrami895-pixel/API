const nodemailer = require('nodemailer');
const { buildOtpEmailTemplate } = require('../templates/otpEmail.template');

class EmailService {
  createTransporter() {
    const user = (process.env.EMAIL_USER || '').trim();
    const pass = (process.env.EMAIL_PASS || '').replace(/\s+/g, '');

    if (!user || !pass) {
      const err = new Error('Email is not configured');
      err.statusCode = 500;
      err.suggestion = 'Set EMAIL_USER and EMAIL_PASS in the server environment, then restart the API.';
      throw err;
    }

    return nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: Number(process.env.EMAIL_PORT || 465),
      secure: String(process.env.EMAIL_SECURE || 'true') !== 'false',
      auth: {
        user,
        pass,
      },
    });
  }

  async sendOtpEmail({ to, code, expiresInMinutes = 2 }) {
    const transporter = this.createTransporter();
    const fromName = process.env.APP_NAME || 'Aurexion';
    const fromAddress = (process.env.EMAIL_FROM || process.env.EMAIL_USER || '').trim();
    const { subject, html, text } = buildOtpEmailTemplate({
      code,
      email: to,
      expiresInMinutes,
    });

    try {
      const info = await transporter.sendMail({
        from: `"${fromName}" <${fromAddress}>`,
        to,
        subject,
        text,
        html,
      });

      return {
        messageId: info.messageId,
        accepted: info.accepted || [],
      };
    } catch (error) {
      console.error('Failed to send OTP email:', {
        to,
        code: error.code,
        command: error.command,
        response: error.response,
        message: error.message,
      });

      const err = new Error('Could not send OTP email');
      err.statusCode = 502;
      err.suggestion =
        error.code === 'EAUTH'
          ? 'Gmail login failed. Check EMAIL_USER / EMAIL_PASS (App Password) and restart the API.'
          : 'Please check your email address and try again in a moment. If this continues, contact support.';
      throw err;
    }
  }
}

module.exports = new EmailService();
