const admin = require('../config/firebase/firebase');

const db = admin.firestore();
const tempUsersCollection = db.collection('tempUsers');

class TempUser {
  static async create({ email, whatsapp, referralCode }) {
    const docRef = await tempUsersCollection.add({
      email,
      whatsapp: whatsapp || null,
      referralCode: referralCode || null,
      emailVerified: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    const doc = await docRef.get();
    return {
      id: doc.id,
      ...doc.data(),
    };
  }

  static async findByEmail(email) {
    const snapshot = await tempUsersCollection.where('email', '==', email).limit(1).get();
    if (snapshot.empty) {
      return null;
    }
    const doc = snapshot.docs[0];
    return {
      id: doc.id,
      ...doc.data(),
    };
  }

  static async findByWhatsapp(whatsapp) {
    if (!whatsapp) {
      return null;
    }
    const snapshot = await tempUsersCollection.where('whatsapp', '==', whatsapp).limit(1).get();
    if (snapshot.empty) {
      return null;
    }
    const doc = snapshot.docs[0];
    return {
      id: doc.id,
      ...doc.data(),
    };
  }

  static async updateById(id, data) {
    await tempUsersCollection.doc(id).update({
      ...data,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    const doc = await tempUsersCollection.doc(id).get();
    return {
      id: doc.id,
      ...doc.data(),
    };
  }

  static async deleteById(id) {
    await tempUsersCollection.doc(id).delete();
  }
}

module.exports = TempUser;
