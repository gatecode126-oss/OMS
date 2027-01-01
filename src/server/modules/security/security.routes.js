/**
 * @file src/modules/security/security.routes.js
 * @description API Routes for Whitelists, Blocklists, Devices, Sessions, Alerts.
 */

import express from 'express';
import controller from './security.controller.js';
import { readAuditTrail } from '../../security/auditTrail.js';
import { authenticate, checkPermission } from '../../middlewares/auth.middleware.js';

const router = express.Router();

// Authenticate all routes
router.use(authenticate);

// Who changed what (read only: there is no route that edits it)
router.get('/audit-trail', checkPermission('Security', 'read'), readAuditTrail);

// IP Whitelist
router.route('/whitelist')
  .get(checkPermission('Security', 'read'), controller.getWhitelist)
  .post(checkPermission('Security', 'create'), controller.postWhitelist);

router.route('/whitelist/:id')
  .put(checkPermission('Security', 'update'), controller.putWhitelist)
  .delete(checkPermission('Security', 'delete'), controller.deleteWhitelist);

// IP Blocklist
router.route('/blocklist')
  .get(checkPermission('Security', 'read'), controller.getBlocklist)
  .post(checkPermission('Security', 'create'), controller.postBlocklist);

router.route('/blocklist/:id')
  .delete(checkPermission('Security', 'delete'), controller.deleteBlocklist);

// Devices
router.route('/devices')
  .get(controller.getDevices)
  .post(checkPermission('Security', 'create'), controller.postDevice);

router.route('/devices/:id')
  .put(checkPermission('Security', 'update'), controller.putDevice)
  .delete(checkPermission('Security', 'delete'), controller.deleteDevice);

// Sessions
router.route('/sessions')
  .get(controller.getSessions)
  .post(checkPermission('Security', 'create'), controller.postSession);

router.route('/sessions/terminate-others')
  .post(controller.deleteSessionsExcept);

router.route('/sessions/:id')
  .delete(controller.deleteSession);

// Alerts
router.route('/alerts')
  .get(checkPermission('Security', 'read'), controller.getAlerts)
  .delete(checkPermission('Security', 'delete'), controller.deleteAlerts);

router.route('/alerts/:id')
  .put(checkPermission('Security', 'update'), controller.putAlert);

export default router;
