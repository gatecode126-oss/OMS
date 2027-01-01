/**
 * @file src/modules/kpi/kpi-evaluation-cycles/kpi-evaluation-cycle.routes.js
 * @description API Routes for KPI Evaluation Cycles.
 */

import express from 'express';
import controller from './kpi-evaluation-cycle.controller.js';
import { authenticate, staffOr } from '../../../middlewares/auth.middleware.js';

const router = express.Router();

router.use(authenticate);

router.route('/')
  .get(controller.getCycles)
  .post(staffOr('KpiEvaluationCycle', 'create'), controller.postCycle);

router.route('/:id')
  .get(controller.getCycleById);

router.route('/:id/submit')
  .post(staffOr('KpiEvaluationCycle', 'update'), controller.postSubmit);

router.route('/:id/approve')
  .post(staffOr('KpiEvaluationCycle', 'update'), controller.postApprove);

router.route('/:id/lock')
  .post(staffOr('KpiEvaluationCycle', 'update'), controller.postLock);

export default router;
