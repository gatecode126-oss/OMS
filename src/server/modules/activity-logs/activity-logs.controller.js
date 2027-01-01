/**
 * @file src/modules/activity-logs/activity-logs.controller.js
 * @description Controllers for ActivityLogs module.
 */

import service from './activity-logs.service.js';
import { successResponse } from '../../utils/response.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { checkActionPermission } from '../../security/permissionMatrix.js';
import { isSelfService } from '../../security/roles.js';

export const getAll = asyncHandler(async (req, res) => {
  const { role, name } = req.user;
  const seesAll = !isSelfService(role) || await checkActionPermission('ActivityLog', role, 'read');
  // Everyone else gets their own lines only (dashboard and profile "recent activity")
  const data = await service.findAll(seesAll ? req.query : { actor: name });
  return successResponse(res, data, 'Records fetched successfully');
});

export const getById = asyncHandler(async (req, res) => {
  const data = await service.findById(req.params.id);
  return successResponse(res, data, 'Record fetched successfully');
});

export const create = asyncHandler(async (req, res) => {
  const data = await service.createRecord(req.body, req.user);
  return successResponse(res, data, 'Record created successfully', 201);
});

export const update = asyncHandler(async (req, res) => {
  const data = await service.updateRecord(req.params.id, req.body, req.user);
  return successResponse(res, data, 'Record updated successfully');
});

export const remove = asyncHandler(async (req, res) => {
  const data = await service.deleteRecord(req.params.id, req.user);
  return successResponse(res, data, 'Record deleted successfully');
});

export const getPublicData = asyncHandler(async (req, res) => {
  return successResponse(res, { status: 'mock_public_data' }, 'Public record fetched');
});

export default {
  getAll,
  getById,
  create,
  update,
  remove,
  getPublicData
};
