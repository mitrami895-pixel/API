/** Seed templates for Firestore `investment-returns-history` (assigned per investor on first list). */

function dayOffset(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** 5 daily + 5 monthly sample returns (no investorId — attached at seed time). */
const INVESTMENT_RETURNS_SEED = [
  {
    sourceType: 'plan',
    planId: 'daily-return',
    planName: 'Daily Return',
    dateOffset: 0,
    frequency: 'Daily',
    principal: 8.22,
    interest: 3.95,
    status: 'Credited'
  },
  {
    sourceType: 'plan',
    planId: 'daily-return',
    planName: 'Daily Return',
    dateOffset: -1,
    frequency: 'Daily',
    principal: 8.22,
    interest: 3.95,
    status: 'Credited'
  },
  {
    sourceType: 'plan',
    planId: 'daily-return',
    planName: 'Daily Return',
    dateOffset: -2,
    frequency: 'Daily',
    principal: 8.22,
    interest: 3.95,
    status: 'Credited'
  },
  {
    sourceType: 'plan',
    planId: 'daily-return',
    planName: 'Daily Return',
    dateOffset: -3,
    frequency: 'Daily',
    principal: 16.44,
    interest: 7.9,
    status: 'Credited'
  },
  {
    sourceType: 'plan',
    planId: 'daily-return',
    planName: 'Daily Return',
    dateOffset: -4,
    frequency: 'Daily',
    principal: 8.22,
    interest: 3.95,
    status: 'Failed'
  },
  {
    sourceType: 'plan',
    planId: 'short-term',
    planName: 'Short Term',
    dateOffset: 0,
    frequency: 'Monthly',
    principal: 41.67,
    interest: 9.58,
    status: 'Credited'
  },
  {
    sourceType: 'plan',
    planId: 'mid-term',
    planName: 'Mid Term',
    dateOffset: -2,
    frequency: 'Monthly',
    principal: 83.33,
    interest: 20.42,
    status: 'Credited'
  },
  {
    sourceType: 'loan',
    planId: null,
    planName: 'Loan Marketplace',
    loanId: 'LN-1001',
    dateOffset: -5,
    frequency: 'Monthly',
    principal: 120,
    interest: 28.5,
    status: 'Credited'
  },
  {
    sourceType: 'loan',
    planId: null,
    planName: 'Loan Marketplace',
    loanId: 'LN-1002',
    dateOffset: -30,
    frequency: 'Monthly',
    principal: 95,
    interest: 22.1,
    status: 'Credited'
  },
  {
    sourceType: 'plan',
    planId: 'short-term',
    planName: 'Short Term',
    dateOffset: -32,
    frequency: 'Monthly',
    principal: 41.67,
    interest: 9.58,
    status: 'Credited'
  }
];

function buildReturnSeedDocs(investorId) {
  return INVESTMENT_RETURNS_SEED.map((row) => {
    const { dateOffset, ...rest } = row;
    const principal = Number(rest.principal) || 0;
    const interest = Number(rest.interest) || 0;
    return {
      ...rest,
      investorId,
      date: dayOffset(dateOffset),
      total: principal + interest
    };
  });
}

module.exports = { INVESTMENT_RETURNS_SEED, buildReturnSeedDocs };
