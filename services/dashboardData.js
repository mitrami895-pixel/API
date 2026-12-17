const admin = require('../config/firebase/firebase');
const db = admin.firestore();
const investorsCollection = db.collection('investors');

class DashboardData {
  async getDashboardData(email) {
    try {
      const snap = await investorsCollection.where('email', '==', email).limit(1).get();

      if (snap.empty) {
        throw new Error('Investor not found');
      }

      return snap.docs[0].data();
    } catch (err) {
      throw err;
    }
  }

  async updateUserData(email, balance, todayPnl, todayGain, tradeHistory) {
    try {
      const snap = await investorsCollection.where('email', '==', email).limit(1).get();

      if (snap.empty) {
        throw new Error('Investor not found');
      }

      const userDoc = snap.docs[0];

      const updateData = {
        balance,
        todayPnl,
        todayGain,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };

      if (tradeHistory) {
        const tradeRecord = {
          coinname: tradeHistory.coinname,
          balance: tradeHistory.balance,
          todayPnl: tradeHistory.todayPnl,
          todayGain: tradeHistory.todayGain,
          timing: tradeHistory.timing,
          direction: tradeHistory.direction,
          date: tradeHistory.date,
          createdAt: tradeHistory.createdAt
        };

        updateData.tradeHistory = admin.firestore.FieldValue.arrayUnion(tradeRecord);
      }

      await userDoc.ref.update(updateData);

      const updatedDoc = await userDoc.ref.get();
      return updatedDoc.data();
    } catch (err) {
      throw err;
    }
  }

  async getTradeHistory(email) {
    try {
      const snap = await investorsCollection.where('email', '==', email).limit(1).get();

      if (snap.empty) {
        throw new Error('Investor not found');
      }

      const userData = snap.docs[0].data();
      return userData.tradeHistory || [];
    } catch (err) {
      throw err;
    }
  }
}

module.exports = new DashboardData();
