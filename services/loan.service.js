const admin = require('../config/firebase/firebase');
const { BORROWERS_SEED, LOANS_SEED } = require('../data/loan.seed');
const { INVESTMENT_PLANS_SEED } = require('../data/investment-plans.seed');
const { buildReturnSeedDocs } = require('../data/investment-returns.seed');
const { buildPlanHistorySeedDocs } = require('../data/investment-plans-history.seed');
const { buildPlanReturnSeedDocs } = require('../data/plan-returns.seed');

const db = admin.firestore();
const borrowersCol = db.collection('borrowers');
const loansCol = db.collection('loans');
const investmentsHistoryCol = db.collection('investments-history');
const investorsCol = db.collection('investors');
const investmentPlansCol = db.collection('investment-plans');
const investmentPlansHistoryCol = db.collection('investment-plans-history');
const investmentReturnsHistoryCol = db.collection('investment-returns-history');
const planReturnsHistoryCol = db.collection('plan-returns-history');

function clean(data) {
  if (!data) return null;
  const { createdAt, updatedAt, ...rest } = data;
  return rest;
}

function loanStatus(approved, funded) {
  const pct = approved > 0 ? funded / approved : 0;
  if (pct >= 0.75) return 'Almost Full';
  if (pct >= 0.15) return 'Partially Funded';
  return 'Available';
}

function toListing(loan, borrower) {
  return {
    id: loan.id,
    borrowerId: loan.borrowerId,
    username: borrower.username,
    avatarInitials: borrower.avatarInitials,
    appScore: borrower.appScore,
    riskCategory: borrower.riskCategory,
    approvedLoanAmount: loan.approvedLoanAmount,
    requestedLoanAmount: loan.requestedLoanAmount,
    fundedAmount: loan.fundedAmount,
    availableFunding: loan.availableFunding,
    annualInterestRate: loan.annualInterestRate,
    loanTenureMonths: loan.loanTenureMonths,
    repaymentFrequency: loan.repaymentFrequency,
    loanStatus: loan.loanStatus
  };
}

function toDetail(loan, borrower) {
  return {
    ...loan,
    username: borrower.username,
    avatarInitials: borrower.avatarInitials,
    verified: borrower.verified,
    appScore: borrower.appScore,
    riskCategory: borrower.riskCategory,
    location: borrower.location,
    ageRange: borrower.ageRange,
    registrationDate: borrower.registrationDate,
    profileVerification: borrower.profileVerification,
    identityVerification: borrower.identityVerification,
    contactVerification: borrower.contactVerification,
    bureauScore: borrower.bureauScore,
    bureauClassification: borrower.bureauClassification,
    appScoreClassification: borrower.appScoreClassification,
    riskAssessmentDate: borrower.riskAssessmentDate,
    repaymentHistorySummary: borrower.repaymentHistorySummary,
    creditAssessmentSummary: borrower.creditAssessmentSummary,
    businessVerificationStatus: borrower.businessVerificationStatus,
    business: borrower.business || null,
    employment: borrower.employment || null
  };
}

function toMyLoan(inv) {
  return {
    id: inv.loanId,
    investmentId: inv.id,
    investorId: inv.investorId || null,
    borrowerName: inv.borrowerName,
    borrowerId: inv.borrowerId,
    amount: inv.amount,
    interestRate: inv.interestRate,
    tenureMonths: inv.tenureMonths,
    startDate: inv.startDate,
    keyDate: inv.keyDate ?? null,
    repaidAmount: inv.repaidAmount ?? 0,
    status: inv.status
  };
}

