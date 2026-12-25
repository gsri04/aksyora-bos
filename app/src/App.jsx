import React, { useEffect, useMemo, useState } from 'react';
import { Activity, ArrowUpRight, Bell, Bot, BriefcaseBusiness, Building2, CalendarDays, ChartNoAxesCombined, ChevronDown, CircleHelp, Command, CreditCard, FileCheck2, LayoutGrid, Menu, Search, Settings2, ShieldCheck, Sparkles, Users, Workflow, X, Plus, Filter, Download, Clock3, UserCheck, Wallet, ClipboardList, LogIn } from 'lucide-react';

const modules = [
  {name:'People & HR',desc:'People, payroll and culture',icon:Users,tag:'PEOPLE'},
  {name:'Finance',desc:'Money in motion, clearly seen',icon:CreditCard,tag:'FINANCE'},
  {name:'Operations',desc:'Keep every process moving',icon:Workflow,tag:'OPERATIONS'},
  {name:'Business intelligence',desc:'Turn signals into decisions',icon:ChartNoAxesCombined,tag:'INTELLIGENCE'},
  {name:'Projects',desc:'Plans, owners and delivery',icon:BriefcaseBusiness,tag:'DELIVERY'},
  {name:'Governance & risk',desc:'Controls, compliance and trust',icon:ShieldCheck,tag:'GOVERNANCE'}
];
const employees = [
  {id:'AK-001',name:'Aarav Mehta',role:'People Operations',team:'Human Resources',status:'Active',type:'Full-time'},
  {id:'AK-002',name:'Diya Sharma',role:'Finance Associate',team:'Finance',status:'Active',type:'Full-time'},
  {id:'AK-003',name:'Kabir Rao',role:'Operations Executive',team:'Operations',status:'On leave',type:'Full-time'},
  {id:'AK-004',name:'Anaya Iyer',role:'Business Analyst',team:'Intelligence',status:'Active',type:'Full-time'},
  {id:'AK-005',name:'Ishaan Das',role:'Talent Associate',team:'Human Resources',status:'Probation',type:'Full-time'}
];

