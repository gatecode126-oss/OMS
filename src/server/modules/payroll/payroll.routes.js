/**
 * @file src/modules/payroll/payroll.routes.js
 * @description Routes for modular Payroll system.
 */

import express from 'express';
import controller from './payroll.controller.js';
import { authenticate, restrictTo, checkPermission } from '../../middlewares/auth.middleware.js';

const router = express.Router();

// Secured routes boundary
router.use(authenticate);

// 1. Fetch master state
router.get('/all', controller.getMasterData);

// 2. Grades endpoints
router.post('/grades', checkPermission('PayrollGrade', 'create'), controller.saveSalaryGrade);
router.delete('/grades/:id', checkPermission('PayrollGrade', 'delete'), controller.deleteSalaryGrade);

// 3. Loans & Advances
router.post('/loans-advances', checkPermission('PayrollLoanAdvance', 'create'), controller.createLoanAdvance);
router.post('/loans-advances/status/:id', checkPermission('PayrollLoanAdvance', 'update'), controller.updateLoanAdvanceStatus);

// 4. Bonuses & Incentives
router.post('/bonuses', checkPermission('PayrollBonus', 'create'), controller.recommendBonus);
router.post('/bonuses/status/:id', checkPermission('PayrollBonus', 'update'), controller.updateBonusStatus);

// 5. Reimbursements
router.post('/reimbursements/status/:id', checkPermission('PayrollReimbursement', 'update'), controller.updateReimbursementStatus);

// 6. Monthly processed payments
router.post('/payments', checkPermission('PayrollPayment', 'update'), controller.saveMonthlyPayment);
router.post('/payments/bulk-status', checkPermission('PayrollPayment', 'update'), controller.bulkUpdatePaymentStatus);
router.put('/payments/:empId', checkPermission('PayrollPayment', 'update'), controller.updatePaymentStatus);
router.patch('/payments/fix-deductions', restrictTo('super_admin', 'company_admin'), controller.resetPaymentDeductions);

// 7. Global penalities and maps
router.post('/configs', checkPermission('PayrollConfig', 'update'), controller.saveGlobalConfigs);

export default router;
