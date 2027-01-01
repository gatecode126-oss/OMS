/**
 * @file src/modules/performance/performance.routes.js
 * @description API Routes for OKR Goals and Performance Improvement Plans (PIPs).
 */

import express from 'express';
import controller from './performance.controller.js';
import { authenticate, staffOr } from '../../middlewares/auth.middleware.js';

const router = express.Router();

// Authenticate all routes
router.use(authenticate);

// Goals OKR Routes
router.route('/goals')
  .get(controller.getGoals)
  .post(staffOr('Goal', 'create'), controller.postGoal);

router.route('/goals/:id')
  .put(staffOr('Goal', 'update'), controller.putGoal)
  .delete(staffOr('Goal', 'delete'), controller.deleteGoal);

// PIP Routes
router.route('/pips')
  .get(staffOr('Pip', 'update'), controller.getPips)
  .post(staffOr('Pip', 'create'), controller.postPip);

router.route('/pips/:id')
  .put(staffOr('Pip', 'update'), controller.putPip)
  .delete(staffOr('Pip', 'delete'), controller.deletePip);

export default router;
