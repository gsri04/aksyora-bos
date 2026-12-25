import test from 'node:test';
import assert from 'node:assert/strict';
import { listModules } from './catalog.js';

test('module catalogue has unique keys', () => {
  const modules = listModules();
  const keys = modules.map((module) => module.key);
  assert.equal(new Set(keys).size, keys.length);
});

test('core business modules are present', () => {
  const keys = new Set(listModules().map((module) => module.key));
  for (const key of ['people_hr', 'finance', 'operations', 'business_intelligence']) {
    assert.ok(keys.has(key), `Missing core module: ${key}`);
  }
});

test('catalogue returns independent objects', () => {
  const first = listModules();
  first[0].name = 'Changed';
  assert.notEqual(listModules()[0].name, 'Changed');
});
