import { Router } from 'express';
import { pool } from '../db/pool.js';
import { authenticate } from '../auth/auth.js';
import { requireWorkspacePermission } from '../authz/permissions.js';

const router = Router();
router.use(authenticate);

router.get('/employees', requireWorkspacePermission('hr.employees.read'), async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim().slice(0, 100);
    const result = await pool.query(
      `SELECT e.id, e.employee_number AS "employeeNumber",
              e.first_name AS "firstName", e.last_name AS "lastName",
              e.work_email AS "workEmail", e.job_title AS "jobTitle",
              e.employment_type AS "employmentType",
              e.employment_status AS "employmentStatus",
              e.date_of_joining AS "dateOfJoining",
              d.id AS "departmentId", d.name AS department
       FROM hr_employees e
       LEFT JOIN hr_departments d
         ON d.id = e.department_id AND d.workspace_id = e.workspace_id
       WHERE e.workspace_id = $1
         AND ($2 = '' OR concat_ws(' ', e.first_name, e.last_name, e.employee_number, e.job_title, d.name) ILIKE '%' || $2 || '%')
       ORDER BY e.last_name, e.first_name
       LIMIT 200`,
      [req.auth.workspaceId, search]
    );
    return res.json({ data: result.rows, meta: { count: result.rowCount, limit: 200 } });
  } catch (error) { return next(error); }
});

router.post('/employees', requireWorkspacePermission('hr.employees.create'), async (req, res, next) => {
  const body = req.body || {};
  const firstName = String(body.firstName || '').trim();
  const lastName = String(body.lastName || '').trim();
  const employeeNumber = String(body.employeeNumber || '').trim();
  const jobTitle = String(body.jobTitle || '').trim();
  const workEmail = body.workEmail ? String(body.workEmail).trim().toLowerCase() : null;
  const employmentType = String(body.employmentType || 'full_time');
  const employmentStatus = String(body.employmentStatus || 'probation');
  const dateOfJoining = body.dateOfJoining || null;
  const departmentId = body.departmentId || null;
  const validTypes = ['full_time', 'part_time', 'contract', 'intern', 'temporary'];
  const validStatuses = ['active', 'probation', 'on_leave', 'notice_period', 'inactive'];
  if (!firstName || !lastName || !employeeNumber || !jobTitle ||
      [firstName, lastName, employeeNumber, jobTitle].some((v) => v.length > 100) ||
      (workEmail && (workEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(workEmail))) ||
      !validTypes.includes(employmentType) || !validStatuses.includes(employmentStatus) ||
      (dateOfJoining && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfJoining))) {
    return res.status(400).json({ error: { code: 'INVALID_EMPLOYEE', message: 'Check the required employee fields and allowed employment values.' } });
  }
  try {
    const result = await pool.query(
      `INSERT INTO hr_employees
       (workspace_id, employee_number, first_name, last_name, work_email, job_title,
        department_id, employment_type, employment_status, date_of_joining, created_by_membership_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING id, employee_number AS "employeeNumber", first_name AS "firstName",
                 last_name AS "lastName", work_email AS "workEmail", job_title AS "jobTitle",
                 employment_type AS "employmentType", employment_status AS "employmentStatus",
                 date_of_joining AS "dateOfJoining", department_id AS "departmentId"`,
      [req.auth.workspaceId, employeeNumber, firstName, lastName, workEmail, jobTitle,
       departmentId, employmentType, employmentStatus, dateOfJoining, req.auth.membershipId]
    );
    await pool.query(
      'INSERT INTO security_audit_events(workspace_id, actor_user_id, action, target_type, target_id) VALUES ($1,$2,$3,$4,$5)',
      [req.auth.workspaceId, req.auth.userId, 'hr.employee.create', 'employee', result.rows[0].id]
    );
    return res.status(201).json({ data: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: { code: 'EMPLOYEE_CONFLICT', message: 'That employee number or work email is already in use in this workspace.' } });
    if (error.code === '23503') return res.status(400).json({ error: { code: 'INVALID_DEPARTMENT', message: 'The selected department is not in this workspace.' } });
    return next(error);
  }
});


