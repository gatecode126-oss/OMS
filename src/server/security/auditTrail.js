/**
 * @file src/server/security/auditTrail.js
 * @description Append-only record of who changed what: every write, every login, every export.
 * Holds no request bodies, so no personal data or passwords end up here.
 */

import mongoose from 'mongoose';
import logger from '../config/logger.js';

const schema = new mongoose.Schema({
  at: { type: Date, default: Date.now },
  companyId: String,
  userId: String,
  name: String,
  role: String,
  method: String,
  path: String,
  status: Number,
  ip: String
}, { collection: 'audit_trail', versionKey: false });
schema.index({ companyId: 1, at: -1 });
const appendOnly = function () { throw new Error('The audit trail cannot be changed.'); };
schema.pre(['updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne', 'deleteOne', 'deleteMany', 'findOneAndDelete'], appendOnly);

export const AuditEntry = mongoose.models.AuditEntry || mongoose.model('AuditEntry', schema);

// Frequent, low-value writes that would bury the rest
const NOISE = /^\/api\/v1\/(chat|notifications|activity-logs|auth\/refresh)/;

const worthKeeping = (method, path) => !NOISE.test(path) && (method !== 'GET' || /\/(reports|export)/.test(path));

/** Writes the entry before the response ends, so a serverless freeze cannot lose it. */
export const auditTrail = (req, res, next) => {
  const path = req.originalUrl.split('?')[0];
  if (!worthKeeping(req.method, path) || mongoose.connection.readyState !== 1) return next();
  const end = res.end;
  res.end = function (...args) {
    res.end = end;
    AuditEntry.create({
      companyId: req.user?.companyId || null,
      userId: req.user?.id || null,
      // Before login there is no user: keep the account that was tried
      name: req.user?.name || (typeof req.body?.email === 'string' ? req.body.email.slice(0, 120) : null),
      role: req.user?.role || null,
      method: req.method,
      path,
      status: res.statusCode,
      ip: req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || null
    })
      .catch(err => logger.error('Audit trail write failed: ' + err.message))
      .finally(() => end.apply(res, args));
    return res;
  };
  next();
};

/** Newest first, one company at a time. */
export const readAuditTrail = async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 100, 500);
    const filter = { companyId: req.user.companyId };
    if (req.query.before) filter.at = { $lt: new Date(req.query.before) };
    const data = await AuditEntry.find(filter).sort({ at: -1 }).limit(limit).lean();
    res.json({ status: 'success', message: 'Audit trail fetched', data });
  } catch (err) {
    next(err);
  }
};
