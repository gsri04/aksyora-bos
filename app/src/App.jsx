import React, { useMemo, useState } from 'react';
import { Activity, ArrowUpRight, Bell, Bot, BriefcaseBusiness, Building2, CalendarDays, ChartNoAxesCombined, ChevronDown, CircleHelp, Command, CreditCard, FileCheck2, LayoutGrid, Menu, Search, Settings2, ShieldCheck, Sparkles, Users, Workflow, X, Plus, Filter, Download, Clock3, UserCheck, Wallet, ClipboardList } from 'lucide-react';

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

function PeopleWorkspace(){
 const [term,setTerm]=useState('');
 const [tab,setTab]=useState('Employees');
 const [showForm,setShowForm]=useState(false);
 const [records,setRecords]=useState(employees);
 const [form,setForm]=useState({name:'',role:'',team:'Human Resources',type:'Full-time'});
 const filtered=useMemo(()=>records.filter(e=>[e.name,e.id,e.role,e.team].join(' ').toLowerCase().includes(term.toLowerCase())),[records,term]);
 const active=records.filter(e=>e.status==='Active').length;
 function addEmployee(e){e.preventDefault();if(!form.name.trim()||!form.role.trim())return;setRecords(prev=>[{...form,id:'AK-'+String(prev.length+1).padStart(3,'0'),status:'Probation'},...prev]);setForm({name:'',role:'',team:'Human Resources',type:'Full-time'});setShowForm(false);}
 return <div className="content">
  <div className="eyebrow"><i/> PEOPLE, ORGANISATION & CULTURE</div>
  <div className="workspace-heading"><div><h1>People <em>& HR</em></h1><p>Your employee operations, organised in one workspace.</p></div><button className="primary-action" onClick={()=>setShowForm(v=>!v)}><Plus size={16}/> Add employee</button></div>
  <div className="stat-grid">
   <div className="stat-card"><span><Users size={17}/></span><small>TOTAL EMPLOYEES</small><strong>{records.length}</strong><em>Across all teams</em></div>
   <div className="stat-card"><span><UserCheck size={17}/></span><small>ACTIVE EMPLOYEES</small><strong>{active}</strong><em>Currently active</em></div>
   <div className="stat-card"><span><Clock3 size={17}/></span><small>ON LEAVE</small><strong>{records.filter(e=>e.status==='On leave').length}</strong><em>Current leave records</em></div>
   <div className="stat-card"><span><Wallet size={17}/></span><small>PAYROLL</small><strong>Setup</strong><em>Configuration required</em></div>
  </div>
  {showForm&&<form className="employee-form" onSubmit={addEmployee}><div className="form-title"><b>Add employee record</b><button type="button" className="plain-icon" onClick={()=>setShowForm(false)}><X size={17}/></button></div><div className="form-grid"><label>Full name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Employee name"/></label><label>Job title<input required value={form.role} onChange={e=>setForm({...form,role:e.target.value})} placeholder="Job title"/></label><label>Department<select value={form.team} onChange={e=>setForm({...form,team:e.target.value})}><option>Human Resources</option><option>Finance</option><option>Operations</option><option>Intelligence</option><option>Technology</option></select></label><label>Employment type<select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option>Full-time</option><option>Part-time</option><option>Contract</option><option>Intern</option></select></label></div><div className="form-actions"><span>Demo workspace record. No employee data is sent to a server.</span><button className="primary-action" type="submit">Save record</button></div></form>}
  <div className="people-tabs">{['Employees','Attendance','Leave','Payroll','Recruitment'].map(t=><button key={t} className={tab===t?'active':''} onClick={()=>setTab(t)}>{t}</button>)}</div>
  {tab==='Employees'?<section className="data-panel"><div className="panel-heading"><div><h3>Employee directory</h3><p>Manage your people records and team details.</p></div><div className="table-tools"><div className="search-box"><Search size={15}/><input value={term} onChange={e=>setTerm(e.target.value)} placeholder="Search employees"/></div><button className="tool-button" onClick={()=>setTerm('')}><Filter size={15}/> Clear</button></div></div><div className="table-wrap"><table className="employee-table"><thead><tr><th>EMPLOYEE</th><th>EMPLOYEE ID</th><th>DEPARTMENT</th><th>EMPLOYMENT</th><th>STATUS</th></tr></thead><tbody>{filtered.map(e=><tr key={e.id}><td><b>{e.name}</b><small>{e.role}</small></td><td>{e.id}</td><td>{e.team}</td><td>{e.type}</td><td><span className={'employee-status '+(e.status==='Active'?'green':e.status==='On leave'?'amber':'blue')}>{e.status}</span></td></tr>)}{filtered.length===0&&<tr><td colSpan="5" className="empty-row">No matching employee records.</td></tr>}</tbody></table></div><div className="panel-foot">Showing {filtered.length} of {records.length} sample records <span>Sample data for product preview</span></div></section>:<section className="coming-panel"><div className="coming-icon"><ClipboardList size={22}/></div><h3>{tab} workspace</h3><p>This area is part of the People & HR roadmap. Its workflows will be connected after secure employee records and permissions are implemented.</p><span>FOUNDATION IN PROGRESS</span></section>}
 </div>;
}

export default function App(){
 const [active,setActive]=useState('Overview'),[query,setQuery]=useState(''),[mobile,setMobile]=useState(false);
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
   {active==='People'||active==='People & HR'?<PeopleWorkspace/>:active==='Overview'?<div className="content"><div className="eyebrow"><i/> YOUR BUSINESS, IN ONE VIEW</div><div className="welcome"><div><h1>Clarity starts <em>here.</em></h1><p>Your business has a thousand moving parts. This is where they come together.</p></div><button className="date"><CalendarDays size={15}/>Today<ChevronDown size={14}/></button></div>
    <section className="hero"><div className="orbit"><div/><div/><span><Sparkles size={22}/></span></div><div className="hero-kicker"><Bot size={15}/> THE AKSYORA INTELLIGENCE</div><h2>Ask your business<br/>a better question.</h2><p>Bring your people, operations and numbers into one conversation.</p><div className="ask"><Command size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==='Enter'&&setQuery('')} placeholder="Ask anything about your business..."/><kbd>↵</kbd><button onClick={()=>setQuery('')} aria-label="Clear question"><ArrowUpRight size={17}/></button></div><div className="prompts"><span>TRY</span><button onClick={()=>setQuery('What needs my attention today?')}>What needs my attention today?</button><button onClick={()=>setQuery('Give me a business health check')}>Business health check</button></div></section>
    <div className="section-head"><div><label>CONNECTED BY DESIGN</label><h3>Your business ecosystem</h3></div><button onClick={()=>select('All modules')}>Explore all modules <ArrowUpRight size={15}/></button></div>
    <div className="modules">{modules.map(({name,desc,icon:Icon,tag},i)=><button className="module" key={name} onClick={()=>select(name)}><div className="module-head"><span className={`module-icon tone-${i}`}><Icon size={19}/></span><small>{tag}</small></div><h4>{name}</h4><p>{desc}</p><div className="module-foot">Explore workspace <ArrowUpRight size={15}/></div></button>)}</div>
    <div className="notice"><span className="notice-icon"><Activity size={18}/></span><div><b>A smarter way to run work is taking shape.</b><p>Your connected workspace will surface priorities, patterns and next steps as modules come online.</p></div><small>FOUNDATION PHASE</small></div>
    <footer><span>AKSYORA <i>•</i> ONE PLATFORM. EVERY BUSINESS. EVERYTHING CONNECTED.</span><span>BUILT FOR WHAT'S NEXT <Sparkles size={12}/></span></footer>
   </div>:<div className="content"><div className="eyebrow"><i/> AKSYORA WORKSPACE</div><div className="workspace-heading"><div><h1>{active}</h1><p>Explore the connected {active.toLowerCase()} workspace.</p></div></div><div className="module-list">{modules.map(({name,desc,icon:Icon})=><button className="module" key={name} onClick={()=>select(name==='People & HR'?'People':name)}><span className="module-icon"><Icon size={19}/></span><h4>{name}</h4><p>{desc}</p><div className="module-foot">Open workspace <ArrowUpRight size={15}/></div></button>)}</div></div>}
  </section>
 </main>;
}