class LoanService {
  async ensureSeeded() {
    const borrowerSnap = await borrowersCol.limit(1).get();
    if (borrowerSnap.empty) {
      const batch = db.batch();
      for (const b of BORROWERS_SEED) {
        batch.set(borrowersCol.doc(b.id), {
          ...b,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
      }
      await batch.commit();
    }

    // Keep marketplace as one loan per borrower (upsert seed loans, drop extras).
    await this.reconcileLoansOnePerBorrower();
  }

  async reconcileLoansOnePerBorrower() {
    const seedIds = new Set(LOANS_SEED.map((l) => l.id));
    const existing = await loansCol.get();

    // Delete loans that are not in the 1:1 seed set (e.g. old LN-20021…LN-20050).
    const deleteBatch = db.batch();
    let deleteCount = 0;
    for (const doc of existing.docs) {
      if (!seedIds.has(doc.id)) {
        deleteBatch.delete(doc.ref);
        deleteCount += 1;
      }
    }
    if (deleteCount) await deleteBatch.commit();

    // Always upsert seed loans so rates/tenures stay in sync with seed.
    const upsertBatch = db.batch();
    for (const loan of LOANS_SEED) {
      const ref = loansCol.doc(loan.id);
      const prev = existing.docs.find((d) => d.id === loan.id);
      upsertBatch.set(
        ref,
        {
          ...loan,
          createdAt: prev?.data()?.createdAt || admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        },
        { merge: true }
      );
    }
    await upsertBatch.commit();
  }

  async getBorrowerMap() {
    const snap = await borrowersCol.get();
    const map = new Map();
    for (const doc of snap.docs) {
      map.set(doc.id, clean(doc.data()));
    }
    return map;
  }

  async findInvestorByEmail(email) {
    const snap = await investorsCol.where('email', '==', email).limit(1).get();
    if (snap.empty) return null;
    return { id: snap.docs[0].id, ref: snap.docs[0].ref, data: snap.docs[0].data() };
  }

  async findInvestorById(investorId) {
    if (!investorId) return null;
    const doc = await investorsCol.doc(investorId).get();
    if (!doc.exists) return null;
    return { id: doc.id, ref: doc.ref, data: doc.data() };
  }

  async listMarketplace() {
    await this.ensureSeeded();
    const [loanSnap, borrowers] = await Promise.all([loansCol.get(), this.getBorrowerMap()]);

    return loanSnap.docs
      .map((doc) => {
        const loan = clean(doc.data());
        const borrower = borrowers.get(loan.borrowerId);
        return borrower ? toListing(loan, borrower) : null;
      })
      .filter(Boolean);
  }

  async getMarketplaceLoan(loanId) {
    await this.ensureSeeded();
    const loanDoc = await loansCol.doc(loanId).get();
    if (!loanDoc.exists) return null;

    const loan = clean(loanDoc.data());
    const borrowerDoc = await borrowersCol.doc(loan.borrowerId).get();
    if (!borrowerDoc.exists) return null;

    return toDetail(loan, clean(borrowerDoc.data()));
  }

  /**
   * Investor invests in one or more marketplace loans.
   * items: [{ loanId, amount }]
   */
  async createInvestments(lenderEmail, items, investorId = null) {
    if (!lenderEmail && !investorId) {
      const err = new Error('Investor email or id is required');
      err.statusCode = 400;
      throw err;
    }
    if (!Array.isArray(items) || items.length === 0) {
      const err = new Error('At least one investment is required');
      err.statusCode = 400;
      throw err;
    }

    const investor = investorId
      ? await this.findInvestorById(investorId)
      : await this.findInvestorByEmail(lenderEmail);

    if (!investor) {
      const err = new Error('Investor not found');
      err.statusCode = 404;
      throw err;
    }

    const resolvedInvestorId = investor.id;

    let balance = Number(investor.data.balance ?? 0);
    const total = items.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    if (total <= 0) {
      const err = new Error('Investment amount must be greater than 0');
      err.statusCode = 400;
      throw err;
    }
    if (total > balance) {
      const err = new Error('Insufficient balance');
      err.statusCode = 400;
      throw err;
    }

    const created = [];
    const today = new Date().toISOString().slice(0, 10);
    let newBalance = balance;

    await db.runTransaction(async (tx) => {
      // All reads first
      const investorFresh = await tx.get(investor.ref);
      balance = Number(investorFresh.data()?.balance ?? 0);
      if (total > balance) {
        const err = new Error('Insufficient balance');
        err.statusCode = 400;
        throw err;
      }

      const prepared = [];
      for (const item of items) {
        const loanId = item.loanId;
        const amount = Number(item.amount || 0);
        if (!loanId || amount <= 0) {
          const err = new Error('Each investment needs loanId and amount > 0');
          err.statusCode = 400;
          throw err;
        }

        const loanRef = loansCol.doc(loanId);
        const loanSnap = await tx.get(loanRef);
        if (!loanSnap.exists) {
          const err = new Error(`Loan not found: ${loanId}`);
          err.statusCode = 404;
          throw err;
        }

        const loan = loanSnap.data();
        const available = Number(loan.availableFunding ?? 0);
        if (amount > available) {
          const err = new Error(`Amount exceeds available funding for ${loanId}`);
          err.statusCode = 400;
          throw err;
        }

        const borrowerSnap = await tx.get(borrowersCol.doc(loan.borrowerId));
        prepared.push({
          loanRef,
          loan,
          amount,
          borrowerName: borrowerSnap.exists ? borrowerSnap.data().username : loan.borrowerId
        });
      }

      // Then all writes
      for (const row of prepared) {
        const fundedAmount = Number(row.loan.fundedAmount ?? 0) + row.amount;
        const approved = Number(row.loan.approvedLoanAmount ?? 0);
        const availableFunding = Math.max(0, approved - fundedAmount);

        tx.update(row.loanRef, {
          fundedAmount,
          availableFunding,
          loanStatus: loanStatus(approved, fundedAmount),
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        const invRef = investmentsHistoryCol.doc();
        const investment = {
          id: invRef.id,
          investorId: resolvedInvestorId,
          loanId: row.loan.id || row.loanRef.id,
          borrowerId: row.loan.borrowerId,
          borrowerName: row.borrowerName,
          amount: row.amount,
          interestRate: Number(row.loan.annualInterestRate ?? 0),
          tenureMonths: Number(row.loan.loanTenureMonths ?? 0),
          startDate: today,
          keyDate: null,
          repaidAmount: 0,
          status: 'Pending Approval',
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        };
        tx.set(invRef, investment);
        created.push(toMyLoan(investment));
      }

      newBalance = balance - total;
      tx.update(investor.ref, {
        balance: newBalance,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
    });

    return {
      investments: created,
      totalInvested: total,
      balance: newBalance
    };
  }

  async listMyLoans(lenderEmail, investorId = null) {
    let resolvedId = investorId;

    if (!resolvedId && lenderEmail) {
      const investor = await this.findInvestorByEmail(lenderEmail);
      resolvedId = investor?.id || null;
    }

    if (!resolvedId) {
      return [];
    }

    const snap = await investmentsHistoryCol.where('investorId', '==', resolvedId).get();
    return snap.docs.map((doc) => toMyLoan(clean({ ...doc.data(), id: doc.id })));
  }

  async getMyLoanCounts(lenderEmail, investorId = null) {
    const loans = await this.listMyLoans(lenderEmail, investorId);
    return {
      activeLoansCount: loans.filter((l) => l.status === 'Active').length,
      closedLoansCount: loans.filter((l) => l.status === 'Finished' || l.status === 'Cancelled').length,
      pendingLoansCount: loans.filter((l) => l.status === 'Pending Approval').length,
      totalLoansCount: loans.length
    };
  }

  async ensureInvestmentPlansSeeded() {
    const batch = db.batch();
    for (const plan of INVESTMENT_PLANS_SEED) {
      const ref = investmentPlansCol.doc(plan.id);
      const existing = await ref.get();
      batch.set(
        ref,
        {
          ...plan,
          createdAt: existing.exists
            ? existing.data()?.createdAt || admin.firestore.FieldValue.serverTimestamp()
            : admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        },
        { merge: true }
      );
    }
    await batch.commit();
  }

  async listInvestmentPlans() {
    await this.ensureInvestmentPlansSeeded();
    const snap = await investmentPlansCol.where('active', '==', true).get();
    const plans = snap.docs.map((doc) => clean({ ...doc.data(), id: doc.data()?.id || doc.id }));
    plans.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    return plans;
  }

  /**
   * Investor joins an investment plan (lump-sum style).
   * payload: { planId, amount, tenureMonths }
   */
  async createPlanHistory(lenderEmail, payload, investorId = null) {
    const planId = payload?.planId;
    const amount = Number(payload?.amount || 0);
    const tenureMonths = Number(payload?.tenureMonths || 0);

    if (!planId || amount <= 0 || tenureMonths <= 0) {
      const err = new Error('planId, amount and tenureMonths are required');
      err.statusCode = 400;
      throw err;
    }

    const investor = investorId
      ? await this.findInvestorById(investorId)
      : await this.findInvestorByEmail(lenderEmail);

    if (!investor) {
      const err = new Error('Investor not found');
      err.statusCode = 404;
      throw err;
    }

    const planDoc = await investmentPlansCol.doc(planId).get();
    if (!planDoc.exists) {
      const err = new Error('Investment plan not found');
      err.statusCode = 404;
      throw err;
    }

    const plan = planDoc.data();
    const tenure = (plan.tenures || []).find((t) => Number(t.months) === tenureMonths);
    if (!tenure) {
      const err = new Error('Selected tenure is not available for this plan');
      err.statusCode = 400;
      throw err;
    }

    const amounts = plan.amounts || [];
    if (amounts.length && !amounts.includes(amount)) {
      const err = new Error('Selected amount is not available for this plan');
      err.statusCode = 400;
      throw err;
    }

    const rate = Number(tenure.rate || 0);
    // Flat daily rate × tenure days (plan rates are % per day).
    const estimatedInterest = amount * (rate / 100) * (tenureMonths * 30);
    const estimatedTotal = amount + estimatedInterest;
    const today = new Date().toISOString().slice(0, 10);
    let newBalance = 0;

    await db.runTransaction(async (tx) => {
      const investorFresh = await tx.get(investor.ref);
      const balance = Number(investorFresh.data()?.balance ?? 0);
      if (amount > balance) {
        const err = new Error('Insufficient balance');
        err.statusCode = 400;
        throw err;
      }

      newBalance = balance - amount;
      const histRef = investmentPlansHistoryCol.doc();
      tx.set(histRef, {
        id: histRef.id,
        investorId: investor.id,
        planId: plan.id,
        planName: plan.name,
        amount,
        tenureMonths,
        interestRate: rate,
        frequency: plan.frequency || 'Monthly',
        installmentsPerMonth: Number(plan.installmentsPerMonth || 1),
        estimatedInterest,
        estimatedTotal,
        status: 'Pending Approval',
        startDate: today,
        repaidAmount: 0,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      tx.update(investor.ref, {
        balance: newBalance,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
    });

    return { balance: newBalance };
  }

  /** Seed a few plan joins for this investor if they have none yet. */
  async ensurePlanHistorySeeded(investorId) {
    if (!investorId) return;
    const existing = await investmentPlansHistoryCol.where('investorId', '==', investorId).limit(1).get();
    if (!existing.empty) return;

    const batch = db.batch();
    for (const row of buildPlanHistorySeedDocs(investorId)) {
      const ref = investmentPlansHistoryCol.doc();
      batch.set(ref, {
        ...row,
        id: ref.id,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }
    await batch.commit();
  }

  async listPlanHistory(lenderEmail, investorId = null) {
    let resolvedId = investorId;
    if (!resolvedId && lenderEmail) {
      const investor = await this.findInvestorByEmail(lenderEmail);
      resolvedId = investor?.id || null;
    }
    if (!resolvedId) return [];

    await this.ensurePlanHistorySeeded(resolvedId);

    const snap = await investmentPlansHistoryCol.where('investorId', '==', resolvedId).get();
    const rows = snap.docs.map((doc) => clean({ ...doc.data(), id: doc.id }));
    rows.sort((a, b) => String(b.startDate || '').localeCompare(String(a.startDate || '')));
    return rows;
  }

  /** Seed a few daily/monthly returns for this investor if they have none yet. */
  async ensureInvestmentReturnsSeeded(investorId) {
    if (!investorId) return;
    const existing = await investmentReturnsHistoryCol.where('investorId', '==', investorId).limit(1).get();
    if (!existing.empty) return;

    const batch = db.batch();
    for (const row of buildReturnSeedDocs(investorId)) {
      const ref = investmentReturnsHistoryCol.doc();
      batch.set(ref, {
        ...row,
        id: ref.id,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }
    await batch.commit();
  }

  async listInvestmentReturns(lenderEmail, investorId = null) {
    let resolvedId = investorId;
    if (!resolvedId && lenderEmail) {
      const investor = await this.findInvestorByEmail(lenderEmail);
      resolvedId = investor?.id || null;
    }
    if (!resolvedId) return [];

    await this.ensureInvestmentReturnsSeeded(resolvedId);

    const snap = await investmentReturnsHistoryCol.where('investorId', '==', resolvedId).get();
    const rows = snap.docs.map((doc) => clean({ ...doc.data(), id: doc.id }));
    rows.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    return rows;
  }

  /** Seed plan-only daily/monthly returns for this investor if they have none yet. */
  async ensurePlanReturnsSeeded(investorId) {
    if (!investorId) return;
    const existing = await planReturnsHistoryCol.where('investorId', '==', investorId).limit(1).get();
    if (!existing.empty) return;

    const batch = db.batch();
    for (const row of buildPlanReturnSeedDocs(investorId)) {
      const ref = planReturnsHistoryCol.doc();
      batch.set(ref, {
        ...row,
        id: ref.id,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }
    await batch.commit();
  }

  async listPlanReturns(lenderEmail, investorId = null) {
    let resolvedId = investorId;
    if (!resolvedId && lenderEmail) {
      const investor = await this.findInvestorByEmail(lenderEmail);
      resolvedId = investor?.id || null;
    }
    if (!resolvedId) return [];

    await this.ensurePlanReturnsSeeded(resolvedId);

    const snap = await planReturnsHistoryCol.where('investorId', '==', resolvedId).get();
    const rows = snap.docs.map((doc) => clean({ ...doc.data(), id: doc.id }));
    rows.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    return rows;
  }
}

module.exports = new LoanService();
