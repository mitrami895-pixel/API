/** Seed templates for Firestore `plan-returns-history` (assigned per investor on first list). */

function dayOffset(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** Plan-only payouts: 5 daily + 5 monthly. */
const PLAN_RETURNS_SEED = [
  {
    planId: 'daily-return',
    planName: 'Daily Return',
    dateOffset: 0,
    frequency: 'Daily',
    principal: 8.22,
    interest: 3.95,
    status: 'Credited'
  },
  {
    planId: 'daily-return',
    planName: 'Daily Return',
    dateOffset: -1,
    frequency: 'Daily',
    principal: 8.22,
    interest: 3.95,
    status: 'Credited'
  },
  {
    planId: 'daily-return',
    planName: 'Daily Return',
    dateOffset: -2,
    frequency: 'Daily',
    principal: 8.22,
    interest: 3.95,
    status: 'Credited'
  },
  {
    planId: 'daily-return',
    planName: 'Daily Return',
    dateOffset: -3,
    frequency: 'Daily',
    principal: 16.44,
    interest: 7.9,
    status: 'Credited'
  },
  {
    planId: 'daily-return',
    planName: 'Daily Return',
    dateOffset: -4,
    frequency: 'Daily',
    principal: 8.22,
    interest: 3.95,
    status: 'Failed'
  },
  {
    planId: 'short-term',
    planName: 'Short Term',
    dateOffset: 0,
    frequency: 'Monthly',
    principal: 41.67,
    interest: 9.58,
    status: 'Credited'
  },
  {
    planId: 'mid-term',
    planName: 'Mid Term',
    dateOffset: -2,
    frequency: 'Monthly',
    principal: 83.33,
    interest: 20.42,
    status: 'Credited'
  },
  {
    planId: 'short-term',
    planName: 'Short Term',
    dateOffset: -30,
    frequency: 'Monthly',
    principal: 41.67,
    interest: 9.58,
    status: 'Credited'
  },
  {
    planId: 'mid-term',
    planName: 'Mid Term',
    dateOffset: -32,
    frequency: 'Monthly',
    principal: 83.33,
    interest: 20.42,
    status: 'Credited'
  },
  {
    planId: 'short-term',
    planName: 'Short Term',
    dateOffset: -60,
    frequency: 'Monthly',
    principal: 20.83,
    interest: 4.58,
    status: 'Credited'
  }
];

function buildPlanReturnSeedDocs(investorId) {
  return PLAN_RETURNS_SEED.map((row) => {
    const { dateOffset, ...rest } = row;
    const principal = Number(rest.principal) || 0;
    const interest = Number(rest.interest) || 0;
    return {
      ...rest,
      sourceType: 'plan',
      investorId,
      date: dayOffset(dateOffset),
      total: principal + interest
    };
  });
}

module.exports = { PLAN_RETURNS_SEED, buildPlanReturnSeedDocs };
