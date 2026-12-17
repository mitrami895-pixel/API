/**
 * Seed: 20 borrowers + 20 loans (one loan per borrower).
 * Tenure buckets (5 each) match marketplace filters:
 * 3 | 6 | 12 | 24 months only.
 * Investor investments go to investments-history.
 */

const NAMES = [
  'Michael Anderson', 'Priya Sharma', 'James Okonkwo', 'Elena Petrova', 'Carlos Mendoza',
  'Aisha Rahman', 'Noah Bergstrom', 'Sofia Ricci', 'Wei Chen', 'Amara Diallo',
  'Lucas Ferreira', 'Hannah Muller', 'Omar Haddad', 'Isla Thompson', 'Kenji Tanaka',
  'Maria Santos', 'David Kowalski', 'Fatima Al-Farsi', 'Ethan Brooks', 'Yuki Nakamura'
];

const CITIES = [
  'Austin, TX', 'Chicago, IL', 'Seattle, WA', 'Denver, CO', 'Atlanta, GA',
  'Boston, MA', 'Phoenix, AZ', 'Miami, FL', 'Portland, OR', 'Nashville, TN'
];

const FREQ = ['Monthly', 'Daily', 'Weekly', 'Bi-weekly'];
const RISKS = ['A', 'B', 'C', 'A', 'B'];
const PURPOSES = [
  'Home renovation', 'Working capital', 'Medical expenses', 'Equipment purchase',
  'Education costs', 'Inventory expansion', 'Debt consolidation', 'Marketing campaign'
];

const FEES = [
  { name: 'Collection Fees', value: '2.5% of installment', conditions: 'Applied on each repayment cycle.', chargedTo: 'Borrower' },
  { name: 'Facilitation Fees', value: '1.0% of funded amount', conditions: 'Charged at funding milestone.', chargedTo: 'Borrower' },
  { name: 'Late Payment Charges', value: '$15 + 0.5% overdue', conditions: 'After 3-day grace period.', chargedTo: 'Borrower' }
];

