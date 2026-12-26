const ROLE_PERMISSIONS = Object.freeze({
  owner: ['workspace.read', 'workspace.settings.manage', 'members.read', 'members.invite', 'members.roles.manage', 'audit.read', 'modules.read', 'modules.manage', 'hr.employees.read', 'hr.employees.create', 'hr.employees.update', 'hr.departments.manage', 'hr.attendance.read', 'hr.attendance.manage', 'hr.leave.read', 'hr.leave.manage', 'hr.leave.policies.manage', 'hr.payroll.read', 'hr.payroll.manage', 'hr.recruitment.read', 'hr.recruitment.manage', 'marketing.read', 'marketing.manage', 'marketing.review'],
  admin: ['workspace.read', 'workspace.settings.manage', 'members.read', 'members.invite', 'members.roles.manage', 'audit.read', 'modules.read', 'modules.manage', 'hr.employees.read', 'hr.employees.create', 'hr.employees.update', 'hr.departments.manage', 'hr.attendance.read', 'hr.attendance.manage', 'hr.leave.read', 'hr.leave.manage', 'hr.payroll.read', 'hr.payroll.manage', 'hr.recruitment.read', 'hr.recruitment.manage', 'marketing.read', 'marketing.manage', 'marketing.review'],
  manager: ['workspace.read', 'members.read', 'modules.read', 'hr.employees.read', 'hr.attendance.read', 'hr.leave.read', 'hr.leave.manage', 'hr.recruitment.read', 'marketing.read'],
  employee: ['workspace.read', 'modules.read']
});

export function hasWorkspacePermission(role, permission) {
  if (!role || !permission || !Object.hasOwn(ROLE_PERMISSIONS, role)) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

// Authentication middleware must populate req.auth only after validating a
// signed session and active workspace membership. Never accept role from body/query.
export function requireWorkspacePermission(permission) {
  return function workspacePermissionGuard(req, res, next) {
    const auth = req.auth;
    if (!auth?.userId || !auth?.workspaceId || !auth?.membershipStatus) {
      return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign-in is required.' } });
    }
    if (auth.membershipStatus !== 'active') {
      return res.status(403).json({ error: { code: 'MEMBERSHIP_INACTIVE', message: 'Active workspace membership is required.' } });
    }
    if (!hasWorkspacePermission(auth.role, permission)) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You do not have permission to perform this action.' } });
    }
    return next();
  };
}
