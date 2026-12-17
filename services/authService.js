const User = require('../models/authModel');
const TempUser = require('../models/tempUser.model');
const { generateToken } = require('../utils/jwt');
const activationCodeService = require('./activationCode.service');
const crypto = require('crypto');

class AuthService {
  async register(email, whatsapp, referralCode) {
    const normalizedReferralCode =
      typeof referralCode === 'string' && referralCode.trim()
        ? referralCode.trim()
        : null;

    // Already a real user → cannot register again
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      const err = new Error('User already exists');
      err.statusCode = 409;
      err.suggestion = 'This email is already registered. Please sign in instead.';
      throw err;
    }

    if (whatsapp) {
      const userByWhatsapp = await User.findByWhatsapp(whatsapp);
      if (userByWhatsapp) {
        const err = new Error('WhatsApp number already registered');
        err.statusCode = 409;
        err.suggestion = 'This WhatsApp number is already linked to an account. Please sign in or use another number.';
        throw err;
      }

      const tempByWhatsapp = await TempUser.findByWhatsapp(whatsapp);
      if (tempByWhatsapp && tempByWhatsapp.email !== email) {
        const err = new Error('WhatsApp number already in use');
        err.statusCode = 409;
        err.suggestion = 'This WhatsApp number is already used in another pending registration.';
        throw err;
      }
    }

    // Pending signup exists → update contact details and reuse for OTP
    let tempUser = await TempUser.findByEmail(email);
    if (tempUser) {
      const updates = {};
      if (whatsapp && whatsapp !== tempUser.whatsapp) {
        updates.whatsapp = whatsapp;
      }
      if (normalizedReferralCode && normalizedReferralCode !== tempUser.referralCode) {
        updates.referralCode = normalizedReferralCode;
      }
      if (Object.keys(updates).length) {
        tempUser = await TempUser.updateById(tempUser.id, updates);
      }
    } else {
      tempUser = await TempUser.create({
        email,
        whatsapp,
        referralCode: normalizedReferralCode,
      });
    }

    return {
      user: {
        id: tempUser.id,
        email: tempUser.email,
        whatsapp: tempUser.whatsapp || whatsapp || null,
        referralCode: tempUser.referralCode || normalizedReferralCode || null,
      },
      pendingVerification: true,
    };
  }

  async resendActivationCode(email) {
    const tempUser = await TempUser.findByEmail(email);
    if (!tempUser) {
      const err = new Error('Registration not found');
      err.statusCode = 404;
      err.suggestion = 'Please register again with your email and WhatsApp number.';
      throw err;
    }

    // Safety: if already promoted somehow, block resend here
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      const err = new Error('Email already verified');
      err.statusCode = 400;
      err.suggestion = 'This account is already registered. Please sign in.';
      throw err;
    }

    await activationCodeService.resendActivationCode(email);
    return {
      email,
      whatsapp: tempUser.whatsapp || null,
      expiresInSeconds: 120,
      codeSent: true,
    };
  }

  async verifyActivationCode(email, code) {
    // Confirm OTP against tempUsers
    const verifiedTemp = await activationCodeService.verifyActivationCode(email, code);

    // Guard: do not create duplicate real users
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      await TempUser.deleteById(verifiedTemp.id);
      const err = new Error('User already exists');
      err.statusCode = 409;
      err.suggestion = 'This email is already registered. Please sign in instead.';
      throw err;
    }

    if (verifiedTemp.whatsapp) {
      const userByWhatsapp = await User.findByWhatsapp(verifiedTemp.whatsapp);
      if (userByWhatsapp) {
        const err = new Error('WhatsApp number already registered');
        err.statusCode = 409;
        err.suggestion = 'This WhatsApp number is already linked to an account.';
        throw err;
      }
    }

    // Promote temp → real investors collection (referralCode optional: value or null)
    const user = await User.create({
      email: verifiedTemp.email,
      whatsapp: verifiedTemp.whatsapp || null,
      referralCode: verifiedTemp.referralCode || null,
    });

    // Mark verified on real investor and remove temp record
    const admin = require('../config/firebase/firebase');
    await admin.firestore().collection('investors').doc(user.id).update({
      emailVerified: true,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    await TempUser.deleteById(verifiedTemp.id);

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role || 'user',
    });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        whatsapp: user.whatsapp || verifiedTemp.whatsapp || null,
        referralCode: user.referralCode || verifiedTemp.referralCode || null,
        emailVerified: true,
      },
    };
  }

  async createPassword(email, password, username) {
    const user = await User.findByEmail(email);
    if (!user) {
      const err = new Error('User not found');
      err.statusCode = 404;
      err.suggestion = 'Please complete OTP verification first, then create your password.';
      throw err;
    }
    if (!user.emailVerified) {
      const err = new Error('Email not verified');
      err.statusCode = 400;
      err.suggestion = 'Please verify your OTP before creating a password.';
      throw err;
    }
    await User.updatePassword(email, password, username);
    return {
      message: 'Username and Password created successfully',
    };
  }

  async login(email, password) {
    const user = await User.login(email, password);
    if (!user) {
      throw new Error('User not found');
    }
    const token = generateToken(user);
    return {
      token,
      user,
    };
  }

  async forgotPassword(email) {
    const user = await User.findByEmail(email);
    if (!user) {
      throw new Error('User not found');
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = Date.now() + 15 * 60 * 1000; // 15 min

    await User.setResetToken(user.id, tokenHash, expiresAt);

    return {
      token: rawToken,
      expiresAt,
    };
  }

  async resetPassword(email, password) {
    await User.updatePassword(email, password);
    return { message: 'Password reset successfully' };
  }
}

module.exports = new AuthService();