function PeopleWorkspace({token,onTokenChange,user}){
 const [term,setTerm]=useState('');
 const [tab,setTab]=useState('Employees');
 const [attendanceDate,setAttendanceDate]=useState(new Date().toISOString().slice(0,10));
 const [attendanceEditing,setAttendanceEditing]=useState(false);
 const [showForm,setShowForm]=useState(false);
 const [showEditForm,setShowEditForm]=useState(false);
 const [exitEmployee,setExitEmployee]=useState(null);
 const [exitForm,setExitForm]=useState({exitDate:new Date().toISOString().slice(0,10),exitType:'resignation',exitReason:''});
 const [editId,setEditId]=useState('');
 const [editForm,setEditForm]=useState({firstName:'',lastName:'',employeeNumber:'',jobTitle:'',workEmail:'',departmentId:'',employmentType:'full_time',employmentStatus:'probation',dateOfJoining:''});
 const [showAuth,setShowAuth]=useState(false);
 const [authMode,setAuthMode]=useState('login');
 const [authForm,setAuthForm]=useState({email:'',password:'',displayName:'',workspaceName:''});
 const [records,setRecords]=useState(employees);
 const [departments,setDepartments]=useState([]);
 const [tabRows,setTabRows]=useState([]);
 const [leaveBalances,setLeaveBalances]=useState([]);
 const [leavePolicies,setLeavePolicies]=useState([]);
 const [showLeavePolicyForm,setShowLeavePolicyForm]=useState(false);
 const [leavePolicyForm,setLeavePolicyForm]=useState({leaveType:'annual',annualEntitlement:'12',carryForwardLimit:'0',isActive:true});
 const [candidateRows,setCandidateRows]=useState([]);
 const [showCandidateForm,setShowCandidateForm]=useState(false);
 const [candidateForm,setCandidateForm]=useState({requisitionId:'',fullName:'',email:'',phone:'',source:''});
 const [showPayrollEntry,setShowPayrollEntry]=useState(false);
 const [payrollDetail,setPayrollDetail]=useState(null);
 const [payrollDetailLoading,setPayrollDetailLoading]=useState(false);
 const [payrollForm,setPayrollForm]=useState({periodId:'',employeeId:'',grossAmount:'',deductionsAmount:'0',notes:''});
 const [tabLoading,setTabLoading]=useState(false);
 const [showOperationForm,setShowOperationForm]=useState(false);
 const [operationForm,setOperationForm]=useState({employeeId:'',attendanceDate:new Date().toISOString().slice(0,10),status:'present',checkInAt:'',checkOutAt:'',leaveType:'annual',startDate:'',endDate:'',reason:'',periodStart:'',periodEnd:'',currency:'INR',requisitionCode:'',jobTitle:'',openings:'1',employmentType:'full_time',location:''});
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [form,setForm]=useState({firstName:'',lastName:'',employeeNumber:'',jobTitle:'',workEmail:'',departmentId:'',employmentType:'full_time',employmentStatus:'probation',dateOfJoining:''});
 const api=async(path,options={})=>{
  const response=await fetch('/api'+path,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(options.headers||{})}});
  const payload=response.status===204?{}:await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(payload?.error?.message||'The request could not be completed.');
  return payload.data;
 };
 useEffect(()=>{
  if(!token)return;
  let live=true;
  setLoading(true);setError('');
  Promise.all([api('/hr/employees'),api('/hr/departments')]).then(([people,teams])=>{
   if(!live)return;
   setRecords(people.map(e=>({id:e.employeeNumber,name:e.firstName+' '+e.lastName,role:e.jobTitle,team:e.department||'Unassigned',status:e.employmentStatus==='active'?'Active':e.employmentStatus==='on_leave'?'On leave':e.employmentStatus==='inactive'?'Inactive':e.employmentStatus==='notice_period'?'Notice period':'Probation',type:e.employmentType.replace('_','-'),raw:e})));
   setDepartments(teams);
  }).catch(e=>{if(live)setError(e.message);}).finally(()=>{if(live)setLoading(false);});
  return()=>{live=false;};
 },[token]);
 useEffect(()=>{
  if(!token||tab==='Employees'){setTabRows([]);return;}
  const paths={Attendance:'/hr/attendance',Leave:'/hr/leave',Payroll:'/hr/payroll/periods',Recruitment:'/hr/requisitions'};
  let live=true;setTabLoading(true);setError('');
  api(paths[tab]+(tab==='Attendance'?'?date='+encodeURIComponent(attendanceDate):'')).then(data=>{if(live)setTabRows(data||[]);}).catch(err=>{if(live)setError(err.message);}).finally(()=>{if(live)setTabLoading(false);});
  if(tab==='Recruitment')api('/hr/candidates').then(data=>{if(live)setCandidateRows(data||[]);}).catch(err=>{if(live)setError(err.message);});
  if(tab==='Leave'){Promise.all([api('/hr/leave/balances'),api('/hr/leave/policies')]).then(([balances,policies])=>{if(live){setLeaveBalances(balances||[]);setLeavePolicies(policies||[]);}}).catch(err=>{if(live)setError(err.message);});}
  return()=>{live=false;};
 },[token,tab,attendanceDate]);
 const tabColumns={
  Attendance:[['Employee',r=>(r.firstName||'')+' '+(r.lastName||'')],['Date',r=>r.attendanceDate],['Status',r=>r.status],['Check in',r=>r.checkInAt?new Date(r.checkInAt).toLocaleTimeString(): ''],['Check out',r=>r.checkOutAt?new Date(r.checkOutAt).toLocaleTimeString(): '']],
  Leave:[['Employee',r=>(r.firstName||'')+' '+(r.lastName||'')],['Type',r=>r.leaveType],['From',r=>r.startDate],['To',r=>r.endDate],['Status',r=>r.status]],
  Payroll:[['Period',r=>r.periodStart+' to '+r.periodEnd],['Employees',r=>r.employeeCount],['Gross',r=>r.currency+' '+r.grossTotal],['Deductions',r=>r.currency+' '+r.deductionsTotal],['Net',r=>r.currency+' '+r.netTotal],['Status',r=>r.status]],
  Recruitment:[['Requisition',r=>r.requisitionCode],['Role',r=>r.jobTitle],['Department',r=>r.department||'Unassigned'],['Openings',r=>r.openings],['Candidates',r=>r.candidateCount],['Status',r=>r.status]]
 };
 const filtered=useMemo(()=>records.filter(e=>[e.name,e.id,e.role,e.team].join(' ').toLowerCase().includes(term.toLowerCase())),[records,term]);
 const active=records.filter(e=>e.status==='Active').length;
 async function submitAuth(e){
  e.preventDefault();setError('');setNotice('');
  try{
   const result=await api('/auth/'+(authMode==='login'?'login':'register'),{method:'POST',body:JSON.stringify(authForm)});
   onTokenChange(result.token,result.user);
   setShowAuth(false);setNotice('You are signed in. Loading workspace records...');
  }catch(err){setError(err.message);}
 }
 async function addEmployee(e){
  e.preventDefault();setError('');setNotice('');
  try{
   const [firstName,...lastParts]=form.firstName.trim().split(/\s+/);
   const result=await api('/hr/employees',{method:'POST',body:JSON.stringify({...form,firstName,lastName:form.lastName.trim()||lastParts.join(' '),dateOfJoining:form.dateOfJoining||null,departmentId:form.departmentId||null,workEmail:form.workEmail||null})});
   setRecords(prev=>[{id:result.employeeNumber,name:result.firstName+' '+result.lastName,role:result.jobTitle,team:departments.find(d=>d.id===result.departmentId)?.name||'Unassigned',status:result.employmentStatus==='active'?'Active':'Probation',type:result.employmentType.replace('_','-'),raw:result},...prev]);
   setForm({firstName:'',lastName:'',employeeNumber:'',jobTitle:'',workEmail:'',departmentId:'',employmentType:'full_time',employmentStatus:'probation',dateOfJoining:''});
   setShowForm(false);setNotice('Employee saved to your workspace database.');
  }catch(err){setError(err.message);}
 }
 async function startEditEmployee(employee){
  const raw=employee.raw;
  if(!raw?.id)return;
  setEditId(raw.id);
  setEditForm({firstName:raw.firstName||'',lastName:raw.lastName||'',employeeNumber:raw.employeeNumber||'',jobTitle:raw.jobTitle||'',workEmail:raw.workEmail||'',departmentId:raw.departmentId||'',employmentType:raw.employmentType||'full_time',employmentStatus:raw.employmentStatus||'probation',dateOfJoining:raw.dateOfJoining?String(raw.dateOfJoining).slice(0,10):''});
  setShowEditForm(true);setShowForm(false);setError('');setNotice('');
 }
 async function saveEmployeeEdit(e){
  e.preventDefault();setError('');setNotice('');
  try{
   const result=await api('/hr/employees/'+editId,{method:'PATCH',body:JSON.stringify({...editForm,dateOfJoining:editForm.dateOfJoining||null,departmentId:editForm.departmentId||null,workEmail:editForm.workEmail||null})});
   setRecords(prev=>prev.map(r=>r.raw?.id===editId?{id:result.employeeNumber,name:result.firstName+' '+result.lastName,role:result.jobTitle,team:departments.find(d=>d.id===result.departmentId)?.name||'Unassigned',status:result.employmentStatus==='active'?'Active':result.employmentStatus==='on_leave'?'On leave':result.employmentStatus==='inactive'?'Inactive':result.employmentStatus==='notice_period'?'Notice period':'Probation',type:result.employmentType.replace('_','-'),raw:result}:r));
   setShowEditForm(false);setEditId('');setNotice('Employee record updated and audit event recorded.');
  }catch(err){setError(err.message);}
 }
 async function recordEmployeeExit(e){
  e.preventDefault();setError('');setNotice('');
  try{
   const result=await api('/hr/employees/'+exitEmployee.id+'/exit',{method:'PATCH',body:JSON.stringify(exitForm)});
   setRecords(prev=>prev.map(r=>r.raw?.id===exitEmployee.id?{...r,status:'Inactive',raw:{...r.raw,...result}}:r));
   setExitEmployee(null);setExitForm({exitDate:new Date().toISOString().slice(0,10),exitType:'resignation',exitReason:''});
   setNotice('Employee exit recorded. The employee history and related records are preserved.');
  }catch(err){setError(err.message);}
 }
 async function editAttendanceRecord(row){
  setAttendanceEditing(true);
  setOperationForm(prev=>({...prev,employeeId:row.employeeId,attendanceDate:String(row.attendanceDate).slice(0,10),status:row.status,checkInAt:row.checkInAt?new Date(row.checkInAt).toISOString().slice(0,16):'',checkOutAt:row.checkOutAt?new Date(row.checkOutAt).toISOString().slice(0,16):''}));
  setShowOperationForm(true);setError('');setNotice('');
 }
 async function submitOperation(e){
  e.preventDefault();setError('');setNotice('');
  try{
   let path='',body={};
   if(tab==='Attendance'){path='/hr/attendance';body={employeeId:operationForm.employeeId,attendanceDate:operationForm.attendanceDate,status:operationForm.status,checkInAt:operationForm.checkInAt||null,checkOutAt:operationForm.checkOutAt||null};}
   if(tab==='Leave'){path='/hr/leave';body={employeeId:operationForm.employeeId,leaveType:operationForm.leaveType,startDate:operationForm.startDate,endDate:operationForm.endDate,reason:operationForm.reason||null};}
   if(tab==='Payroll'){path='/hr/payroll/periods';body={periodStart:operationForm.periodStart,periodEnd:operationForm.periodEnd,currency:operationForm.currency,notes:operationForm.reason||null};}
   if(tab==='Recruitment'){path='/hr/requisitions';body={requisitionCode:operationForm.requisitionCode,jobTitle:operationForm.jobTitle,openings:Number(operationForm.openings),employmentType:operationForm.employmentType,location:operationForm.location||null};}
   await api(path,{method:'POST',body:JSON.stringify(body)});
   const refreshPaths={Attendance:'/hr/attendance',Leave:'/hr/leave',Payroll:'/hr/payroll/periods',Recruitment:'/hr/requisitions'};
   const refreshed=await api(refreshPaths[tab]);
   setTabRows(refreshed||[]);setShowOperationForm(false);setAttendanceEditing(false);
   setNotice(tab+' record saved to your workspace.');
  }catch(err){setError(err.message);}
 }
 async function saveLeavePolicy(e){
  e.preventDefault();setError('');setNotice('');
  try{await api('/hr/leave/policies/'+leavePolicyForm.leaveType,{method:'PUT',body:JSON.stringify({annualEntitlement:Number(leavePolicyForm.annualEntitlement),carryForwardLimit:Number(leavePolicyForm.carryForwardLimit),isActive:leavePolicyForm.isActive})});const policies=await api('/hr/leave/policies');setLeavePolicies(policies||[]);const balances=await api('/hr/leave/balances');setLeaveBalances(balances||[]);setShowLeavePolicyForm(false);setNotice('Leave policy saved. Balances refreshed.');}catch(err){setError(err.message);}
 }
 async function addCandidate(e){
  e.preventDefault();setError('');setNotice('');
  try{await api('/hr/candidates',{method:'POST',body:JSON.stringify(candidateForm)});const data=await api('/hr/candidates');setCandidateRows(data||[]);setCandidateForm({requisitionId:'',fullName:'',email:'',phone:'',source:''});setShowCandidateForm(false);setNotice('Candidate added to recruitment pipeline.');}catch(err){setError(err.message);}
 }
 async function changeCandidateStage(id,stage){
  setError('');try{await api('/hr/candidates/'+id+'/stage',{method:'PATCH',body:JSON.stringify({stage})});const data=await api('/hr/candidates');setCandidateRows(data||[]);setNotice('Candidate stage updated.');}catch(err){setError(err.message);}
 }
 async function changePayrollReviewStatus(periodId,status){
  setError('');setNotice('');
  try{
   await api('/hr/payroll/periods/'+periodId+'/review-status',{method:'PATCH',body:JSON.stringify({status})});
   const refreshed=await api('/hr/payroll/periods');setTabRows(refreshed||[]);
   if(payrollDetail?.period?.id===periodId)setPayrollDetail({...payrollDetail,period:{...payrollDetail.period,status}});
   setNotice(status==='review'?'Payroll period submitted for review.':'Payroll period returned to draft.');
  }catch(err){setError(err.message);}
 }
 async function viewPayrollEntries(periodId){
  setError('');setPayrollDetailLoading(true);
  try{const result=await api('/hr/payroll/periods/'+periodId+'/entries');setPayrollDetail(result);}
  catch(err){setError(err.message);setPayrollDetail(null);}
  finally{setPayrollDetailLoading(false);}
 }
 async function addPayrollEntry(e){
  e.preventDefault();setError('');setNotice('');
  try{await api('/hr/payroll/periods/'+payrollForm.periodId+'/entries',{method:'POST',body:JSON.stringify({employeeId:payrollForm.employeeId,grossAmount:Number(payrollForm.grossAmount),deductionsAmount:Number(payrollForm.deductionsAmount),notes:payrollForm.notes||null})});const data=await api('/hr/payroll/periods');setTabRows(data||[]);setShowPayrollEntry(false);setNotice('Payroll preparation entry saved.');}catch(err){setError(err.message);}
 }
 async function reviewLeave(id,status){
  setError('');setNotice('');
  try{
   await api('/hr/leave/'+id+'/review',{method:'PATCH',body:JSON.stringify({status})});
   const refreshed=await api('/hr/leave');
   setTabRows(refreshed||[]);
   setNotice('Leave request '+status+'.');
  }catch(err){setError(err.message);}
 }
 async function signOut(){
  try{await api('/auth/logout',{method:'POST'});}catch{}
  onTokenChange('',null);setRecords(employees);setNotice('Signed out.');
 }
 return <div className="content">
  <div className="eyebrow"><i/> PEOPLE, ORGANISATION & CULTURE</div>
  <div className="workspace-heading"><div><h1>People <em>& HR</em></h1><p>Your employee operations, organised in one workspace.</p></div><div className="hr-actions">{token&&<button className="tool-button" onClick={signOut}>Sign out</button>}<button className="primary-action" onClick={()=>token?setShowForm(v=>!v):setShowAuth(v=>!v)}>{token?<><Plus size={16}/> Add employee</>:<><LogIn size={16}/> Connect workspace</>}</button></div></div>
  {!token&&<div className="connection-note"><b>Preview mode</b><span>These are sample records. Connect a workspace to load and save real employee records.</span></div>}
  {error&&<div className="api-message error-message" role="alert">{error}</div>}
  {notice&&<div className="api-message success-message">{notice}</div>}
  {showAuth&&!token&&<form className="employee-form auth-form" onSubmit={submitAuth}><div className="form-title"><b>{authMode==='login'?'Sign in to AKSYORA':'Create your business workspace'}</b><button type="button" className="plain-icon" onClick={()=>setShowAuth(false)}><X size={17}/></button></div>
   {authMode==='register'&&<div className="form-grid"><label>Your name<input required maxLength="100" value={authForm.displayName} onChange={e=>setAuthForm({...authForm,displayName:e.target.value})} placeholder="Full name"/></label><label>Business / workspace name<input required maxLength="100" value={authForm.workspaceName} onChange={e=>setAuthForm({...authForm,workspaceName:e.target.value})} placeholder="Your business"/></label></div>}
   <div className="form-grid"><label>Email address<input required type="email" maxLength="254" value={authForm.email} onChange={e=>setAuthForm({...authForm,email:e.target.value})} placeholder="you@example.com"/></label><label>Password<input required type="password" minLength="12" maxLength="128" value={authForm.password} onChange={e=>setAuthForm({...authForm,password:e.target.value})} placeholder="At least 12 characters"/></label></div>
   <div className="form-actions"><span>{authMode==='register'?'Use a strong password. Email verification is not enabled yet.':'Your session stays in this browser tab.'}</span><button className="primary-action" type="submit">{authMode==='login'?'Sign in':'Create workspace'}</button></div>
   <button type="button" className="auth-switch" onClick={()=>{setAuthMode(authMode==='login'?'register':'login');setError('');}}>{authMode==='login'?'New to AKSYORA? Create a workspace':'Already have a workspace? Sign in'}</button>
  </form>}
  <div className="stat-grid">
   <div className="stat-card"><span><Users size={17}/></span><small>TOTAL EMPLOYEES</small><strong>{records.length}</strong><em>{token?'Workspace records':'Preview records'}</em></div>
   <div className="stat-card"><span><UserCheck size={17}/></span><small>ACTIVE EMPLOYEES</small><strong>{active}</strong><em>Currently active</em></div>
   <div className="stat-card"><span><Clock3 size={17}/></span><small>ON LEAVE</small><strong>{records.filter(e=>e.status==='On leave').length}</strong><em>Current leave records</em></div>
   <div className="stat-card"><span><Wallet size={17}/></span><small>PAYROLL</small><strong>Setup</strong><em>Not connected yet</em></div>
  </div>
  {showEditForm&&token&&<form className="employee-form" onSubmit={saveEmployeeEdit}><div className="form-title"><b>Edit employee record</b><button type="button" className="plain-icon" onClick={()=>setShowEditForm(false)}><X size={17}/></button></div><div className="form-grid"><label>First name<input required maxLength="100" value={editForm.firstName} onChange={e=>setEditForm({...editForm,firstName:e.target.value})}/></label><label>Last name<input required maxLength="100" value={editForm.lastName} onChange={e=>setEditForm({...editForm,lastName:e.target.value})}/></label><label>Employee ID<input required maxLength="100" value={editForm.employeeNumber} onChange={e=>setEditForm({...editForm,employeeNumber:e.target.value})}/></label><label>Job title<input required maxLength="100" value={editForm.jobTitle} onChange={e=>setEditForm({...editForm,jobTitle:e.target.value})}/></label><label>Work email<input type="email" value={editForm.workEmail} onChange={e=>setEditForm({...editForm,workEmail:e.target.value})}/></label><label>Department<select value={editForm.departmentId} onChange={e=>setEditForm({...editForm,departmentId:e.target.value})}><option value="">Unassigned</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label><label>Employment type<select value={editForm.employmentType} onChange={e=>setEditForm({...editForm,employmentType:e.target.value})}>{['full_time','part_time','contract','intern','temporary'].map(x=><option key={x} value={x}>{x.replace('_',' ')}</option>)}</select></label><label>Employment status<select value={editForm.employmentStatus} onChange={e=>setEditForm({...editForm,employmentStatus:e.target.value})}>{['active','probation','on_leave','notice_period'].map(x=><option key={x} value={x}>{x.replace('_',' ')}</option>)}</select></label><label>Date of joining<input type="date" value={editForm.dateOfJoining} onChange={e=>setEditForm({...editForm,dateOfJoining:e.target.value})}/></label></div><div className="form-actions"><span>Updates are workspace-scoped and audit logged.</span><button className="primary-action" type="submit">Save changes</button></div></form>}
  {exitEmployee&&token&&<form className="employee-form" onSubmit={recordEmployeeExit}><div className="form-title"><b>Record employee exit · {exitEmployee.name}</b><button type="button" className="plain-icon" onClick={()=>setExitEmployee(null)}><X size={17}/></button></div><div className="form-grid"><label>Last working date<input required type="date" value={exitForm.exitDate} onChange={e=>setExitForm({...exitForm,exitDate:e.target.value})}/></label><label>Exit type<select required value={exitForm.exitType} onChange={e=>setExitForm({...exitForm,exitType:e.target.value})}>{[['resignation','Resignation'],['termination','Termination'],['retirement','Retirement'],['contract_end','Contract ended'],['other','Other']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label className="wide-field">Reason / notes<textarea maxLength="1000" value={exitForm.exitReason} onChange={e=>setExitForm({...exitForm,exitReason:e.target.value})} placeholder="Optional, factual exit notes"/></label></div><div className="form-actions"><span>Records are retained. This action marks employment inactive and is audit logged.</span><button className="primary-action" type="submit">Save exit record</button></div></form>}
  {showForm&&token&&<form className="employee-form" onSubmit={addEmployee}><div className="form-title"><b>Add employee record</b><button type="button" className="plain-icon" onClick={()=>setShowForm(false)}><X size={17}/></button></div><div className="form-grid"><label>First name<input required maxLength="100" value={form.firstName} onChange={e=>setForm({...form,firstName:e.target.value})} placeholder="First name"/></label><label>Last name<input required maxLength="100" value={form.lastName} onChange={e=>setForm({...form,lastName:e.target.value})} placeholder="Last name"/></label><label>Employee ID<input required maxLength="100" value={form.employeeNumber} onChange={e=>setForm({...form,employeeNumber:e.target.value})} placeholder="e.g. AK-006"/></label><label>Job title<input required maxLength="100" value={form.jobTitle} onChange={e=>setForm({...form,jobTitle:e.target.value})} placeholder="Job title"/></label><label>Work email<input type="email" value={form.workEmail} onChange={e=>setForm({...form,workEmail:e.target.value})} placeholder="Optional"/></label><label>Department<select value={form.departmentId} onChange={e=>setForm({...form,departmentId:e.target.value})}><option value="">Unassigned</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label><label>Employment type<select value={form.employmentType} onChange={e=>setForm({...form,employmentType:e.target.value})}><option value="full_time">Full-time</option><option value="part_time">Part-time</option><option value="contract">Contract</option><option value="intern">Intern</option><option value="temporary">Temporary</option></select></label><label>Date of joining<input type="date" value={form.dateOfJoining} onChange={e=>setForm({...form,dateOfJoining:e.target.value})}/></label></div><div className="form-actions"><span>Saved securely to the connected workspace.</span><button className="primary-action" type="submit">Save employee</button></div></form>}
  <div className="people-tabs">{['Employees','Attendance','Leave','Payroll','Recruitment'].map(t=><button key={t} className={tab===t?'active':''} onClick={()=>setTab(t)}>{t}</button>)}</div>
  {tab==='Employees'?<section className="data-panel"><div className="panel-heading"><div><h3>Employee directory</h3><p>{token?'Your saved employee records.':'Preview employee records.'}</p></div><div className="table-tools"><div className="search-box"><Search size={15}/><input value={term} onChange={e=>setTerm(e.target.value)} placeholder="Search employees"/></div><button className="tool-button" onClick={()=>setTerm('')}><Filter size={15}/> Clear</button></div></div>{loading&&<div className="loading-line">Loading workspace records...</div>}<div className="table-wrap"><table className="employee-table"><thead><tr><th>EMPLOYEE</th><th>EMPLOYEE ID</th><th>DEPARTMENT</th><th>EMPLOYMENT</th><th>STATUS</th>{token&&<th>ACTIONS</th>}</tr></thead><tbody>{filtered.map(e=><tr key={e.id}><td><b>{e.name}</b><small>{e.role}</small></td><td>{e.id}</td><td>{e.team}</td><td>{e.type}</td><td><span className={'employee-status '+(e.status==='Active'?'green':e.status==='On leave'?'amber':'blue')}>{e.status}</span></td>{token&&<td><div className="row-actions"><button className="tool-button" disabled={e.status==='Inactive'} onClick={()=>startEditEmployee(e)}>Edit</button>{e.status!=='Inactive'&&e.raw?.id&&<button className="tool-button" onClick={()=>{setExitEmployee(e);setShowEditForm(false);setShowForm(false);}}>Record exit</button>}{e.status==='Inactive'&&e.raw?.exitDate&&<small>Exit: {String(e.raw.exitDate).slice(0,10)}</small>}</div></td>}</tr>)}{filtered.length===0&&<tr><td colSpan={token?6:5} className="empty-row">No matching employee records.</td></tr>}</tbody></table></div><div className="panel-foot">Showing {filtered.length} of {records.length} records <span>{token?'Live workspace data':'Sample preview data'}</span></div></section>:!token?<section className="coming-panel"><div className="coming-icon"><ClipboardList size={22}/></div><h3>Connect your workspace</h3><p>Sign in to view attendance, leave, payroll preparation and recruitment records.</p><span>AUTHENTICATION REQUIRED</span></section>:<section className="data-panel"><div className="panel-heading"><div><h3>{tab} records</h3><p>Workspace data loaded from the AKSYORA People Operations API.</p></div><div className="table-tools">{tab==='Attendance'&&<label className="date-filter">Attendance date<input type="date" value={attendanceDate} onChange={e=>setAttendanceDate(e.target.value)}/></label>}{tab==='Payroll'&&<button className="tool-button" onClick={()=>setPayrollDetail(null)}>Close details</button>}<button className="primary-action" onClick={()=>setShowOperationForm(v=>!v)}><Plus size={15}/> Add record</button></div></div>{tab==='Leave'&&<div className="table-tools"><button className="tool-button" onClick={()=>setShowLeavePolicyForm(v=>!v)}>Configure leave policy</button></div>}{showLeavePolicyForm&&tab==='Leave'&&<form className="employee-form" onSubmit={saveLeavePolicy}><div className="form-title"><b>Leave policy settings</b><button type="button" className="plain-icon" onClick={()=>setShowLeavePolicyForm(false)}><X size={17}/></button></div><div className="form-grid"><label>Leave type<select value={leavePolicyForm.leaveType} onChange={e=>{const p=leavePolicies.find(x=>x.leaveType===e.target.value);setLeavePolicyForm({leaveType:e.target.value,annualEntitlement:String(p?.annualEntitlement??0),carryForwardLimit:String(p?.carryForwardLimit??0),isActive:p?.isActive??true});}}>{['annual','sick','casual','unpaid','other'].map(x=><option key={x}>{x}</option>)}</select></label><label>Annual entitlement (days)<input required type="number" min="0" max="366" step="0.5" value={leavePolicyForm.annualEntitlement} onChange={e=>setLeavePolicyForm({...leavePolicyForm,annualEntitlement:e.target.value})}/></label><label>Carry-forward limit (days)<input required type="number" min="0" max="366" step="0.5" value={leavePolicyForm.carryForwardLimit} onChange={e=>setLeavePolicyForm({...leavePolicyForm,carryForwardLimit:e.target.value})}/></label><label>Policy active<select value={String(leavePolicyForm.isActive)} onChange={e=>setLeavePolicyForm({...leavePolicyForm,isActive:e.target.value==='true'})}><option value="true">Active</option><option value="false">Inactive</option></select></label></div><div className="form-actions"><span>Approved calendar days are deducted from entitlement.</span><button className="primary-action" type="submit">Save policy</button></div></form>}{tab==='Recruitment'&&<button className="tool-button" onClick={()=>setShowCandidateForm(v=>!v)}><Plus size={15}/> Add candidate</button>}{showCandidateForm&&<form className="employee-form" onSubmit={addCandidate}><div className="form-title"><b>Add candidate</b><button type="button" className="plain-icon" onClick={()=>setShowCandidateForm(false)}><X size={17}/></button></div><div className="form-grid"><label>Requisition<select required value={candidateForm.requisitionId} onChange={e=>setCandidateForm({...candidateForm,requisitionId:e.target.value})}><option value="">Choose role</option>{tabRows.map(r=><option key={r.id} value={r.id}>{r.requisitionCode} · {r.jobTitle}</option>)}</select></label><label>Candidate name<input required maxLength="150" value={candidateForm.fullName} onChange={e=>setCandidateForm({...candidateForm,fullName:e.target.value})}/></label><label>Email<input type="email" value={candidateForm.email} onChange={e=>setCandidateForm({...candidateForm,email:e.target.value})}/></label><label>Phone<input maxLength="30" value={candidateForm.phone} onChange={e=>setCandidateForm({...candidateForm,phone:e.target.value})}/></label><label>Source<input maxLength="100" value={candidateForm.source} onChange={e=>setCandidateForm({...candidateForm,source:e.target.value})}/></label></div><div className="form-actions"><span>Workspace-scoped candidate record.</span><button className="primary-action" type="submit">Save candidate</button></div></form>}{tab==='Payroll'&&<button className="tool-button" onClick={()=>setShowPayrollEntry(v=>!v)}><Plus size={15}/> Add payroll entry</button>}{showPayrollEntry&&tab==='Payroll'&&<form className="employee-form" onSubmit={addPayrollEntry}><div className="form-title"><b>Add payroll entry</b><button type="button" className="plain-icon" onClick={()=>setShowPayrollEntry(false)}><X size={17}/></button></div><div className="form-grid"><label>Period<select required value={payrollForm.periodId} onChange={e=>setPayrollForm({...payrollForm,periodId:e.target.value})}><option value="">Choose period</option>{tabRows.filter(p=>['draft','review'].includes(p.status)).map(p=><option key={p.id} value={p.id}>{p.periodStart} to {p.periodEnd}</option>)}</select></label><label>Employee<select required value={payrollForm.employeeId} onChange={e=>setPayrollForm({...payrollForm,employeeId:e.target.value})}><option value="">Choose employee</option>{records.filter(r=>r.raw?.id).map(r=><option key={r.raw.id} value={r.raw.id}>{r.name}</option>)}</select></label><label>Gross amount<input required type="number" min="0" step="0.01" value={payrollForm.grossAmount} onChange={e=>setPayrollForm({...payrollForm,grossAmount:e.target.value})}/></label><label>Deductions<input required type="number" min="0" step="0.01" value={payrollForm.deductionsAmount} onChange={e=>setPayrollForm({...payrollForm,deductionsAmount:e.target.value})}/></label><label>Notes<input maxLength="1000" value={payrollForm.notes} onChange={e=>setPayrollForm({...payrollForm,notes:e.target.value})}/></label></div><div className="form-actions"><span>Preparation only. No statutory calculations or payment.</span><button className="primary-action" type="submit">Save entry</button></div></form>}{showOperationForm&&<form className="employee-form" onSubmit={submitOperation}><div className="form-title"><b>{attendanceEditing&&tab==='Attendance'?'Edit attendance record':'New '+tab.toLowerCase()+' record'}</b><button type="button" className="plain-icon" onClick={()=>{setShowOperationForm(false);setAttendanceEditing(false);}}><X size={17}/></button></div><div className="form-grid">{(tab==='Attendance'||tab==='Leave')&&<label>Employee<select required value={operationForm.employeeId} onChange={e=>setOperationForm({...operationForm,employeeId:e.target.value})}><option value="">Choose employee</option>{records.filter(r=>r.raw?.id).map(r=><option key={r.raw.id} value={r.raw.id}>{r.name} ({r.id})</option>)}</select></label>}{tab==='Attendance'&&<><label>Date<input required type="date" value={operationForm.attendanceDate} onChange={e=>setOperationForm({...operationForm,attendanceDate:e.target.value})}/></label><label>Status<select value={operationForm.status} onChange={e=>setOperationForm({...operationForm,status:e.target.value})}>{['present','absent','half_day','holiday','weekly_off','on_leave'].map(x=><option key={x} value={x}>{x.replace('_',' ')}</option>)}</select></label><label>Check-in<input type="datetime-local" value={operationForm.checkInAt} onChange={e=>setOperationForm({...operationForm,checkInAt:e.target.value})}/></label><label>Check-out<input type="datetime-local" value={operationForm.checkOutAt} onChange={e=>setOperationForm({...operationForm,checkOutAt:e.target.value})}/></label></>}{tab==='Leave'&&<><label>Leave type<select value={operationForm.leaveType} onChange={e=>setOperationForm({...operationForm,leaveType:e.target.value})}>{['annual','sick','casual','unpaid','other'].map(x=><option key={x}>{x}</option>)}</select></label><label>From<input required type="date" value={operationForm.startDate} onChange={e=>setOperationForm({...operationForm,startDate:e.target.value})}/></label><label>To<input required type="date" value={operationForm.endDate} onChange={e=>setOperationForm({...operationForm,endDate:e.target.value})}/></label><label>Reason<input value={operationForm.reason} onChange={e=>setOperationForm({...operationForm,reason:e.target.value})}/></label></>}{tab==='Payroll'&&<><label>Period start<input required type="date" value={operationForm.periodStart} onChange={e=>setOperationForm({...operationForm,periodStart:e.target.value})}/></label><label>Period end<input required type="date" value={operationForm.periodEnd} onChange={e=>setOperationForm({...operationForm,periodEnd:e.target.value})}/></label><label>Currency<select value={operationForm.currency} onChange={e=>setOperationForm({...operationForm,currency:e.target.value})}><option>INR</option><option>USD</option><option>GBP</option><option>EUR</option></select></label></>}{tab==='Recruitment'&&<><label>Requisition code<input required maxLength="50" value={operationForm.requisitionCode} onChange={e=>setOperationForm({...operationForm,requisitionCode:e.target.value})} placeholder="REQ-001"/></label><label>Job title<input required maxLength="150" value={operationForm.jobTitle} onChange={e=>setOperationForm({...operationForm,jobTitle:e.target.value})}/></label><label>Openings<input required type="number" min="1" max="500" value={operationForm.openings} onChange={e=>setOperationForm({...operationForm,openings:e.target.value})}/></label><label>Employment type<select value={operationForm.employmentType} onChange={e=>setOperationForm({...operationForm,employmentType:e.target.value})}>{['full_time','part_time','contract','intern','temporary'].map(x=><option key={x}>{x}</option>)}</select></label><label>Location<input value={operationForm.location} onChange={e=>setOperationForm({...operationForm,location:e.target.value})}/></label></>}</div><div className="form-actions"><span>Changes are recorded in the workspace audit trail.</span><button className="primary-action" type="submit">Save record</button></div></form>}{tabLoading&&<div className="loading-line">Loading {tab.toLowerCase()} records...</div>}<div className="table-wrap"><table className="employee-table"><thead><tr>{(tabColumns[tab]||[]).map(([name])=><th key={name}>{name.toUpperCase()}</th>)}{tab==='Leave'&&<th>ACTIONS</th>}{tab==='Attendance'&&<th>ACTIONS</th>}{tab==='Payroll'&&<th>REVIEW</th>}{tab==='Payroll'&&<th>DETAILS</th>}</tr></thead><tbody>{tabRows.map((row,index)=><tr key={row.id||index}>{(tabColumns[tab]||[]).map(([name,value])=><td key={name}>{String(value(row)??'')}</td>)}{tab==='Attendance'&&<td><button className="tool-button" onClick={()=>editAttendanceRecord(row)}>Edit</button></td>}{tab==='Leave'&&<td>{row.status==='pending'?<div className="table-tools"><button className="tool-button" onClick={()=>reviewLeave(row.id,'approved')}>Approve</button><button className="tool-button" onClick={()=>reviewLeave(row.id,'rejected')}>Reject</button></div>:<span className="employee-status blue">{row.status}</span>}</td>}{tab==='Payroll'&&<td>{row.status==='draft'?<button className="tool-button" onClick={()=>changePayrollReviewStatus(row.id,'review')}>Submit for review</button>:row.status==='review'?<button className="tool-button" onClick={()=>changePayrollReviewStatus(row.id,'draft')}>Return to draft</button>:<span className="employee-status blue">Locked</span>}</td>}{tab==='Payroll'&&<td><button className="tool-button" onClick={()=>viewPayrollEntries(row.id)}>View entries</button></td>}</tr>)}{!tabLoading&&tabRows.length===0&&<tr><td colSpan={(tabColumns[tab]||[]).length+(tab==='Payroll'?2:tab==='Leave'?1:0)||1} className="empty-row">No {tab.toLowerCase()} records yet. The API is ready for records once database migrations are applied.</td></tr>}</tbody></table></div>{tab==='Leave'&&<><div className="panel-heading"><div><h3>Leave balances</h3><p>Calendar-year entitlement less approved leave days. Unconfigured policies show zero entitlement.</p></div><span>{leavePolicies.length} policies configured</span></div><div className="table-wrap"><table className="employee-table"><thead><tr><th>EMPLOYEE</th><th>LEAVE TYPE</th><th>ENTITLEMENT</th><th>USED</th><th>REMAINING</th><th>POLICY</th></tr></thead><tbody>{leaveBalances.map(b=><tr key={b.employeeId+'-'+b.leaveType}><td>{b.firstName} {b.lastName}<small>{b.employeeNumber}</small></td><td>{b.leaveType}</td><td>{b.annualEntitlement}</td><td>{b.used}</td><td>{b.remaining}</td><td>{b.policyActive?'Active':'Not configured'}</td></tr>)}{leaveBalances.length===0&&<tr><td colSpan="6" className="empty-row">No active employees or leave balances.</td></tr>}</tbody></table></div></>}{tab==='Payroll'&&(payrollDetailLoading?<div className="loading-line">Loading payroll entries...</div>:payrollDetail&&<section className="employee-form"><div className="form-title"><b>Payroll details · {payrollDetail.period.periodStart} to {payrollDetail.period.periodEnd}</b><span>{payrollDetail.period.status}</span></div><div className="table-wrap"><table className="employee-table"><thead><tr><th>EMPLOYEE</th><th>EMPLOYEE ID</th><th>GROSS</th><th>DEDUCTIONS</th><th>NET</th></tr></thead><tbody>{payrollDetail.entries.map(entry=><tr key={entry.id}><td><b>{entry.firstName} {entry.lastName}</b><small>{entry.jobTitle}</small></td><td>{entry.employeeNumber}</td><td>{entry.currency} {entry.grossAmount}</td><td>{entry.currency} {entry.deductionsAmount}</td><td>{entry.currency} {entry.netAmount}</td></tr>)}{payrollDetail.entries.length===0&&<tr><td colSpan="5" className="empty-row">No entries in this payroll period.</td></tr>}</tbody></table></div><div className="panel-foot">{payrollDetail.entries.length} employee entries <span>Preparation details only</span></div></section>)}{tab==='Recruitment'&&<><div className="panel-heading"><div><h3>Candidate pipeline</h3><p>Applicants across your open roles.</p></div><span>{candidateRows.length} candidates</span></div><div className="table-wrap"><table className="employee-table"><thead><tr><th>CANDIDATE</th><th>ROLE</th><th>CONTACT</th><th>STAGE</th><th>UPDATE</th></tr></thead><tbody>{candidateRows.map(r=><tr key={r.id}><td><b>{r.fullName}</b><small>{r.source||'Not specified'}</small></td><td>{r.requisitionCode} · {r.jobTitle}</td><td>{r.email||r.phone||'Not provided'}</td><td>{r.stage}</td><td><select value={r.stage} onChange={e=>changeCandidateStage(r.id,e.target.value)}>{['applied','screening','interview','offer','hired','rejected','withdrawn'].map(s=><option key={s}>{s}</option>)}</select></td></tr>)}{candidateRows.length===0&&<tr><td colSpan="5" className="empty-row">No candidates added yet.</td></tr>}</tbody></table></div></>}<div className="panel-foot">Showing {tabRows.length} records <span>Workspace-scoped API</span></div></section>}
 </div>;
}

export default function App(){
 const [active,setActive]=useState('Overview'),[query,setQuery]=useState(''),[mobile,setMobile]=useState(false);
 const [token,setToken]=useState(()=>sessionStorage.getItem('aksyora_token')||'');
 const [authUser,setAuthUser]=useState(null);
 function handleTokenChange(nextToken,user){if(nextToken){sessionStorage.setItem('aksyora_token',nextToken);setToken(nextToken);setAuthUser(user||null);}else{sessionStorage.removeItem('aksyora_token');setToken('');setAuthUser(null);}}
 const nav=[['Overview',LayoutGrid],['People',Users],['Workflows',Workflow],['Insights',ChartNoAxesCombined],['Compliance',FileCheck2]];
 const select=(name)=>{setActive(name);setMobile(false);};
 return <main className="shell">
  <aside className={`sidebar ${mobile?'show':''}`}>
   <div className="brand"><div className="mark">A<span>.</span></div><div><b>AKSYORA</b><small>BUSINESS OPERATING SYSTEM</small></div><button className="close mobile" onClick={()=>setMobile(false)}><X size={18}/></button></div>
   <label className="side-label">WORKSPACE</label><button className="workspace"><span className="workspace-icon"><Building2 size={17}/></span><span><b>Your business</b><small>Starter workspace</small></span><ChevronDown size={15}/></button>
   <label className="side-label gap-top">COMMAND</label><nav>{nav.map(([name,Icon])=><button key={name} onClick={()=>select(name)} className={active===name?'selected':''}><Icon size={17}/>{name}{name==='Overview'&&<i/>}</button>)}</nav>
   <label className="side-label gap-top">YOUR ECOSYSTEM</label><button className="nav-extra" onClick={()=>select('All modules')}><BriefcaseBusiness size={17}/>All modules<ArrowUpRight size={14}/></button>
   <div className="side-bottom"><div className="security"><ShieldCheck size={17}/><span>Workspace protected<small>Security-first by design</small></span></div><button className="nav-extra" onClick={()=>select('Settings')}><Settings2 size={17}/>Settings</button><div className="profile"><div className="avatar">S</div><span><b>Workspace owner</b><small>Administrator</small></span><ChevronDown size={15}/></div></div>
  </aside>
  <section className="main"><header className="topbar"><button className="mobile menu" onClick={()=>setMobile(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-right"><span className="status"><i/>All systems normal</span><button className="plain-icon" aria-label="Help"><CircleHelp size={18}/></button><button className="plain-icon bell" aria-label="Notifications"><Bell size={18}/></button><div className="avatar">S</div></div></header>
   {active==='People'||active==='People & HR'?<PeopleWorkspace token={token} user={authUser} onTokenChange={handleTokenChange}/>:active==='Overview'?<div className="content"><div className="eyebrow"><i/> YOUR BUSINESS, IN ONE VIEW</div><div className="welcome"><div><h1>Clarity starts <em>here.</em></h1><p>Your business has a thousand moving parts. This is where they come together.</p></div><button className="date"><CalendarDays size={15}/>Today<ChevronDown size={14}/></button></div>
    <section className="hero"><div className="orbit"><div/><div/><span><Sparkles size={22}/></span></div><div className="hero-kicker"><Bot size={15}/> THE AKSYORA INTELLIGENCE</div><h2>Ask your business<br/>a better question.</h2><p>Bring your people, operations and numbers into one conversation.</p><div className="ask"><Command size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==='Enter'&&setQuery('')} placeholder="Ask anything about your business..."/><kbd>↵</kbd><button onClick={()=>setQuery('')} aria-label="Clear question"><ArrowUpRight size={17}/></button></div><div className="prompts"><span>TRY</span><button onClick={()=>setQuery('What needs my attention today?')}>What needs my attention today?</button><button onClick={()=>setQuery('Give me a business health check')}>Business health check</button></div></section>
    <div className="section-head"><div><label>CONNECTED BY DESIGN</label><h3>Your business ecosystem</h3></div><button onClick={()=>select('All modules')}>Explore all modules <ArrowUpRight size={15}/></button></div>
    <div className="modules">{modules.map(({name,desc,icon:Icon,tag},i)=><button className="module" key={name} onClick={()=>select(name)}><div className="module-head"><span className={`module-icon tone-${i}`}><Icon size={19}/></span><small>{tag}</small></div><h4>{name}</h4><p>{desc}</p><div className="module-foot">Explore workspace <ArrowUpRight size={15}/></div></button>)}</div>
    <div className="notice"><span className="notice-icon"><Activity size={18}/></span><div><b>A smarter way to run work is taking shape.</b><p>Your connected workspace will surface priorities, patterns and next steps as modules come online.</p></div><small>FOUNDATION PHASE</small></div>
    <footer><span>AKSYORA <i>•</i> ONE PLATFORM. EVERY BUSINESS. EVERYTHING CONNECTED.</span><span>BUILT FOR WHAT'S NEXT <Sparkles size={12}/></span></footer>
   </div>:<div className="content"><div className="eyebrow"><i/> AKSYORA WORKSPACE</div><div className="workspace-heading"><div><h1>{active}</h1><p>Explore the connected {active.toLowerCase()} workspace.</p></div></div><div className="module-list">{modules.map(({name,desc,icon:Icon})=><button className="module" key={name} onClick={()=>select(name==='People & HR'?'People':name)}><span className="module-icon"><Icon size={19}/></span><h4>{name}</h4><p>{desc}</p><div className="module-foot">Open workspace <ArrowUpRight size={15}/></div></button>)}</div></div>}
  </section>
 </main>;
}
