# AKSYORA Baseline Role and Permission Matrix

This matrix is a proposed starting policy. Actual grants must be seeded and reviewed in code before production use.

| Capability | Owner | Admin | Manager | Employee |
| --- | --- | --- | --- | --- |
| View workspace | Yes | Yes | Yes | Yes |
| Manage workspace settings | Yes | Yes | No | No |
| View members | Yes | Yes | Team scope | No by default |
| Invite members | Yes | Yes | If delegated | No |
| Manage member roles | Yes | Delegated | No | No |
| Manage roles and permissions | Yes | Delegated | No | No |
| View security audit events | Yes | Delegated | No | No |

## Enforcement requirements
- Evaluate permissions on the server for every protected operation.
- Apply team-level resource scope separately from broad module permission.
- Do not infer access from job title or UI navigation state.
- Record role changes, invitations, suspensions, exports and ownership changes in the audit log.
- Require re-authentication or MFA for high-impact administrative operations when authentication is implemented.
