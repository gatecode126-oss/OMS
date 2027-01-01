/**
 * @file src/modules/teams/teams.routes.js
 * @description Routes for Teams module.
 */

import express from 'express';
import controller from './teams.controller.js';
import validation from './teams.validation.js';
import { validateRequest } from '../../middlewares/validation.middleware.js';
import { authenticate, restrictTo, checkPermission } from '../../middlewares/auth.middleware.js';

const router = express.Router();

// Public routes placeholder
router.get('/public', controller.getPublicData);

// Secured routes boundary
router.use(authenticate);

router.route('/')
  .get(controller.getAll)
  .post(checkPermission('Team', 'create'), validateRequest(validation.create), controller.create);

router.route('/:id')
  .get(controller.getById)
  .put(checkPermission('Team', 'update'), validateRequest(validation.update), controller.update)
  .delete(restrictTo('super_admin'), controller.remove);

export default router;
