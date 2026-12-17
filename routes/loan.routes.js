const express = require('express');
const router = express.Router();
const loanController = require('../controllers/loan.controller');
const { authenticate } = require('../middleware/auth');

router.post('/marketplace/list', authenticate, loanController.listMarketplace);
router.post('/marketplace/detail', authenticate, loanController.getMarketplaceLoan);
router.post('/invest', authenticate, loanController.createInvestments);
router.post('/my-loans', authenticate, loanController.listMyLoans);
router.post('/my-loans/counts', authenticate, loanController.getMyLoanCounts);
router.post('/investment-plans', authenticate, loanController.listInvestmentPlans);
router.post('/investment-plans-history', authenticate, loanController.listPlanHistory);
router.post('/investment-plans-history/create', authenticate, loanController.createPlanHistory);
router.post('/investment-returns-history', authenticate, loanController.listInvestmentReturns);
router.post('/plan-returns-history', authenticate, loanController.listPlanReturns);

module.exports = router;
