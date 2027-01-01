/**
 * @file src/modules/activity-logs/activity-logs.routes.js
 * @description Routes for ActivityLogs module.
 */

import express from 'express';
import controller from './activity-logs.controller.js';
import validation from './activity-logs.validation.js';
import { validateRequest } from '../../middlewares/validation.middleware.js';
import { authenticate, restrictTo, staffOr } from '../../middlewares/auth.middleware.js';
// The author of a log line is whoever is signed in, not whatever the client says
const signActor = (req, res, next) => { req.body.actor = req.user.name; next(); };

const router = express.Router();

// Public routes placeholder
router.get('/public', controller.getPublicData);

// Secured routes boundary
router.use(authenticate);

router.route('/')
  .get(staffOr('ActivityLog', 'read'), controller.getAll)
  .post(signActor, validateRequest(validation.create), controller.create);

router.route('/:id')
  .get(staffOr('ActivityLog', 'read'), controller.getById)
  .put(restrictTo('super_admin'), validateRequest(validation.update), controller.update)
  .delete(restrictTo('super_admin'), controller.remove);

export default router;
