// HTTP-level checks for the holes found in BACKEND_AUDIT.md. Needs a throwaway database whose name ends in "_test".
import bcrypt from 'bcryptjs';
import assert from 'assert';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../../src/server/app.js';
import database from '../../src/server/config/database.js';
import env from '../../src/server/config/env.js';

assert.match(new URL(env.dbUri).pathname, /_test$/, 'Refusing to wipe a database that is not named *_test');

const CO = 'COMP-A';
const OTHER = 'COMP-B';
const results = [];
let base;

const check = async (name, fn) => {
  try { await fn(); results.push(true); console.log('  ok  ', name); }
  catch (err) { results.push(false); console.log('  FAIL', name, '-', err.message.split('\n')[0]); }
};

const tokenFor = (id, role, companyId = CO) => jwt.sign({ id, role, companyId }, env.jwtSecret, { expiresIn: '10m' });

const call = async (token, method, path, body) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
};

const run = async () => {
  await database.connect();
  await mongoose.connection.dropDatabase();
  const db = mongoose.connection.db;
  const one = (coll, filter) => db.collection(coll).findOne(filter);

  const person = (id, roleId, extra = {}) => ({
    id, employeeCode: id, name: id, email: `${id.toLowerCase()}@test.local`, phone: '9000000000', password: 'stored-hash',
    companyId: CO, roleId, role: roleId, branch: 'Main', department: 'Eng', team: 'T1', status: 'Active', accountStatus: 'Active',
    bankAccountNumber: '1234567890', monthlySalary: 50000, panNumber: 'ABCDE1234F', leaveBalance: 10, ...extra
  });
  await db.collection('companies').insertMany([
    { id: CO, name: 'A', email: 'a@test.local', status: 'Active', password: 'stored-hash' },
    { id: OTHER, name: 'B', email: 'b@test.local', status: 'Active', password: 'stored-hash' }
  ]);
  await db.collection('admins').insertOne({ id: 'SUPER-1', name: 'Root', email: 'root@test.local', password: 'stored-hash', roleId: 'super_admin', status: 'Active', companyId: CO });
  await db.collection('employees').insertMany([person('EMP-1', 'employee'), person('EMP-2', 'employee'), person('TL-1', 'team_leader')]);
  await db.collection('payroll_payments').insertOne({ id: 'PAY-1', employeeId: 'EMP-2', companyId: CO, month: 'January', year: 2027, tds: 500, pf: 300, totalDeductions: 800, netSalary: 40000 });
  await db.collection('user_sessions').insertOne({ id: 'probe' });
  const sessions = mongoose.model('UserSession').collection;
  await db.collection('user_sessions').deleteMany({});
  const session = (id, employeeId) => ({ id, employeeId, employeeName: employeeId, companyId: CO, role: 'employee', status: 'Active' });
  await sessions.insertMany([session('S-1', 'EMP-1'), session('S-1b', 'EMP-1'), session('S-2', 'EMP-2')]);

  const server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api/v1`;
  const emp = tokenFor('EMP-1', 'employee');
  const lead = tokenFor('TL-1', 'team_leader');
  const admin = tokenFor(CO, 'company_admin');

  await check('employee cannot overwrite a super admin or company', async () => {
    for (const id of ['SUPER-1', CO]) {
      const res = await call(emp, 'PUT', `/employees/${id}`, { password: 'Hacked123!' });
      assert.strictEqual(res.status, 403, `${id} gave ${res.status}`);
    }
    assert.strictEqual((await one('admins', { id: 'SUPER-1' })).password, 'stored-hash');
    assert.strictEqual((await one('companies', { id: CO })).password, 'stored-hash');
  });
  await check('employee cannot change own pay or balance, also not through operators', async () => {
    for (const body of [{ leaveBalance: 99 }, { monthlySalary: 999999 }, { accountStatus: 'Disabled' }, { $set: { monthlySalary: 1 } }, { 'leaveBalance.x': 1 }]) {
      const res = await call(emp, 'PUT', '/employees/EMP-1', body);
      assert.ok([400, 403].includes(res.status), `${JSON.stringify(body)} gave ${res.status}`);
    }
    const me = await one('employees', { id: 'EMP-1' });
    assert.strictEqual(me.monthlySalary, 50000);
    assert.strictEqual(me.leaveBalance, 10);
  });
  await check('employee can still edit own phone', async () => {
    const res = await call(emp, 'PUT', '/employees/EMP-1', { phone: '9111111111' });
    assert.strictEqual(res.status, 200, res.body.message);
  });
  await check('colleague pay and identity fields are hidden, own are not, no password hashes', async () => {
    const { body } = await call(emp, 'GET', '/employees');
    const mine = body.data.find(e => e.id === 'EMP-1');
    const theirs = body.data.find(e => e.id === 'EMP-2');
    assert.strictEqual(mine.bankAccountNumber, '1234567890');
    assert.ok(theirs.name);
    for (const field of ['bankAccountNumber', 'monthlySalary', 'panNumber']) assert.strictEqual(theirs[field], undefined, field);
    assert.ok(body.data.every(e => e.password === undefined));
  });
  await check('employee cannot write roles or permissions, can read them', async () => {
    for (const [method, path] of [['POST', '/roles'], ['PUT', '/roles/employee'], ['POST', '/roles/overrides'], ['POST', '/roles/permissions-modules']]) {
      const res = await call(emp, method, path, { name: 'x', userId: 'EMP-1', key: 'x' });
      assert.strictEqual(res.status, 403, `${method} ${path} gave ${res.status}`);
    }
    assert.strictEqual((await call(emp, 'GET', '/roles')).status, 200);
  });
  await check('company admin cannot reach another company', async () => {
    assert.strictEqual((await call(admin, 'GET', `/companies/${OTHER}`)).status, 403);
    assert.strictEqual((await call(admin, 'PUT', `/companies/${OTHER}`, { name: 'Taken' })).status, 403);
    assert.strictEqual((await call(admin, 'GET', `/companies/${CO}`)).status, 200);
  });
  await check('employee cannot change payroll', async () => {
    for (const [method, path] of [['PATCH', '/payroll/payments/fix-deductions'], ['POST', '/payroll/payments'], ['POST', '/payroll/configs'], ['POST', '/payroll/grades']]) {
      const res = await call(emp, method, path, { fields: ['tds', 'pf'] });
      assert.strictEqual(res.status, 403, `${method} ${path} gave ${res.status}`);
    }
    assert.strictEqual((await one('payroll_payments', { id: 'PAY-1' })).tds, 500);
  });
  await check('employee sees and ends only own sessions; no security admin data', async () => {
    const list = await call(emp, 'GET', '/security/sessions');
    assert.deepStrictEqual(list.body.data.map(s => s.id).sort(), ['S-1', 'S-1b']);
    assert.strictEqual((await call(emp, 'DELETE', '/security/sessions/S-2?duration=60')).status, 403);
    assert.strictEqual((await call(emp, 'GET', '/security/alerts')).status, 403);
    assert.strictEqual((await call(emp, 'DELETE', '/security/alerts')).status, 403);
    assert.strictEqual((await call(emp, 'POST', '/security/sessions/terminate-others', { keepId: 'S-1' })).status, 200);
    assert.deepStrictEqual((await sessions.find().toArray()).map(s => s.id).sort(), ['S-1', 'S-2']);
  });
  await check('leave request cannot be self-approved or filed for someone else', async () => {
    const res = await call(emp, 'POST', '/leaves', { employeeId: 'EMP-2', employeeName: 'EMP-2', type: 'Casual Leave', fromDate: '2027-02-01', toDate: '2027-02-02', days: 2, reason: 'x', status: 'Approved' });
    assert.ok(res.status < 300, res.body.message);
    assert.strictEqual(res.body.data.employeeId, 'EMP-1');
    assert.strictEqual(res.body.data.status, 'Pending');
    const negative = await call(emp, 'POST', '/leaves', { type: 'Casual Leave', fromDate: '2027-03-01', toDate: '2027-03-01', days: -5, reason: 'x' });
    assert.strictEqual(negative.status, 400);
    const own = await call(lead, 'POST', '/leaves', { type: 'Casual Leave', fromDate: '2027-02-05', toDate: '2027-02-05', days: 1, reason: 'x' });
    const approve = await call(lead, 'PUT', `/leaves/${own.body.data.id}`, { status: 'Approved' });
    assert.strictEqual(approve.status, 403, `self approve gave ${approve.status}`);
  });
  await check('punch uses the server clock; a second punch-in does not punch out', async () => {
    const forged = { employeeId: 'EMP-2', date: '2020-01-01', punchIn: '05:00 AM', punchOut: null, totalHours: 12, status: 'Present', workMode: 'WFH' };
    const first = await call(emp, 'POST', '/attendance', forged);
    assert.ok(first.status < 300, first.body.message);
    const rec = first.body.data;
    assert.strictEqual(rec.employeeId, 'EMP-1');
    assert.notStrictEqual(rec.date, '2020-01-01');
    assert.strictEqual(rec.workMode, 'WFH');
    assert.ok(!rec.totalHours, 'hours came from the client');
    const again = await call(emp, 'POST', '/attendance', forged);
    assert.strictEqual(rec.punchOut, null, 'web reads any punchOut value as already punched out');
    assert.strictEqual(again.body.data.punchOut, null);
    const out = await call(emp, 'PUT', `/attendance/${rec.id}`, { notes: 'Shift completed.' });
    assert.ok(out.status < 300, out.body.message);
    assert.match(out.body.data.punchOut, /^\d{1,2}:\d{2}/);
    const late = await call(emp, 'PUT', `/attendance/${rec.id}`, { punchOut: '11:59 PM', totalHours: 15, notes: 'n' });
    assert.strictEqual(late.body.data.punchOut, out.body.data.punchOut);
    assert.strictEqual(late.body.data.totalHours, out.body.data.totalHours);
  });
  await check('employee cannot QR punch for a colleague', async () => {
    const res = await call(emp, 'POST', '/attendance/qr-punch', { employeeId: 'EMP-2', companyId: CO });
    assert.strictEqual(res.status, 403);
  });

  await db.collection('system_settings').insertOne({ key: 'global', companyId: CO, smtpConfig: { password: 'mail-secret' } });
  await db.collection('payroll_payments').insertOne({ id: 'PAY-9', employeeId: 'EMP-2', companyId: CO, month: 'March', year: 2027, netSalary: 1 });
  await db.collection('work_reports').insertOne({ id: 'WR-1', employeeId: 'EMP-2', employeeName: 'EMP-2', companyId: CO, date: '2027-01-01', status: 'Submitted' });
  await db.collection('notifications').insertOne({ id: 'N-1', userId: 'EMP-2', companyId: CO, title: 't', message: 'private', type: 'system' });
  const denied = async (label, method, path, body) => {
    const res = await call(emp, method, path, body);
    assert.strictEqual(res.status, 403, `${label || method + ' ' + path} gave ${res.status}`);
  };

  await check('employee cannot write org structure, settings, HR or KPI admin data', async () => {
    for (const path of ['/branches', '/departments', '/teams', '/workflows', '/settings', '/holidays', '/announcements', '/announcements/emergency', '/appraisal-reviews', '/performance/goals', '/performance/pips', '/kpi-templates', '/kpi-evaluation-cycles']) {
      const probe = await call(admin, 'GET', path);
      if (probe.status === 404 && path.startsWith('/kpi')) continue;
      await denied(null, 'POST', path, { name: 'x' });
    }
  });
  await check('mail secrets are not sent to employees', async () => {
    const res = await call(emp, 'GET', '/settings');
    assert.strictEqual(res.status, 200);
    assert.ok(!JSON.stringify(res.body).includes('mail-secret'));
    assert.ok(JSON.stringify((await call(admin, 'GET', '/settings')).body).includes('mail-secret'));
  });
  await check('employees see only their own activity logs and cannot edit any', async () => {
    await call(admin, 'POST', '/activity-logs', { id: 'LOG-ADMIN', timestamp: 'now', actionType: 'x' });
    await call(emp, 'POST', '/activity-logs', { id: 'LOG-EMP', timestamp: 'now', actionType: 'x', actor: 'someone else' });
    const res = await call(emp, 'GET', '/activity-logs?actor[$ne]=nobody');
    assert.strictEqual(res.status, 200);
    assert.deepStrictEqual(res.body.data.map(l => l.id), ['LOG-EMP']);
    await denied(null, 'GET', '/activity-logs/LOG-ADMIN');
    await denied(null, 'PUT', '/activity-logs/x', { actor: 'x' });
  });
  await check('payroll dispute cannot quote a colleague payslip', async () => {
    const res = await call(emp, 'POST', '/payroll-queries', { payrollId: 'PAY-9', category: 'Salary', subject: 's', description: 'd' });
    assert.ok(res.status >= 400, `gave ${res.status}`);
  });
  await check('work reports: no editing or reading a colleague report', async () => {
    await denied(null, 'PUT', '/work-reports/WR-1', { status: 'Approved' });
    const list = await call(emp, 'GET', '/work-reports');
    assert.ok(list.body.data.every(r => r.employeeId === 'EMP-1'));
  });
  await check('notifications of others stay private; no employee broadcast', async () => {
    await denied(null, 'GET', '/notifications/N-1');
    await denied(null, 'PUT', '/notifications/N-1', { message: 'changed' });
    await denied('broadcast flag', 'POST', '/notifications', { broadcast: true, title: 't', message: 'm' });
  });
  await check('dangerous uploads are refused', async () => {
    for (const name of ['.env', 'prod.env', 'id_rsa.pem', 'page.html']) {
      const res = await call(emp, 'POST', '/documents', { name, type: name.split('.').pop(), fileUrl: 'data:text/plain;base64,eA==', category: 'Other', scope: 'Employee' });
      assert.strictEqual(res.status, 400, `${name} gave ${res.status}`);
    }
  });
  await check('file proxy only fetches company storage', async () => {
    const { isStorageUrl } = await import('../../src/server/security/files.js');
    for (const url of ['http://169.254.169.254/latest', 'https://evil.example/x', 'http://localhost:5000/api']) assert.strictEqual(isStorageUrl(url), false, url);
    assert.strictEqual(isStorageUrl(`${env.imagekitUrlEndpoint}/a.pdf`), true);
  });

  await check('login locks an account after repeated wrong passwords', async () => {
    await db.collection('employees').insertOne(person('EMP-4', 'employee', { password: await bcrypt.hash('Right-pass-1', 4) }));
    const login = (password) => call(null, 'POST', '/auth/login', { email: 'emp-4@test.local', password, companyCode: CO });
    const ok = await login('Right-pass-1');
    assert.strictEqual(ok.status, 200, ok.body.message);
    for (let i = 0; i < 5; i++) assert.strictEqual((await login('wrong-guess')).status, 401);
    assert.strictEqual((await login('Right-pass-1')).status, 429);
    await db.collection('login_attempts').deleteMany({});
  });
  await check('logout ends that login only, refreshed tokens included', async () => {
    const login = async () => (await call(null, 'POST', '/auth/login', { email: 'emp-4@test.local', password: 'Right-pass-1', companyCode: CO })).body.data.token;
    const [one_, two] = [await login(), await login()];
    const refreshed = (await call(one_, 'POST', '/auth/refresh')).body.data.token;
    assert.strictEqual((await call(one_, 'POST', '/auth/logout')).status, 200);
    assert.strictEqual((await call(one_, 'GET', '/notifications')).status, 401);
    assert.strictEqual((await call(refreshed, 'GET', '/notifications')).status, 401);
    assert.strictEqual((await call(two, 'GET', '/notifications')).status, 200);
  });
  await check('a password change ends old sessions; weak passwords are refused', async () => {
    const old = tokenFor('EMP-4', 'employee');
    for (const password of ['short1', 'password123']) {
      assert.strictEqual((await call(admin, 'PUT', '/employees/EMP-4', { password })).status, 400, password);
    }
    const res = await call(admin, 'PUT', '/employees/EMP-4', { password: 'Another-pass-2' });
    assert.strictEqual(res.status, 200, res.body.message);
    assert.strictEqual((await call(old, 'GET', '/notifications')).status, 401);
    const again = await call(null, 'POST', '/auth/login', { email: 'emp-4@test.local', password: 'Another-pass-2', companyCode: CO });
    assert.strictEqual((await call(again.body.data.token, 'GET', '/notifications')).status, 200);
  });

  await check('documents: employees change only their own files', async () => {
    await db.collection('documents').insertMany([
      { id: 'DOC-1', name: 'Policy', companyId: CO, documentScope: 'GENERAL', visibility: 'Company Wide', type: 'PDF', status: 'Active', category: 'Other', uploadedBy: CO, userId: CO, size: '1 KB', uploadDate: '2027-01-01', fileUrl: 'https://elsewhere.example/a.pdf' }
    ]);
    await denied('edit', 'PUT', '/documents/DOC-1', { name: 'x' });
    await denied('delete', 'DELETE', '/documents/DOC-1');
    await denied('archive', 'PATCH', '/documents/DOC-1/archive');
    await denied('move', 'POST', '/documents/DOC-1/move', { scope: 'GENERAL' });
    assert.strictEqual((await call(emp, 'GET', '/documents/DOC-1')).status, 200);
  });
  await check('file links carry a one-file ticket, never the login token', async () => {
    const ticket = (await call(emp, 'POST', '/documents/DOC-1/file-ticket')).body.data.token;
    const open_ = (id, token) => fetch(`${base}/documents/${id}/file?token=${token}`).then(r => r.status);
    assert.strictEqual(await open_('DOC-1', emp), 401);
    assert.strictEqual(await open_('DOC-2', ticket), 401);
    // Past the ticket check; this test file is not in company storage
    assert.strictEqual(await open_('DOC-1', ticket), 400);
    assert.strictEqual((await call(ticket, 'GET', '/notifications')).status, 401);
  });

  await check('server internals need a super admin; search text is literal', async () => {
    for (const path of ['/system', '/metrics']) {
      assert.strictEqual((await fetch(`${base.replace('/api/v1', '/health')}${path}`)).status, 401, path);
    }
    const { escapeRegex } = await import('../../src/server/utils/escapeRegex.js');
    assert.ok(!new RegExp(escapeRegex('.*')).test('abc'));
  });
  await check('an email used by another company cannot be taken over', async () => {
    await db.collection('tenant_registries').insertOne({ email: 'boss@other.local', companyId: OTHER, role: 'company_admin' });
    const name = mongoose.models.TenantRegistry.collection.name;
    if (name !== 'tenant_registries') await db.collection(name).insertOne({ email: 'boss@other.local', companyId: OTHER, role: 'company_admin' });
    const res = await call(admin, 'PUT', '/employees/EMP-2', { email: 'boss@other.local' });
    assert.strictEqual(res.status, 409, res.body.message);
  });

  await check('no reading colleague attendance, payroll summary or a chat you are not in', async () => {
    await db.collection('attendance').insertOne({ id: 'ATT-2', employeeId: 'EMP-2', companyId: CO, date: '2027-01-02', branch: 'Main', department: 'Eng' });
    await denied(null, 'GET', '/attendance/ATT-2');
    await denied(null, 'GET', '/attendance/payroll-summary?month=2027-01');
    await db.collection('conversations').insertOne({ id: 'CONV-1', companyId: CO, type: 'group', branch: 'Main', participants: [{ employeeId: 'EMP-2' }, { employeeId: 'TL-1' }] });
    await denied(null, 'GET', '/chat/conversations/CONV-1/shared-content');
    const { assertThreadMember } = await import('../../src/server/modules/chat/services/threadService.js');
    await assert.rejects(assertThreadMember('000000000000000000000000', 'EMP-1', CO));
  });

  await check('writes and logins are recorded, and the record cannot be changed', async () => {
    await call(null, 'POST', '/auth/login', { email: 'nobody@test.local', password: 'Wrong-pass-9' });
    const res = await call(admin, 'GET', '/security/audit-trail?limit=500');
    assert.ok(res.body.data.some(e => e.method === 'PUT' && e.path === '/api/v1/employees/EMP-4' && e.status === 200 && e.userId === CO));
    const failed = await db.collection('audit_trail').findOne({ path: '/api/v1/auth/login', name: 'nobody@test.local' });
    assert.strictEqual(failed.status, 401);
    assert.ok(!JSON.stringify(failed).includes('Wrong-pass-9'));
    await denied(null, 'GET', '/security/audit-trail');
    const { AuditEntry } = await import('../../src/server/security/auditTrail.js');
    await assert.rejects(AuditEntry.deleteMany({}).exec());
  });

  server.close();
  const failed = results.filter(ok => !ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  await mongoose.disconnect();
  process.exit(failed ? 1 : 0);
};

run().catch(err => { console.error(err); process.exit(1); });
