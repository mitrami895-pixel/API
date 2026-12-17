const loanService = require('../services/loan.service');

class LoanController {
  async listMarketplace(req, res, next) {
    try {
      const data = await loanService.listMarketplace();
      res.status(200).json({
        success: true,
        message: 'Marketplace loans retrieved successfully',
        data
      });
    } catch (error) {
      next(error);
    }
  }

  async getMarketplaceLoan(req, res, next) {
    try {
      const loanId = req.body.loanId;
      if (!loanId) {
        return res.status(400).json({
          success: false,
          message: 'loanId is required'
        });
      }

      const data = await loanService.getMarketplaceLoan(loanId);
      if (!data) {
        return res.status(404).json({
          success: false,
          message: 'Loan not found'
        });
      }

      res.status(200).json({
        success: true,
        message: 'Marketplace loan retrieved successfully',
        data
      });
    } catch (error) {
      next(error);
    }
  }

  async listMyLoans(req, res, next) {
    try {
      const email = req.body.email || req.user?.email;
      const investorId = req.body.investorId || req.user?.id || null;

      if (!email && !investorId) {
        return res.status(400).json({
          success: false,
          message: 'Email or investorId is required'
        });
      }

      const data = await loanService.listMyLoans(email, investorId);
      res.status(200).json({
        success: true,
        message: 'My investments retrieved successfully',
        data
      });
    } catch (error) {
      next(error);
    }
  }

  async getMyLoanCounts(req, res, next) {
    try {
      const email = req.body.email || req.user?.email;
      const investorId = req.body.investorId || req.user?.id || null;

      if (!email && !investorId) {
        return res.status(400).json({
          success: false,
          message: 'Email or investorId is required'
        });
      }

      const data = await loanService.getMyLoanCounts(email, investorId);
      res.status(200).json({
        success: true,
        message: 'Investment counts retrieved successfully',
        data
      });
    } catch (error) {
      next(error);
    }
  }

  async createInvestments(req, res, next) {
    try {
      const email = req.body.email || req.user?.email;
      const investorId = req.body.investorId || req.user?.id || null;
      const items = req.body.investments;

      if (!email && !investorId) {
        return res.status(400).json({
          success: false,
          message: 'Email or investorId is required'
        });
      }

      const data = await loanService.createInvestments(email, items, investorId);
      res.status(200).json({
        success: true,
        message: 'Investment submitted successfully',
        data
      });
    } catch (error) {
      next(error);
    }
  }

  async listInvestmentPlans(req, res, next) {
    try {
      const data = await loanService.listInvestmentPlans();
      res.status(200).json({
        success: true,
        message: 'Investment plans retrieved successfully',
        data
      });
    } catch (error) {
      next(error);
    }
  }

  async createPlanHistory(req, res, next) {
    try {
      const email = req.body.email || req.user?.email;
      const investorId = req.body.investorId || req.user?.id || null;
      const payload = {
        planId: req.body.planId,
        amount: req.body.amount,
        tenureMonths: req.body.tenureMonths
      };

      if (!email && !investorId) {
        return res.status(400).json({
          success: false,
          message: 'Email or investorId is required'
        });
      }

      const data = await loanService.createPlanHistory(email, payload, investorId);
      res.status(200).json({
        success: true,
        message: 'Plan investment submitted successfully',
        data
      });
    } catch (error) {
      next(error);
    }
  }

  async listPlanHistory(req, res, next) {
    try {
      const email = req.body.email || req.user?.email;
      const investorId = req.body.investorId || req.user?.id || null;

      if (!email && !investorId) {
        return res.status(400).json({
          success: false,
          message: 'Email or investorId is required'
        });
      }

      const data = await loanService.listPlanHistory(email, investorId);
      res.status(200).json({
        success: true,
        message: 'Plan history retrieved successfully',
        data
      });
    } catch (error) {
      next(error);
    }
  }

  async listInvestmentReturns(req, res, next) {
    try {
      const email = req.body.email || req.user?.email;
      const investorId = req.body.investorId || req.user?.id || null;

      if (!email && !investorId) {
        return res.status(400).json({
          success: false,
          message: 'Email or investorId is required'
        });
      }

      const data = await loanService.listInvestmentReturns(email, investorId);
      res.status(200).json({
        success: true,
        message: 'Investment returns retrieved successfully',
        data
      });
    } catch (error) {
      next(error);
    }
  }

  async listPlanReturns(req, res, next) {
    try {
      const email = req.body.email || req.user?.email;
      const investorId = req.body.investorId || req.user?.id || null;

      if (!email && !investorId) {
        return res.status(400).json({
          success: false,
          message: 'Email or investorId is required'
        });
      }

      const data = await loanService.listPlanReturns(email, investorId);
      res.status(200).json({
        success: true,
        message: 'Plan returns retrieved successfully',
        data
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new LoanController();
