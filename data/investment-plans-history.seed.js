/** Seed templates for Firestore `investment-plans-history` (assigned per investor on first list). */

function dayOffset(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

const INVESTMENT_PLANS_HISTORY_SEED = [
  {
    planId: 'short-term',
    planName: 'Short Term',
    amount: 250,
    tenureMonths: 6,
    interestRate: 23,
    frequency: 'Monthly',
    installmentsPerMonth: 1,
    status: 'Pending Approval',
    startOffset: 0,
    repaidAmount: 0
  },
  {
    planId: 'mid-term',
    planName: 'Mid Term',
    amount: 1000,
    tenureMonths: 9,
    interestRate: 26,
    frequency: 'Monthly',
    installmentsPerMonth: 1,
    status: 'Pending Approval',
    startOffset: -1,
    repaidAmount: 0
  },
  {
    planId: 'daily-return',
    planName: 'Daily Return',
    amount: 2500,
    tenureMonths: 3,
    interestRate: 24,
    frequency: 'Daily',
    installmentsPerMonth: 30,
    status: 'Active',
    startOffset: -10,
    repaidAmount: 180
  },
  {
    planId: 'short-term',
    planName: 'Short Term',
    amount: 500,
    tenureMonths: 12,
    interestRate: 25,
    frequency: 'Monthly',
    installmentsPerMonth: 1,
    status: 'Active',
    startOffset: -20,
    repaidAmount: 95
  },
  {
    planId: 'mid-term',
    planName: 'Mid Term',
    amount: 2500,
    tenureMonths: 6,
    interestRate: 24.5,
    frequency: 'Monthly',
    installmentsPerMonth: 1,
    status: 'Active',
    startOffset: -45,
    repaidAmount: 420
  },
  {
    planId: 'short-term',
    planName: 'Short Term',
    amount: 100,
    tenureMonths: 3,
    interestRate: 22,
    frequency: 'Monthly',
    installmentsPerMonth: 1,
    status: 'Finished',
    startOffset: -120,
    repaidAmount: 105.5
  },
  {
    planId: 'daily-return',
    planName: 'Daily Return',
    amount: 2000,
    tenureMonths: 6,
    interestRate: 25.5,
    frequency: 'Daily',
    installmentsPerMonth: 30,
    status: 'Finished',
    startOffset: -200,
    repaidAmount: 2255
  },
  {
    planId: 'mid-term',
    planName: 'Mid Term',
    amount: 5000,
    tenureMonths: 12,
    interestRate: 27.5,
    frequency: 'Monthly',
    installmentsPerMonth: 1,
    status: 'Cancelled',
    startOffset: -15,
    repaidAmount: 0
  }
];

function buildPlanHistorySeedDocs(investorId) {
  return INVESTMENT_PLANS_HISTORY_SEED.map((row) => {
    const { startOffset, ...rest } = row;
    const amount = Number(rest.amount) || 0;
    const rate = Number(rest.interestRate) || 0;
    const months = Number(rest.tenureMonths) || 0;
    const estimatedInterest = amount * (rate / 100) * (months / 12);
    return {
      ...rest,
      investorId,
      startDate: dayOffset(startOffset),
      estimatedInterest,
      estimatedTotal: amount + estimatedInterest
    };
  });
}

module.exports = { INVESTMENT_PLANS_HISTORY_SEED, buildPlanHistorySeedDocs };
