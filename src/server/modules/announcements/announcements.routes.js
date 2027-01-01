/**
 * @file src/modules/announcements/announcements.routes.js
 * @description Router configuration mapping REST paths to controller handlers.
 */

import express from 'express';
import controller from './announcements.controller.js';
import { authenticate, staffOr } from '../../middlewares/auth.middleware.js';

const router = express.Router();

router.use(authenticate);

// Emergency Alert Endpoint
router.route('/emergency')
  .get(controller.getEmergency)
  .post(staffOr('Announcement', 'create'), controller.updateEmergency);

// Tracking Logs and Audit Logs endpoints
router.route('/tracking')
  .get(staffOr('Announcement', 'update'), controller.getTracking);

router.route('/audit-logs')
  .get(staffOr('Announcement', 'update'), controller.getAudit);

// Core Announcement CRUD Endpoints
router.route('/')
  .get(controller.getAll)
  .post(staffOr('Announcement', 'create'), controller.create);

router.route('/:id')
  .put(staffOr('Announcement', 'update'), controller.update)
  .delete(staffOr('Announcement', 'delete'), controller.remove);

// View action logging
router.route('/:id/view')
  .post(controller.logView);

// Interaction endpoints
router.route('/:id/acknowledge')
  .post(controller.acknowledge);

router.route('/:id/like')
  .post(controller.like);

// Discussion board endpoints
router.route('/:id/comment')
  .post(controller.addComment);

router.route('/:id/comment/:commentId')
  .delete(controller.deleteComment);

export default router;
