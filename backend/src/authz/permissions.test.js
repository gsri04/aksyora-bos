import test from 'node:test';
import assert from 'node:assert/strict';
import { hasWorkspacePermission } from './permissions.js';

test('owner and admin can manage modules', () => {
  assert.equal(hasWorkspacePermission('owner', 'modules.manage'), true);
  assert.equal(hasWorkspacePermission('admin', 'modules.manage'), true);
});

test('manager and employee cannot manage modules', () => {
  assert.equal(hasWorkspacePermission('manager', 'modules.manage'), false);
  assert.equal(hasWorkspacePermission('employee', 'modules.manage'), false);
});

test('unknown roles and permissions fail closed', () => {
  assert.equal(hasWorkspacePermission('superuser', 'modules.manage'), false);
  assert.equal(hasWorkspacePermission('owner', 'root.access'), false);
  assert.equal(hasWorkspacePermission(undefined, 'workspace.read'), false);
});

test('HR administration is restricted to owner and admin', () => {
  for (const role of ['owner', 'admin']) {
    assert.equal(hasWorkspacePermission(role, 'hr.employees.read'), true);
    assert.equal(hasWorkspacePermission(role, 'hr.employees.create'), true);
    assert.equal(hasWorkspacePermission(role, 'hr.employees.update'), true);
    assert.equal(hasWorkspacePermission(role, 'hr.departments.manage'), true);
  }
  assert.equal(hasWorkspacePermission('manager', 'hr.employees.create'), false);
  assert.equal(hasWorkspacePermission('employee', 'hr.employees.read'), false);
});

test('managers can read HR records but cannot modify them', () => {
  assert.equal(hasWorkspacePermission('manager', 'hr.employees.read'), true);
  assert.equal(hasWorkspacePermission('manager', 'hr.employees.update'), false);
});
