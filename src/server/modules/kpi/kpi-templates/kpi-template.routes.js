/**
 * @file src/modules/kpi/kpi-templates/kpi-template.routes.js
 * @description API Routes for KPI Templates.
 */

import express from 'express';
import controller from './kpi-template.controller.js';
import { authenticate, staffOr } from '../../../middlewares/auth.middleware.js';

const router = express.Router();

router.use(authenticate);

router.route('/')
  .get(controller.getTemplates)
  .post(staffOr('KpiTemplate', 'create'), controller.postTemplate);

router.route('/:id')
  .get(controller.getTemplateById)
  .put(staffOr('KpiTemplate', 'update'), controller.putTemplate)
  .delete(staffOr('KpiTemplate', 'delete'), controller.deleteTemplate);

router.route('/:id/publish')
  .post(staffOr('KpiTemplate', 'update'), controller.postPublish);

router.route('/:id/new-version')
  .post(staffOr('KpiTemplate', 'update'), controller.postNewVersion);

router.route('/:id/archive')
  .post(staffOr('KpiTemplate', 'update'), controller.postArchive);

export default router;
