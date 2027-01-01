/**
 * @file src/modules/employees/employees.controller.js
 * @description Controllers for Employees module.
 */

import service from './employees.service.js';
import * as exitService from './exit.service.js';
import { successResponse } from '../../utils/response.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { isSelfService } from '../../security/roles.js';

const PRIVATE_FIELDS = [
  'bankName', 'bankAccountNumber', 'bankIfscCode', 'bankUpiId', 'salaryType', 'monthlySalary', 'salaryAmount',
  'salaryDeductions', 'taxRegime', 'pfUan', 'pfContribution', 'hra', 'travel', 'medical', 'special',
  'panNumber', 'aadhaarNumber', 'payrollSummary', 'securityInfo', 'dob', 'personalEmail', 'currentAddress', 'permanentAddress',
  'emergencyContactName', 'emergencyContactPhone', 'emergencyContactPhoneAlt', 'emergencyContactRelation'
];

// Copies, because list results may be the cached objects themselves.
const present = (record, viewer) => {
  if (!record) return record;
  const out = { ...(record.toObject ? record.toObject() : record) };
  delete out.password;
  if (isSelfService(viewer.role) && out.id !== viewer.id) PRIVATE_FIELDS.forEach(field => delete out[field]);
  return out;
};

export const getAll = asyncHandler(async (req, res) => {
  const found = await service.findAll(req.query);
  const data = Array.isArray(found) ? found.map(record => present(record, req.user)) : found;
  return successResponse(res, data, 'Records fetched successfully');
});

export const getById = asyncHandler(async (req, res) => {
  const data = present(await service.findById(req.params.id), req.user);
  return successResponse(res, data, 'Record fetched successfully');
});

export const create = asyncHandler(async (req, res) => {
  const data = present(await service.createRecord(req.body, req.user), req.user);
  return successResponse(res, data, 'Record created successfully', 201);
});

export const update = asyncHandler(async (req, res) => {
  const data = present(await service.updateRecord(req.params.id, req.body, req.user), req.user);
  return successResponse(res, data, 'Record updated successfully');
});

export const remove = asyncHandler(async (req, res) => {
  const data = await service.deleteRecord(req.params.id, req.user);
  return successResponse(res, data, 'Record deleted successfully');
});

export const getPublicData = asyncHandler(async (req, res) => {
  return successResponse(res, { status: 'mock_public_data' }, 'Public record fetched');
});

export const getOpenWork = asyncHandler(async (req, res) => {
  const data = await exitService.getOpenWork(req.params.id);
  return successResponse(res, data, 'Pending work checked successfully');
});

export const deactivate = asyncHandler(async (req, res) => {
  const data = await exitService.deactivate(req.params.id, req.body, req.user);
  return successResponse(res, data, 'Employee deactivated and work reassigned successfully');
});

export const restore = asyncHandler(async (req, res) => {
  const data = await exitService.restore(req.params.id, req.user);
  return successResponse(res, data, 'Employee restored successfully');
});

export const updateAvatar = asyncHandler(async (req, res) => {
  const { avatar, photoUrl } = req.body;
  if (!avatar && !photoUrl) {
    return res.status(400).json({ status: 'fail', message: 'No avatar URL provided.' });
  }
  // Self-ownership check: any authenticated employee can only update their own avatar
  if (req.params.id !== req.user.id) {
    return res.status(403).json({ status: 'fail', message: 'Access denied: You can only update your own profile photo.' });
  }
  const data = present(await service.updateAvatarRecord(req.params.id, { avatar, photoUrl }, req.user), req.user);
  return successResponse(res, data, 'Profile photo updated successfully');
});

export default {
  getAll,
  getById,
  create,
  update,
  remove,
  getPublicData,
  getOpenWork,
  deactivate,
  restore,
  updateAvatar
};