router.patch('/employees/:id', requireWorkspacePermission('hr.employees.update'), async (req, res, next) => {
  const body = req.body || {};
  const firstName = String(body.firstName || '').trim();
  const lastName = String(body.lastName || '').trim();
  const employeeNumber = String(body.employeeNumber || '').trim();
  const jobTitle = String(body.jobTitle || '').trim();
  const workEmail = body.workEmail ? String(body.workEmail).trim().toLowerCase() : null;
  const employmentType = String(body.employmentType || 'full_time');
  const employmentStatus = String(body.employmentStatus || 'probation');
  const dateOfJoining = body.dateOfJoining || null;
  const departmentId = body.departmentId || null;
  const validTypes = ['full_time', 'part_time', 'contract', 'intern', 'temporary'];
  const validStatuses = ['active', 'probation', 'on_leave', 'notice_period', 'inactive'];
  if (!firstName || !lastName || !employeeNumber || !jobTitle ||
      [firstName, lastName, employeeNumber, jobTitle].some((v) => v.length > 100) ||
      (workEmail && (workEmail.length > 254 || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(workEmail))) ||
      !validTypes.includes(employmentType) || !validStatuses.includes(employmentStatus) ||
      (dateOfJoining && !/^\\d{4}-\\d{2}-\\d{2}$/.test(dateOfJoining))) {
    return res.status(400).json({ error: { code: 'INVALID_EMPLOYEE', message: 'Check the required employee fields and allowed employment values.' } });
  }
  try {
    const result = await pool.query(
      `UPDATE hr_employees
       SET employee_number=$3, first_name=$4, last_name=$5, work_email=$6, job_title=$7,
           department_id=$8, employment_type=$9, employment_status=$10, date_of_joining=$11,
           updated_at=now()
       WHERE workspace_id=$1 AND id=$2
       RETURNING id, employee_number AS "employeeNumber", first_name AS "firstName",
                 last_name AS "lastName", work_email AS "workEmail", job_title AS "jobTitle",
                 employment_type AS "employmentType", employment_status AS "employmentStatus",
                 date_of_joining AS "dateOfJoining", department_id AS "departmentId"`,
      [req.auth.workspaceId, req.params.id, employeeNumber, firstName, lastName, workEmail,
       jobTitle, departmentId, employmentType, employmentStatus, dateOfJoining]
    );
    if (!result.rowCount) return res.status(404).json({ error: { code: 'EMPLOYEE_NOT_FOUND', message: 'Employee not found in this workspace.' } });
    await pool.query(
      'INSERT INTO security_audit_events(workspace_id, actor_user_id, action, target_type, target_id) VALUES ($1,$2,$3,$4,$5)',
      [req.auth.workspaceId, req.auth.userId, 'hr.employee.update', 'employee', result.rows[0].id]
    );
    return res.json({ data: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: { code: 'EMPLOYEE_CONFLICT', message: 'That employee number or work email is already in use in this workspace.' } });
    if (error.code === '23503') return res.status(400).json({ error: { code: 'INVALID_DEPARTMENT', message: 'The selected department is not in this workspace.' } });
    return next(error);
  }
});

router.get('/departments', requireWorkspacePermission('hr.employees.read'), async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, name, code, status FROM hr_departments WHERE workspace_id = $1 ORDER BY name',
      [req.auth.workspaceId]
    );
    return res.json({ data: result.rows });
  } catch (error) { return next(error); }
});

router.post('/departments', requireWorkspacePermission('hr.departments.manage'), async (req, res, next) => {
  const name = String(req.body?.name || '').trim();
  const code = req.body?.code ? String(req.body.code).trim().toUpperCase() : null;
  if (!name || name.length > 100 || (code && code.length > 20)) {
    return res.status(400).json({ error: { code: 'INVALID_DEPARTMENT', message: 'Provide a department name and an optional short code.' } });
  }
  try {
    const result = await pool.query(
      'INSERT INTO hr_departments(workspace_id, name, code) VALUES ($1,$2,$3) RETURNING id, name, code, status',
      [req.auth.workspaceId, name, code]
    );
    await pool.query(
      'INSERT INTO security_audit_events(workspace_id, actor_user_id, action, target_type, target_id) VALUES ($1,$2,$3,$4,$5)',
      [req.auth.workspaceId, req.auth.userId, 'hr.department.create', 'department', result.rows[0].id]
    );
    return res.status(201).json({ data: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: { code: 'DEPARTMENT_CONFLICT', message: 'That department name or code already exists in this workspace.' } });
    return next(error);
  }
});

export default router;
