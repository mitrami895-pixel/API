/** Seed docs for Firestore `investment-plans` collection.
 * One fixed tenure per plan: 3 / 6 / 12 months.
 * Rates are daily interest % in the range 0.45–0.60.
 */

const INVESTMENT_PLANS_SEED = [
  {
    id: 'short-term',
    name: 'Short Term',
    tagline: 'Quick cycles with small ticket sizes.',
    icon: 'pi pi-bolt',
    amounts: [100, 250, 500],
    tenures: [{ months: 3, rate: 0.45 }],
    frequency: 'Monthly',
    installmentsPerMonth: 1,
    interestRatePeriod: 'daily',
    performance: {
      avgReturn: 0.45,
      onTimeRate: 96.4,
      loansFunded: 1840,
      quarterly: [
        { label: 'Q1', value: 0.44 },
        { label: 'Q2', value: 0.45 },
        { label: 'Q3', value: 0.46 },
        { label: 'Q4', value: 0.45 },
        { label: 'Q5', value: 0.47 },
        { label: 'Q6', value: 0.45 }
      ]
    },
    active: true,
    sortOrder: 1
  },
  {
    id: 'mid-term',
    name: 'Mid Term',
    tagline: 'Balanced plan with steady monthly returns.',
    icon: 'pi pi-calendar',
    amounts: [1000, 2500, 5000],
    tenures: [{ months: 6, rate: 0.52 }],
    frequency: 'Monthly',
    installmentsPerMonth: 1,
    interestRatePeriod: 'daily',
    performance: {
      avgReturn: 0.52,
      onTimeRate: 94.8,
      loansFunded: 1215,
      quarterly: [
        { label: 'Q1', value: 0.5 },
        { label: 'Q2', value: 0.51 },
        { label: 'Q3', value: 0.53 },
        { label: 'Q4', value: 0.52 },
        { label: 'Q5', value: 0.54 },
        { label: 'Q6', value: 0.52 }
      ]
    },
    active: true,
    sortOrder: 2
  },
  {
    id: 'daily-return',
    name: 'Daily Return',
    tagline: 'Larger tickets with returns credited every day.',
    icon: 'pi pi-sun',
    amounts: [2000, 2500, 5000, 10000],
    tenures: [{ months: 12, rate: 0.6 }],
    frequency: 'Daily',
    installmentsPerMonth: 30,
    interestRatePeriod: 'daily',
    performance: {
      avgReturn: 0.6,
      onTimeRate: 93.2,
      loansFunded: 640,
      quarterly: [
        { label: 'Q1', value: 0.57 },
        { label: 'Q2', value: 0.58 },
        { label: 'Q3', value: 0.6 },
        { label: 'Q4', value: 0.59 },
        { label: 'Q5', value: 0.6 },
        { label: 'Q6', value: 0.58 }
      ]
    },
    active: true,
    sortOrder: 3
  }
];

module.exports = { INVESTMENT_PLANS_SEED };
