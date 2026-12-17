const crypto = require('crypto');
const admin = require('../config/firebase/firebase');
const TempUser = require('../models/tempUser.model');
const emailService = require('./email.service');

const tempUsersCollection = admin.firestore().collection('tempUsers');
const CODE_TTL_MS = 120 * 1000; // 2 minutes — matches UI timer
const OTP_EXPIRES_MINUTES = Math.round(CODE_TTL_MS / 60000);

class ActivationCodeService {
  async generateActivationCode(email) {
    const tempUser = await TempUser.findByEmail(email);
    if (!tempUser) {
      const err = new Error('Registration not found');
      err.statusCode = 404;
      err.suggestion = 'Please register again with your email and WhatsApp number.';
      throw err;
    }

    if (!tempUser.whatsapp) {
      const err = new Error('WhatsApp number missing');
      err.statusCode = 400;
      err.suggestion = 'Please register again with a valid WhatsApp number.';
      throw err;
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const expiresAt = admin.firestore.Timestamp.fromDate(
      new Date(Date.now() + CODE_TTL_MS)
    );

    await tempUsersCollection.doc(tempUser.id).update({
      activationCode: code,
      activationCodeExpiresAt: expiresAt,
      emailVerified: false,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    await emailService.sendOtpEmail({
      to: tempUser.email,
      code,
      expiresInMinutes: OTP_EXPIRES_MINUTES,
    });

    return code;
  }

  /** Resend OTP for pending temp registration. */
  async resendActivationCode(email) {
    return this.generateActivationCode(email);
  }

  async verifyActivationCode(email, code) {
    const tempUser = await TempUser.findByEmail(email);
    if (!tempUser) {
      const err = new Error('Registration not found');
      err.statusCode = 404;
      err.suggestion = 'Please register again with your email and WhatsApp number.';
      throw err;
    }

    if (!tempUser.activationCode) {
      const err = new Error('No verification code pending');
      err.statusCode = 400;
      err.suggestion = 'Please request a new OTP.';
      throw err;
    }

    if (String(tempUser.activationCode) !== String(code)) {
      const err = new Error('Invalid verification code');
      err.statusCode = 400;
      err.suggestion = 'Please check the OTP and try again.';
      throw err;
    }

    if (tempUser.activationCodeExpiresAt) {
      const expiresAt = tempUser.activationCodeExpiresAt.toDate
        ? tempUser.activationCodeExpiresAt.toDate()
        : new Date(tempUser.activationCodeExpiresAt.seconds * 1000);
      if (expiresAt < new Date()) {
        const err = new Error('Verification code has expired');
        err.statusCode = 400;
        err.suggestion = 'Please resend a new OTP.';
        throw err;
      }
    }

    return {
      id: tempUser.id,
      email: tempUser.email,
      whatsapp: tempUser.whatsapp || null,
      referralCode: tempUser.referralCode || null,
      emailVerified: true,
    };
  }
}

module.exports = new ActivationCodeService();
