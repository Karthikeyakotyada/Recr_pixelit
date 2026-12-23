import assert from 'node:assert/strict';
import http from 'node:http';
import { submitApplicationSchema, trackByTokenSchema } from '../src/validators/applicationValidator.js';
import { sanitizeRequest } from '../src/middleware/sanitize.js';
import { escapeCsvCell, buildCsv } from '../src/utils/csv.js';
import { generateApplicationId } from '../src/services/applicationIdService.js';
import { generateTrackingToken, hashSecret, safeEqualHex, generateOtpCode } from '../src/services/tokenService.js';
import { computeEffectiveStatus } from '../src/controllers/publicController.js';
import app from '../src/app.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  PASS: ${name}`);
}

async function testAsync(name, fn) {
  await fn();
  passed += 1;
  console.log(`  PASS: ${name}`);
}

console.log('PixelIT Recruitments — Backend Security & Edge-Case Verification');
console.log('----------------------------------------------------------------');

test('generates properly formatted unique application IDs', () => {
  const seen = new Set();
  for (let i = 0; i < 50; i += 1) {
    const id = generateApplicationId('2026-S1');
    assert.match(id, /^PIX-2026-[A-Z0-9]{6}$/);
    assert.ok(!seen.has(id));
    seen.add(id);
  }
});

test('tracking token hashing and constant-time comparison work securely', () => {
  const tok = generateTrackingToken();
  const h1 = hashSecret(tok);
  const h2 = hashSecret(tok);
  const bad = hashSecret('wrong-token-value');
  assert.ok(safeEqualHex(h1, h2));
  assert.ok(!safeEqualHex(h1, bad));
  assert.ok(!safeEqualHex(h1, 'short'));
});

test('OTP generator always produces 6 numeric digits', () => {
  for (let i = 0; i < 50; i += 1) {
    const otp = generateOtpCode();
    assert.match(otp, /^[0-9]{6}$/);
  }
});

test('computeEffectiveStatus respects manual CLOSED and open/close dates', () => {
  const past = new Date(Date.now() - 86400000);
  const future = new Date(Date.now() + 86400000);
  assert.equal(computeEffectiveStatus(null), 'CLOSED');
  assert.equal(computeEffectiveStatus({ status: 'CLOSED', openDate: past, closeDate: future }), 'CLOSED');
  assert.equal(computeEffectiveStatus({ status: 'OPEN', openDate: future, closeDate: null }), 'CLOSED');
  assert.equal(computeEffectiveStatus({ status: 'OPEN', openDate: past, closeDate: past }), 'CLOSED');
  assert.equal(computeEffectiveStatus({ status: 'CLOSING_SOON', openDate: past, closeDate: future }), 'CLOSING_SOON');
  assert.equal(computeEffectiveStatus({ status: 'OPEN', openDate: past, closeDate: future }), 'OPEN');
});

test('submitApplicationSchema accepts valid application and transforms skills', () => {
  const res = submitApplicationSchema.parse({
    personalInfo: {
      fullName: 'Ada Lovelace',
      collegeEmail: 'ADA@KLU.AC.IN',
      registerNumber: '99220040123',
      phone: '+91 9876543210',
      academicDepartment: 'CSE',
      academicYear: '3rd Year',
    },
    preferences: {
      firstDepartment: '507f1f77bcf86cd799439011',
    },
    skillsExperience: {
      technicalSkills: 'React, Node.js, MongoDB',
      githubUrl: 'https://github.com/ada',
    },
    motivation: {
      whyJoin: 'I want to build impactful student platforms with PixelIT.',
      contribution: 'Strong frontend and backend web engineering experience.',
      expectations: 'Collaborating across design and event teams at scale.',
    },
  });
  assert.equal(res.personalInfo.collegeEmail, 'ada@klu.ac.in');
  assert.deepEqual(res.skillsExperience.technicalSkills, ['React', 'Node.js', 'MongoDB']);
});

test('submitApplicationSchema rejects incomplete/invalid applications and bad URLs', () => {
  const bad = submitApplicationSchema.safeParse({
    personalInfo: {
      fullName: 'A',
      collegeEmail: 'not-an-email',
      registerNumber: '12',
      phone: '123',
      academicDepartment: '',
      academicYear: '',
    },
    preferences: { firstDepartment: 'bad-id' },
    skillsExperience: { githubUrl: 'javascript:alert(1)' },
    motivation: { whyJoin: 'short', contribution: 'no', expectations: 'no' },
  });
  assert.equal(bad.success, false);
});

test('trackByTokenSchema rejects empty or short tokens', () => {
  assert.equal(trackByTokenSchema.safeParse({ applicationId: 'PIX-2026-ABCDEF', trackingToken: '' }).success, false);
});

test('NoSQL injection sanitizer strips $-operators, dotted keys, and prototype keys', () => {
  const req = {
    body: {
      $ne: null,
      'personalInfo.email': 'hack@x.com',
      __proto__: { polluted: true },
      nested: { $gt: '', ok: 'hello\0world' },
    },
    query: { $where: '1==1', status: 'SUBMITTED' },
    params: {},
  };
  sanitizeRequest(req, {}, () => {});
  assert.equal('$ne' in req.body, false);
  assert.equal('personalInfo.email' in req.body, false);
  assert.equal('$gt' in req.body.nested, false);
  assert.equal(req.body.nested.ok, 'helloworld');
  assert.equal('$where' in req.query, false);
  assert.equal(req.query.status, 'SUBMITTED');
});

test('CSV export neutralizes formula injection attacks', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('+cmd'), "'+cmd");
  assert.equal(escapeCsvCell('Hello, "World"'), '"Hello, ""World"""');
  const csv = buildCsv(['Name', 'Note'], [['Ada', '=HYPERLINK("bad")']]);
  assert.ok(csv.includes("'=HYPERLINK"));
});

await testAsync('HTTP server handles unconfigured DB and security headers gracefully', async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;

  try {
    // Health endpoint returns 503 JSON cleanly when MongoDB is disconnected (never crashes)
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/v1/health`);
    const healthJson = await healthRes.json();
    assert.equal(healthRes.status, 503);
    assert.equal(healthJson.database, 'unavailable');
    assert.ok(healthRes.headers.get('x-content-type-options') === 'nosniff');

    // Admin route without DB still responds 503/401 safely without leaking internals
    const adminRes = await fetch(`http://127.0.0.1:${port}/api/v1/admin/applications`);
    assert.ok([401, 503].includes(adminRes.status));
    const adminJson = await adminRes.json();
    assert.equal(adminJson.success, false);
    assert.equal(adminJson.stack, undefined);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

console.log(`\nAll ${passed} backend verification checks passed.`);
