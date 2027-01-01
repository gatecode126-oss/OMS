/**
 * @file src/server/security/sessions.js
 * @description Token revocation, login lockout and the password rule.
 * Kept in MongoDB so it holds across serverless instances and without Redis.
 */

import mongoose from 'mongoose';

// A session can be refreshed for this long after login; revocations live as long
export const MAX_SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;

const expiring = (name, fields, collection) => {
  const schema = new mongoose.Schema({ _id: String, expiresAt: Date, ...fields }, { collection, versionKey: false });
  schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  return mongoose.models[name] || mongoose.model(name, schema);
};
const Revocation = expiring('Revocation', { before: Number }, 'auth_revocations');
const LoginAttempt = expiring('LoginAttempt', { fails: Number }, 'login_attempts');

const online = () => mongoose.connection.readyState === 1;
const userKey = (companyId, id) => `u:${companyId || ''}:${id}`;

const revoke = (_id) => Revocation.updateOne(
  { _id },
  { $set: { before: Date.now(), expiresAt: new Date(Date.now() + MAX_SESSION_MS) } },
  { upsert: true }
);
/** Ends one login session (the `sid` claim), including tokens refreshed from it. */
export const revokeSession = (sid) => revoke(`s:${sid}`);
/** Ends every session a user has open now. Later logins are unaffected. */
export const revokeUser = (companyId, id) => revoke(userKey(companyId, id));

/** `decoded` is a verified JWT payload. Tokens from before this change have no `sid`/`at`. */
export const isRevoked = async (decoded) => {
  if (!online()) return false;
  const signedInAt = decoded.at || decoded.iat * 1000;
  const found = await Revocation.find({
    _id: { $in: [`s:${decoded.sid}`, userKey(decoded.companyId, decoded.id)] }
  }).lean();
  return found.some(r => r._id.startsWith('s:') || signedInAt < r.before);
};

const fail = (statusCode, message) => Object.assign(new Error(message), { statusCode, status: 'fail' });

export const assertNotLocked = async (key) => {
  const entry = await LoginAttempt.findOne({ _id: key, expiresAt: { $gt: new Date() } }).lean();
  if (entry?.fails >= MAX_FAILS) {
    const minutes = Math.ceil((entry.expiresAt - Date.now()) / 60000);
    throw fail(429, `Too many failed attempts. Please try again in ${minutes} minute(s).`);
  }
};

export const recordFailure = async (key) => {
  await LoginAttempt.deleteOne({ _id: key, expiresAt: { $lte: new Date() } });
  await LoginAttempt.updateOne({ _id: key }, { $inc: { fails: 1 }, $set: { expiresAt: new Date(Date.now() + LOCK_MS) } }, { upsert: true });
};

export const clearFailures = (key) => LoginAttempt.deleteOne({ _id: key });

const COMMON = new Set(['password', 'password1', 'password123', 'password@123', '12345678', '123456789', '1234567890', 'qwerty123', 'admin123', 'admin@123', 'welcome123', 'welcome@123', 'temp@123', 'test@123', 'abc12345', 'iloveyou']);

/** Call with a new plain-text password; blank or the masked placeholder means "unchanged". */
export const assertStrongPassword = (password) => {
  if (!password || password === '••••••••') return;
  if (typeof password !== 'string' || password.length < 8) throw fail(400, 'Password must be at least 8 characters.');
  if (COMMON.has(password.toLowerCase())) throw fail(400, 'This password is too common. Please choose another one.');
};
