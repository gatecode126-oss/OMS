/**
 * @file src/modules/workflows/workflows.routes.js
 * @description Routes for Workflows module.
 */

import express from 'express';
import controller from './workflows.controller.js';
import validation from './workflows.validation.js';
import { validateRequest } from '../../middlewares/validation.middleware.js';
import { authenticate, restrictTo, checkPermission } from '../../middlewares/auth.middleware.js';

const router = express.Router();

// Public routes placeholder
router.get('/public', controller.getPublicData);

// Secured routes boundary
router.use(authenticate);

router.route('/')
  .get(controller.getAll)
  .post(checkPermission('Workflow', 'create'), validateRequest(validation.create), controller.create);

router.route('/:id')
  .get(controller.getById)
  .put(checkPermission('Workflow', 'update'), validateRequest(validation.update), controller.update)
  .delete(restrictTo('super_admin'), controller.remove);

export default router;
