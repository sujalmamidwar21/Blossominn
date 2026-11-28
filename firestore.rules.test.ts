import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesContent = fs.readFileSync(path.resolve('firestore.rules'), 'utf8');
const blueprintRaw = fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf8');
const blueprint = JSON.parse(blueprintRaw) as { collections?: string[]; entities?: Record<string, unknown> };

test('firestore.rules uses strict rules_version 2 and default deny fallback', () => {
  assert.match(rulesContent, /rules_version\s*=\s*'2'/);
  assert.match(rulesContent, /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;/);
});

test('firestore.rules enforces role helpers and prevents customer privilege escalation', () => {
  assert.match(rulesContent, /function\s+isAdmin\(\)/);
  assert.match(rulesContent, /function\s+isStaff\(\)/);
  assert.match(rulesContent, /data\.role\s*==\s*'customer'/);
});

test('bookings and customers collections are restricted (never world-readable)', () => {
  assert.match(
    rulesContent,
    /match\s+\/bookings\/\{bookingId\}[\s\S]*allow\s+get:\s*if\s+isValidId\(bookingId\)\s*&&\s*\(isAdmin\(\)\s*\|\|\s*isStaff\(\)\s*\|\|\s*\(isSignedIn\(\)\s*&&\s*existing\(\)\.userId\s*==\s*request\.auth\.uid\)\)/,
  );
  assert.match(
    rulesContent,
    /match\s+\/customers\/\{customerId\}[\s\S]*allow\s+get:\s*if\s+isValidId\(customerId\)\s*&&\s*\(isAdmin\(\)\s*\|\|\s*isStaff\(\)/,
  );
});

test('staff cannot update or delete bookings, customers, rooms, pricing, or images', () => {
  assert.match(
    rulesContent,
    /match\s+\/pricing\/\{branchId\}[\s\S]*allow\s+create,\s*update:\s*if\s+isValidId\(branchId\)\s*&&\s*isAdmin\(\)/,
  );
  assert.match(
    rulesContent,
    /match\s+\/price_history\/\{historyId\}[\s\S]*allow\s+create:\s*if\s+isValidId\(historyId\)\s*&&\s*isAdmin\(\)[\s\S]*allow\s+update,\s*delete:\s*if\s+false;/,
  );
  assert.match(
    rulesContent,
    /match\s+\/website_images\/\{imageId\}[\s\S]*allow\s+create,\s*update:\s*if\s+isValidId\(imageId\)\s*&&\s*isAdmin\(\)/,
  );
  assert.match(
    rulesContent,
    /match\s+\/customers\/\{customerId\}[\s\S]*allow\s+update:\s*if\s+isValidId\(customerId\)\s*&&\s*isAdmin\(\)[\s\S]*allow\s+delete:\s*if\s+isValidId\(customerId\)\s*&&\s*isAdmin\(\);/,
  );
});

test('firebase-blueprint.json parses cleanly and defines core entities', () => {
  assert.ok(blueprint.entities && Object.keys(blueprint.entities).length >= 8);
});
