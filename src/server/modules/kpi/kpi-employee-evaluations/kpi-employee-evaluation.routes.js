/**
 * @file src/modules/kpi/kpi-employee-evaluations/kpi-employee-evaluation.routes.js
 * @description API Routes for KPI Employee Evaluations.
 */

import express from 'express';
import controller from './kpi-employee-evaluation.controller.js';
import { authenticate, staffOr } from '../../../middlewares/auth.middleware.js';
import mongoose from 'mongoose';
import { isSelfService, forbidden } from '../../../security/roles.js';

// Self-assessment is open to the person evaluated and to their team leader
const ownEvaluation = async (req, res, next) => {
  try {
    if (!isSelfService(req.user.role)) return next();
    const evaluation = await mongoose.model('KpiEmployeeEvaluation').findOne({ id: req.params.id }).lean();
    const subject = evaluation?.employeeId;
    if (subject && (subject === req.user.id || req.user.teamEmployeeIds?.includes(subject))) return next();
    next(forbidden());
  } catch (err) {
    next(err);
  }
};

const router = express.Router();

router.use(authenticate);

router.route('/')
  .get(controller.getEvaluations);

router.route('/:id')
  .get(controller.getEvaluationById);

router.route('/employee/:employeeId')
  .get(controller.getEvaluationsByEmployee);

router.route('/cycle/:cycleId')
  .get(controller.getEvaluationsByCycle);

router.route('/:id/scores')
  .patch(ownEvaluation, controller.patchScores);

router.route('/:id/refresh-auto-scores')
  .post(staffOr('KpiEmployeeEvaluation', 'update'), controller.postRefreshAutoScores);

router.route('/:id/submit')
  .post(ownEvaluation, controller.postSubmit);

router.route('/:id/return')
  .post(staffOr('KpiEmployeeEvaluation', 'update'), controller.postReturn);

router.route('/:id/approve')
  .post(staffOr('KpiEmployeeEvaluation', 'update'), controller.postApprove);

router.route('/:id/lock')
  .post(staffOr('KpiEmployeeEvaluation', 'update'), controller.postLock);

router.route('/:id/reopen')
  .post(staffOr('KpiEmployeeEvaluation', 'update'), controller.postReopen);

export default router;