function initials(name) {
  return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

function loanStatus(approved, funded) {
  const pct = approved > 0 ? funded / approved : 0;
  if (pct >= 0.75) return 'Almost Full';
  if (pct >= 0.15) return 'Partially Funded';
  return 'Available';
}

function classifyApp(score) {
  if (score >= 850) return 'Excellent';
  if (score >= 750) return 'Strong';
  if (score >= 650) return 'Moderate';
  return 'Elevated Review';
}

function classifyBureau(score) {
  if (score >= 780) return 'Excellent';
  if (score >= 720) return 'Good';
  if (score >= 650) return 'Fair';
  return 'Needs Attention';
}

function buildBorrowers() {
  return NAMES.map((username, i) => {
    const n = i + 1;
    const isBusiness = n % 2 === 0;
    const appScore = 650 + ((i * 17) % 280);
    const bureauScore = Math.max(520, Math.min(850, Math.round(appScore * 0.82 + 40)));
    const riskCategory = RISKS[i % RISKS.length];
    const location = CITIES[i % CITIES.length];
    const borrowerId = `BRW-${10000 + n}`;

    const base = {
      id: borrowerId,
      borrowerId,
      username,
      avatarInitials: initials(username),
      verified: appScore >= 700,
      location,
      ageRange: `${25 + (i % 4) * 5}–${29 + (i % 4) * 5}`,
      registrationDate: `2025-${String((i % 12) + 1).padStart(2, '0')}-15`,
      appScore,
      riskCategory,
      bureauScore,
      bureauClassification: classifyBureau(bureauScore),
      appScoreClassification: classifyApp(appScore),
      profileVerification: 'Verified',
      identityVerification: appScore >= 680 ? 'Verified' : 'In Review',
      contactVerification: 'Verified',
      riskAssessmentDate: `2026-${String((i % 9) + 1).padStart(2, '0')}-10`,
      repaymentHistorySummary:
        riskCategory === 'A'
          ? 'No missed payments on previous platform loans.'
          : riskCategory === 'B'
            ? 'Occasional delayed payments; resolved within grace period.'
            : 'Limited prior repayment history on this platform.',
      creditAssessmentSummary:
        'Combines bureau indicators with App Score, verification and affordability checks.',
      businessVerificationStatus: isBusiness
        ? appScore >= 750
          ? 'Verified'
          : 'Partially Verified'
        : 'Not Applicable'
    };

    if (isBusiness) {
      base.business = {
        businessName: `${username.split(' ')[0]} Enterprise`,
        businessCategory: ['Retail', 'Services', 'Logistics', 'Food & Beverage', 'Technology'][i % 5],
        registrationStatus: 'Registered',
        yearsInOperation: 2 + (i % 8),
        businessLocation: location,
        annualRevenueRange: ['$50k–$100k', '$100k–$250k', '$250k–$500k', '$500k–$1M'][i % 4],
        verificationStatus: base.businessVerificationStatus,
        description: 'Small business seeking growth capital.'
      };
    } else {
      base.employment = {
        employmentType: i % 3 === 0 ? 'Self-employed' : 'Salaried',
        employerName: ['Horizon Analytics', 'Summit Health', 'Pacific Retail', 'NovaTech', 'Self-employed'][i % 5],
        employmentDuration: `${1 + (i % 7)} years`,
        monthlyIncomeRange: ['$2,500–$3,500', '$3,500–$5,000', '$5,000–$7,500', '$7,500+'][i % 4],
        incomeVerification: appScore >= 700 ? 'Verified' : 'Pending Documents',
        professionalCategory: ['Professional Services', 'Healthcare', 'Retail', 'Technology', 'Trades'][i % 5]
      };
    }

    return base;
  });
}

/** Deterministic daily rate in [0.25, 0.35] per loan (stable across restarts). */
function dailyRateForIndex(i) {
  const steps = [0.25, 0.26, 0.27, 0.28, 0.29, 0.3, 0.31, 0.32, 0.33, 0.34, 0.35];
  return steps[(i * 7) % steps.length];
}

/** 5 loans per exact tenure (20 total): 3 | 6 | 12 | 24 months. */
const TENURE_BY_BUCKET = [
  3, 3, 3, 3, 3,
  6, 6, 6, 6, 6,
  12, 12, 12, 12, 12,
  24, 24, 24, 24, 24
];

function buildLoans(borrowers) {
  /** Exactly one loan per borrower. */
  return borrowers.map((borrower, idx) => {
    const i = idx + 1;
    const approved = 5000 + (i % 10) * 2500 + (i % 7) * 1000;
    const funded = Math.floor(approved * (0.1 + (i % 7) * 0.1));
    const available = Math.max(100, approved - funded);
    const dailyRate = dailyRateForIndex(i);
    const tenure = TENURE_BY_BUCKET[idx] ?? 12;
    const freq = FREQ[i % FREQ.length];
    const isBusiness = Boolean(borrower.business);
    const loanId = `LN-${20000 + i}`;

    return {
      id: loanId,
      loanId,
      borrowerId: borrower.borrowerId,
      loanType: isBusiness ? 'Business Loan' : 'Personal Loan',
      loanPurpose: PURPOSES[i % PURPOSES.length],
      approvedLoanAmount: approved,
      requestedLoanAmount: approved + (i % 3) * 1000,
      fundedAmount: funded,
      availableFunding: available,
      /** Daily interest rate % (0.25–0.35). Kept on annualInterestRate for API/UI field compatibility. */
      annualInterestRate: dailyRate,
      dailyInterestRate: dailyRate,
      interestRatePeriod: 'daily',
      loanTenureMonths: tenure,
      repaymentFrequency: freq,
      loanStatus: loanStatus(approved, funded),
      approvalDate: `2026-${String((i % 9) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
      repaymentStatus: funded > 0 ? 'Funding In Progress' : 'Not Started',
      interestCalculationMethod: 'Flat daily rate on principal',
      principalRepaymentTerms: `${freq} installments over ${tenure} months`,
      repaymentScheduleSummary: `${freq} repayments across ${tenure} months`,
      fees: FEES,
      agreementStatus: 'Ready for Review',
      agreementVersion: 'v2.1',
      agreementDate: `2026-${String((i % 9) + 1).padStart(2, '0')}-01`,
      agreementAvailability: 'Available for investor preview',
      illustrativeInvestment: 1000
    };
  });
}

const BORROWERS_SEED = buildBorrowers();
const LOANS_SEED = buildLoans(BORROWERS_SEED);

module.exports = { BORROWERS_SEED, LOANS_SEED };
