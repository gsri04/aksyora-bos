import { Router } from 'express';
import { pool } from '../db/pool.js';
import { authenticate } from '../auth/auth.js';
import { requireWorkspacePermission } from '../authz/permissions.js';

const router = Router();
router.use(authenticate);
const isoDate = (value) => {
  if (typeof value !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const audit = (req, action, type, id) => pool.query(
  'INSERT INTO security_audit_events(workspace_id, actor_user_id, action, target_type, target_id) VALUES ($1,$2,$3,$4,$5)',
  [req.auth.workspaceId, req.auth.userId, action, type, String(id)]
);

// Attendance
router.get('/attendance', requireWorkspacePermission('hr.attendance.read'), async (req,res,next)=>{
 try{
  const date=String(req.query.date||'');
  if(date&&!isoDate(date))return res.status(400).json({error:{code:'INVALID_DATE',message:'Use YYYY-MM-DD for the attendance date.'}});
  const result=await pool.query(
   `SELECT a.id,a.attendance_date AS "attendanceDate",a.status,a.check_in_at AS "checkInAt",a.check_out_at AS "checkOutAt",a.notes,e.id AS "employeeId",e.employee_number AS "employeeNumber",e.first_name AS "firstName",e.last_name AS "lastName"
    FROM hr_attendance a JOIN hr_employees e ON e.id=a.employee_id AND e.workspace_id=a.workspace_id
    WHERE a.workspace_id=$1 AND ($2='' OR a.attendance_date=$2::date)
    ORDER BY a.attendance_date DESC,e.last_name,e.first_name LIMIT 500`,
   [req.auth.workspaceId,date]);
  return res.json({data:result.rows});
 }catch(error){return next(error);}
});
router.post('/attendance', requireWorkspacePermission('hr.attendance.manage'), async(req,res,next)=>{
 const {employeeId,attendanceDate,status='present',checkInAt=null,checkOutAt=null,notes=null}=req.body||{};
 if(!employeeId||!isoDate(attendanceDate)||!['present','absent','half_day','holiday','weekly_off','on_leave'].includes(status)|| (notes&&String(notes).length>500)){
  return res.status(400).json({error:{code:'INVALID_ATTENDANCE',message:'Check employee, date, status and notes.'}});
 }
 try{
  const result=await pool.query(
   `INSERT INTO hr_attendance(workspace_id,employee_id,attendance_date,status,check_in_at,check_out_at,notes,recorded_by_membership_id)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8)
    ON CONFLICT(workspace_id,employee_id,attendance_date) DO UPDATE SET status=EXCLUDED.status,check_in_at=EXCLUDED.check_in_at,check_out_at=EXCLUDED.check_out_at,notes=EXCLUDED.notes,updated_at=now()
    RETURNING id,employee_id AS "employeeId",attendance_date AS "attendanceDate",status,check_in_at AS "checkInAt",check_out_at AS "checkOutAt",notes`,
   [req.auth.workspaceId,employeeId,attendanceDate,status,checkInAt,checkOutAt,notes,req.auth.membershipId]);
  await audit(req,'hr.attendance.upsert','attendance',result.rows[0].id);
  return res.status(200).json({data:result.rows[0]});
 }catch(error){if(error.code==='23503')return res.status(400).json({error:{code:'INVALID_EMPLOYEE',message:'Employee was not found in this workspace.'}});return next(error);}
});

// Leave requests and manager review
router.get('/leave', requireWorkspacePermission('hr.leave.read'), async(req,res,next)=>{
 try{
  const result=await pool.query(
   `SELECT l.id,l.leave_type AS "leaveType",l.start_date AS "startDate",l.end_date AS "endDate",l.reason,l.status,l.review_note AS "reviewNote",l.created_at AS "createdAt",e.id AS "employeeId",e.employee_number AS "employeeNumber",e.first_name AS "firstName",e.last_name AS "lastName"
    FROM hr_leave_requests l JOIN hr_employees e ON e.id=l.employee_id AND e.workspace_id=l.workspace_id
    WHERE l.workspace_id=$1 ORDER BY l.created_at DESC LIMIT 300`,[req.auth.workspaceId]);
  return res.json({data:result.rows});
 }catch(error){return next(error);}
});
router.post('/leave', requireWorkspacePermission('hr.leave.manage'), async(req,res,next)=>{
 const {employeeId,leaveType,startDate,endDate,reason=null}=req.body||{};
 if(!employeeId||!['annual','sick','casual','unpaid','other'].includes(leaveType)||!isoDate(startDate)||!isoDate(endDate)||endDate<startDate||(reason&&String(reason).length>1000)){
  return res.status(400).json({error:{code:'INVALID_LEAVE',message:'Check employee, leave type, date range and reason.'}});
 }
 try{
  const result=await pool.query(
   `INSERT INTO hr_leave_requests(workspace_id,employee_id,leave_type,start_date,end_date,reason)
    VALUES($1,$2,$3,$4,$5,$6)
    RETURNING id,employee_id AS "employeeId",leave_type AS "leaveType",start_date AS "startDate",end_date AS "endDate",reason,status,created_at AS "createdAt"`,
   [req.auth.workspaceId,employeeId,leaveType,startDate,endDate,reason]);
  await audit(req,'hr.leave.create','leave_request',result.rows[0].id);
  return res.status(201).json({data:result.rows[0]});
 }catch(error){if(error.code==='23503')return res.status(400).json({error:{code:'INVALID_EMPLOYEE',message:'Employee was not found in this workspace.'}});return next(error);}
});
router.patch('/leave/:id/review', requireWorkspacePermission('hr.leave.manage'), async(req,res,next)=>{
 const status=String(req.body?.status||'');
 const reviewNote=req.body?.reviewNote?String(req.body.reviewNote).slice(0,1000):null;
 if(!['approved','rejected'].includes(status))return res.status(400).json({error:{code:'INVALID_REVIEW',message:'Review status must be approved or rejected.'}});
 try{
  const result=await pool.query(
   `UPDATE hr_leave_requests SET status=$3,reviewed_by_membership_id=$4,reviewed_at=now(),review_note=$5,updated_at=now()
    WHERE workspace_id=$1 AND id=$2 AND status='pending'
    RETURNING id,status,reviewed_at AS "reviewedAt",review_note AS "reviewNote"`,
   [req.auth.workspaceId,req.params.id,status,req.auth.membershipId,reviewNote]);
  if(!result.rowCount)return res.status(404).json({error:{code:'LEAVE_NOT_FOUND_OR_REVIEWED',message:'Pending leave request was not found.'}});
  await audit(req,'hr.leave.review','leave_request',req.params.id);
  return res.json({data:result.rows[0]});
 }catch(error){return next(error);}
});

// Leave policy configuration and annual usage summary.
const leaveTypes=['annual','sick','casual','unpaid','other'];
router.get('/leave/policies', requireWorkspacePermission('hr.leave.read'), async(req,res,next)=>{
 try{
  const result=await pool.query(
   `SELECT leave_type AS "leaveType",annual_entitlement AS "annualEntitlement",carry_forward_limit AS "carryForwardLimit",is_active AS "isActive",updated_at AS "updatedAt"
    FROM hr_leave_policies WHERE workspace_id=$1 ORDER BY leave_type`,[req.auth.workspaceId]);
  return res.json({data:result.rows});
 }catch(error){return next(error);}
});
router.put('/leave/policies/:leaveType', requireWorkspacePermission('hr.leave.policies.manage'), async(req,res,next)=>{
 const leaveType=String(req.params.leaveType||'');
 const entitlement=Number(req.body?.annualEntitlement);
 const carry=Number(req.body?.carryForwardLimit??0);
 const isActive=req.body?.isActive!==false;
 if(!leaveTypes.includes(leaveType)||!Number.isFinite(entitlement)||entitlement<0||entitlement>366||!Number.isFinite(carry)||carry<0||carry>366){
  return res.status(400).json({error:{code:'INVALID_LEAVE_POLICY',message:'Provide a supported leave type and entitlement/carry-forward values from 0 to 366.'}});
 }
 try{
  const result=await pool.query(
   `INSERT INTO hr_leave_policies(workspace_id,leave_type,annual_entitlement,carry_forward_limit,is_active,updated_by_membership_id)
    VALUES($1,$2,$3,$4,$5,$6)
    ON CONFLICT(workspace_id,leave_type) DO UPDATE SET annual_entitlement=EXCLUDED.annual_entitlement,carry_forward_limit=EXCLUDED.carry_forward_limit,is_active=EXCLUDED.is_active,updated_by_membership_id=EXCLUDED.updated_by_membership_id,updated_at=now()
    RETURNING leave_type AS "leaveType",annual_entitlement AS "annualEntitlement",carry_forward_limit AS "carryForwardLimit",is_active AS "isActive",updated_at AS "updatedAt"`,
   [req.auth.workspaceId,leaveType,entitlement,carry,isActive,req.auth.membershipId]);
  await audit(req,'hr.leave.policy.update','leave_policy',result.rows[0].leaveType);
  return res.json({data:result.rows[0]});
 }catch(error){return next(error);}
});
router.get('/leave/balances', requireWorkspacePermission('hr.leave.read'), async(req,res,next)=>{
 const year=Number(req.query.year||new Date().getUTCFullYear());
 if(!Number.isInteger(year)||year<2000||year>2100)return res.status(400).json({error:{code:'INVALID_YEAR',message:'Choose a calendar year between 2000 and 2100.'}});
 try{
  const result=await pool.query(
   `WITH types(leave_type) AS (VALUES ('annual'),('sick'),('casual'),('unpaid'),('other')),
    people AS (SELECT id,employee_number,first_name,last_name FROM hr_employees WHERE workspace_id=$1 AND employment_status<>'inactive'),
    usage AS (
      SELECT l.employee_id,l.leave_type,
       SUM((LEAST(l.end_date,make_date($2::int,12,31))-GREATEST(l.start_date,make_date($2::int,1,1))+1))::numeric(7,2) AS used
      FROM hr_leave_requests l WHERE l.workspace_id=$1 AND l.status='approved'
       AND l.start_date<=make_date($2::int,12,31) AND l.end_date>=make_date($2::int,1,1)
      GROUP BY l.employee_id,l.leave_type
    )
    SELECT p.id AS "employeeId",p.employee_number AS "employeeNumber",p.first_name AS "firstName",p.last_name AS "lastName",
      t.leave_type AS "leaveType",(CASE WHEN COALESCE(pol.is_active,FALSE) THEN COALESCE(pol.annual_entitlement,0) ELSE 0 END)::numeric(7,2) AS "annualEntitlement",
      COALESCE(pol.carry_forward_limit,0)::numeric(7,2) AS "carryForwardLimit",
      COALESCE(u.used,0)::numeric(7,2) AS "used",
      GREATEST((CASE WHEN COALESCE(pol.is_active,FALSE) THEN COALESCE(pol.annual_entitlement,0) ELSE 0 END)-COALESCE(u.used,0),0)::numeric(7,2) AS "remaining",
      COALESCE(pol.is_active,FALSE) AS "policyActive"
    FROM people p CROSS JOIN types t
    LEFT JOIN hr_leave_policies pol ON pol.workspace_id=$1 AND pol.leave_type=t.leave_type
    LEFT JOIN usage u ON u.employee_id=p.id AND u.leave_type=t.leave_type
    ORDER BY p.last_name,p.first_name,t.leave_type`,
   [req.auth.workspaceId,year]);
  return res.json({data:result.rows});
 }catch(error){return next(error);}
});

// Payroll is preparation only. Approval/payment integrations are deliberately not automated.
router.get('/payroll/periods', requireWorkspacePermission('hr.payroll.read'), async(req,res,next)=>{
 try{
  const result=await pool.query(
   `SELECT p.id,p.period_start AS "periodStart",p.period_end AS "periodEnd",p.status,p.currency,p.notes,
    count(e.id)::int AS "employeeCount",coalesce(sum(e.gross_amount),0)::numeric(14,2) AS "grossTotal",
    coalesce(sum(e.deductions_amount),0)::numeric(14,2) AS "deductionsTotal",coalesce(sum(e.net_amount),0)::numeric(14,2) AS "netTotal"
    FROM hr_payroll_periods p LEFT JOIN hr_payroll_entries e ON e.payroll_period_id=p.id AND e.workspace_id=p.workspace_id
    WHERE p.workspace_id=$1 GROUP BY p.id ORDER BY p.period_start DESC LIMIT 100`,[req.auth.workspaceId]);
  return res.json({data:result.rows});
 }catch(error){return next(error);}
});
router.post('/payroll/periods', requireWorkspacePermission('hr.payroll.manage'), async(req,res,next)=>{
 const {periodStart,periodEnd,currency='INR',notes=null}=req.body||{};
 if(!isoDate(periodStart)||!isoDate(periodEnd)||periodEnd<periodStart||!/^[A-Z]{3}$/.test(currency)||(notes&&String(notes).length>1000)){
  return res.status(400).json({error:{code:'INVALID_PAYROLL_PERIOD',message:'Check the date range, three-letter currency and notes.'}});
 }
 try{
  const result=await pool.query(
   `INSERT INTO hr_payroll_periods(workspace_id,period_start,period_end,currency,notes,created_by_membership_id)
    VALUES($1,$2,$3,$4,$5,$6) RETURNING id,period_start AS "periodStart",period_end AS "periodEnd",status,currency,notes`,
   [req.auth.workspaceId,periodStart,periodEnd,currency,notes,req.auth.membershipId]);
  await audit(req,'hr.payroll.period.create','payroll_period',result.rows[0].id);
  return res.status(201).json({data:result.rows[0]});
 }catch(error){if(error.code==='23505')return res.status(409).json({error:{code:'PAYROLL_PERIOD_EXISTS',message:'A payroll period for these dates already exists.'}});return next(error);}
});
router.patch('/payroll/periods/:id/review-status', requireWorkspacePermission('hr.payroll.manage'), async(req,res,next)=>{
 const nextStatus=String(req.body?.status||'');
 if(!['draft','review'].includes(nextStatus))return res.status(400).json({error:{code:'INVALID_PAYROLL_STATUS',message:'Payroll can only be moved between draft and review here.'}});
 try{
  const result=await pool.query(
   `UPDATE hr_payroll_periods SET status=$3,updated_at=now()
    WHERE workspace_id=$1 AND id=$2
      AND (($3='review' AND status='draft') OR ($3='draft' AND status='review'))
    RETURNING id,status,period_start AS "periodStart",period_end AS "periodEnd"`,
   [req.auth.workspaceId,req.params.id,nextStatus]);
  if(!result.rowCount)return res.status(409).json({error:{code:'PAYROLL_TRANSITION_NOT_ALLOWED',message:'Only draft periods can be submitted for review, and only review periods can be returned to draft.'}});
  await audit(req,'hr.payroll.period.status','payroll_period',req.params.id);
  return res.json({data:result.rows[0]});
 }catch(error){return next(error);}
});
router.get('/payroll/periods/:id/entries', requireWorkspacePermission('hr.payroll.read'), async(req,res,next)=>{
 try{
  const period=await pool.query(
   'SELECT id,period_start AS "periodStart",period_end AS "periodEnd",currency,status FROM hr_payroll_periods WHERE workspace_id=$1 AND id=$2',
   [req.auth.workspaceId,req.params.id]);
  if(!period.rowCount)return res.status(404).json({error:{code:'PAYROLL_PERIOD_NOT_FOUND',message:'Payroll period was not found in this workspace.'}});
  const result=await pool.query(
   `SELECT e.id,e.employee_id AS "employeeId",p.employee_number AS "employeeNumber",
           p.first_name AS "firstName",p.last_name AS "lastName",p.job_title AS "jobTitle",
           e.gross_amount AS "grossAmount",e.deductions_amount AS "deductionsAmount",
           e.net_amount AS "netAmount",e.currency,e.notes
    FROM hr_payroll_entries e
    JOIN hr_employees p ON p.id=e.employee_id AND p.workspace_id=e.workspace_id
    WHERE e.workspace_id=$1 AND e.payroll_period_id=$2
    ORDER BY p.last_name,p.first_name`,
   [req.auth.workspaceId,req.params.id]);
  return res.json({data:{period:period.rows[0],entries:result.rows}});
 }catch(error){return next(error);}
});
router.post('/payroll/periods/:id/entries', requireWorkspacePermission('hr.payroll.manage'), async(req,res,next)=>{
 const {employeeId,grossAmount,deductionsAmount=0,notes=null}=req.body||{};
 const gross=Number(grossAmount),deductions=Number(deductionsAmount);
 if(!employeeId||!Number.isFinite(gross)||!Number.isFinite(deductions)||gross<0||deductions<0||deductions>gross||(notes&&String(notes).length>1000)){
  return res.status(400).json({error:{code:'INVALID_PAYROLL_ENTRY',message:'Check employee and non-negative payroll amounts.'}});
 }
 try{
  const period=await pool.query("SELECT id,currency FROM hr_payroll_periods WHERE workspace_id=$1 AND id=$2 AND status IN ('draft','review')",[req.auth.workspaceId,req.params.id]);
  if(!period.rowCount)return res.status(404).json({error:{code:'PAYROLL_PERIOD_NOT_EDITABLE',message:'Draft or review payroll period was not found.'}});
  const result=await pool.query(
   `INSERT INTO hr_payroll_entries(workspace_id,payroll_period_id,employee_id,gross_amount,deductions_amount,currency,notes)
    VALUES($1,$2,$3,$4,$5,$6,$7)
    ON CONFLICT(workspace_id,payroll_period_id,employee_id) DO UPDATE SET gross_amount=EXCLUDED.gross_amount,deductions_amount=EXCLUDED.deductions_amount,notes=EXCLUDED.notes,updated_at=now()
    RETURNING id,employee_id AS "employeeId",gross_amount AS "grossAmount",deductions_amount AS "deductionsAmount",net_amount AS "netAmount",currency,notes`,
   [req.auth.workspaceId,req.params.id,employeeId,gross,deductions,period.rows[0].currency,notes]);
  await audit(req,'hr.payroll.entry.upsert','payroll_entry',result.rows[0].id);
  return res.status(200).json({data:result.rows[0]});
 }catch(error){if(error.code==='23503')return res.status(400).json({error:{code:'INVALID_EMPLOYEE',message:'Employee was not found in this workspace.'}});return next(error);}
});

// Recruitment
router.get('/requisitions', requireWorkspacePermission('hr.recruitment.read'), async(req,res,next)=>{
 try{
  const result=await pool.query(
   `SELECT r.id,r.requisition_code AS "requisitionCode",r.job_title AS "jobTitle",r.openings,r.employment_type AS "employmentType",r.location,r.status,d.name AS department,count(c.id)::int AS "candidateCount"
    FROM hr_requisitions r LEFT JOIN hr_departments d ON d.id=r.department_id AND d.workspace_id=r.workspace_id
    LEFT JOIN hr_candidates c ON c.requisition_id=r.id AND c.workspace_id=r.workspace_id
    WHERE r.workspace_id=$1 GROUP BY r.id,d.name ORDER BY r.created_at DESC LIMIT 200`,[req.auth.workspaceId]);
  return res.json({data:result.rows});
 }catch(error){return next(error);}
});
router.post('/requisitions', requireWorkspacePermission('hr.recruitment.manage'), async(req,res,next)=>{
 const {requisitionCode,jobTitle,departmentId=null,openings=1,employmentType='full_time',location=null,description=null}=req.body||{};
 const count=Number(openings);
 if(!requisitionCode||String(requisitionCode).length>50||!jobTitle||String(jobTitle).length>150||!Number.isInteger(count)||count<1||count>500||!['full_time','part_time','contract','intern','temporary'].includes(employmentType)||(location&&String(location).length>150)||(description&&String(description).length>5000)){
  return res.status(400).json({error:{code:'INVALID_REQUISITION',message:'Check requisition code, job title, openings and employment type.'}});
 }
 try{
  const result=await pool.query(
   `INSERT INTO hr_requisitions(workspace_id,requisition_code,job_title,department_id,openings,employment_type,location,description,created_by_membership_id)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id,requisition_code AS "requisitionCode",job_title AS "jobTitle",openings,employment_type AS "employmentType",location,status`,
   [req.auth.workspaceId,requisitionCode,jobTitle,departmentId,count,employmentType,location,description,req.auth.membershipId]);
  await audit(req,'hr.recruitment.requisition.create','requisition',result.rows[0].id);
  return res.status(201).json({data:result.rows[0]});
 }catch(error){if(error.code==='23505')return res.status(409).json({error:{code:'REQUISITION_EXISTS',message:'That requisition code is already used in this workspace.'}});if(error.code==='23503')return res.status(400).json({error:{code:'INVALID_DEPARTMENT',message:'Department was not found in this workspace.'}});return next(error);}
});
router.get('/candidates', requireWorkspacePermission('hr.recruitment.read'), async(req,res,next)=>{
 try{
  const result=await pool.query(
   `SELECT c.id,c.full_name AS "fullName",c.email,c.phone,c.stage,c.source,c.notes,c.requisition_id AS "requisitionId",r.requisition_code AS "requisitionCode",r.job_title AS "jobTitle"
    FROM hr_candidates c JOIN hr_requisitions r ON r.id=c.requisition_id AND r.workspace_id=c.workspace_id
    WHERE c.workspace_id=$1 ORDER BY c.created_at DESC LIMIT 300`,[req.auth.workspaceId]);
  return res.json({data:result.rows});
 }catch(error){return next(error);}
});
router.post('/candidates', requireWorkspacePermission('hr.recruitment.manage'), async(req,res,next)=>{
 const {requisitionId,fullName,email=null,phone=null,source=null}=req.body||{};
 if(!requisitionId||!fullName||String(fullName).length>150||(email&&(String(email).length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))||(phone&&String(phone).length>30)||(source&&String(source).length>100)){
  return res.status(400).json({error:{code:'INVALID_CANDIDATE',message:'Check requisition, candidate name and contact details.'}});
 }
 try{
  const result=await pool.query(
   `INSERT INTO hr_candidates(workspace_id,requisition_id,full_name,email,phone,source,created_by_membership_id)
    VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id,full_name AS "fullName",email,phone,stage,source,requisition_id AS "requisitionId"`,
   [req.auth.workspaceId,requisitionId,String(fullName).trim(),email?String(email).toLowerCase():null,phone,source,req.auth.membershipId]);
  await audit(req,'hr.recruitment.candidate.create','candidate',result.rows[0].id);
  return res.status(201).json({data:result.rows[0]});
 }catch(error){if(error.code==='23503')return res.status(400).json({error:{code:'INVALID_REQUISITION',message:'Requisition was not found in this workspace.'}});return next(error);}
});
router.patch('/candidates/:id/stage', requireWorkspacePermission('hr.recruitment.manage'), async(req,res,next)=>{
 const stage=String(req.body?.stage||'');
 if(!['applied','screening','interview','offer','hired','rejected','withdrawn'].includes(stage))return res.status(400).json({error:{code:'INVALID_STAGE',message:'Choose a valid recruitment stage.'}});
 try{
  const result=await pool.query('UPDATE hr_candidates SET stage=$3,updated_at=now() WHERE workspace_id=$1 AND id=$2 RETURNING id,stage',[req.auth.workspaceId,req.params.id,stage]);
  if(!result.rowCount)return res.status(404).json({error:{code:'CANDIDATE_NOT_FOUND',message:'Candidate was not found.'}});
  await audit(req,'hr.recruitment.candidate.stage','candidate',req.params.id);
  return res.json({data:result.rows[0]});
 }catch(error){return next(error);}
});
export default router;
