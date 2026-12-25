import React, { useState } from 'react';
import { Activity, ArrowUpRight, Bell, Bot, BriefcaseBusiness, Building2, CalendarDays, ChartNoAxesCombined, ChevronDown, CircleHelp, Command, CreditCard, FileCheck2, LayoutGrid, Menu, Search, Settings2, ShieldCheck, Sparkles, Users, Workflow, X } from 'lucide-react';

const modules = [
  {name:'People & HR',desc:'People, payroll and culture',icon:Users,tag:'PEOPLE'},
  {name:'Finance',desc:'Money in motion, clearly seen',icon:CreditCard,tag:'FINANCE'},
  {name:'Operations',desc:'Keep every process moving',icon:Workflow,tag:'OPERATIONS'},
  {name:'Business intelligence',desc:'Turn signals into decisions',icon:ChartNoAxesCombined,tag:'INTELLIGENCE'},
  {name:'Projects',desc:'Plans, owners and delivery',icon:BriefcaseBusiness,tag:'DELIVERY'},
  {name:'Governance & risk',desc:'Controls, compliance and trust',icon:ShieldCheck,tag:'GOVERNANCE'}
];

export default function App(){
 const [active,setActive]=useState('Overview'),[query,setQuery]=useState(''),[mobile,setMobile]=useState(false);
 const nav=[['Overview',LayoutGrid],['People',Users],['Workflows',Workflow],['Insights',ChartNoAxesCombined],['Compliance',FileCheck2]];
 return <main className="shell">
  <aside className={`sidebar ${mobile?'show':''}`}>
   <div className="brand"><div className="mark">A<span>.</span></div><div><b>AKSYORA</b><small>BUSINESS OPERATING SYSTEM</small></div><button className="close mobile" onClick={()=>setMobile(false)}><X size={18}/></button></div>
   <label className="side-label">WORKSPACE</label><button className="workspace"><span className="workspace-icon"><Building2 size={17}/></span><span><b>Your business</b><small>Starter workspace</small></span><ChevronDown size={15}/></button>
   <label className="side-label gap-top">COMMAND</label><nav>{nav.map(([name,Icon])=><button key={name} onClick={()=>{setActive(name);setMobile(false)}} className={active===name?'selected':''}><Icon size={17}/>{name}{name==='Overview'&&<i/>}</button>)}</nav>
   <label className="side-label gap-top">YOUR ECOSYSTEM</label><button className="nav-extra" onClick={()=>setActive('All modules')}><BriefcaseBusiness size={17}/>All modules<ArrowUpRight size={14}/></button>
   <div className="side-bottom"><div className="security"><ShieldCheck size={17}/><span>Workspace protected<small>Security-first by design</small></span></div><button className="nav-extra"><Settings2 size={17}/>Settings</button><div className="profile"><div className="avatar">S</div><span><b>Workspace owner</b><small>Administrator</small></span><ChevronDown size={15}/></div></div>
  </aside>
  <section className="main"><header className="topbar"><button className="mobile menu" onClick={()=>setMobile(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-right"><span className="status"><i/>All systems normal</span><button className="plain-icon"><CircleHelp size={18}/></button><button className="plain-icon bell"><Bell size={18}/></button><div className="avatar">S</div></div></header>
  <div className="content"><div className="eyebrow"><i/> YOUR BUSINESS, IN ONE VIEW</div><div className="welcome"><div><h1>Clarity starts <em>here.</em></h1><p>Your business has a thousand moving parts. This is where they come together.</p></div><button className="date"><CalendarDays size={15}/>Today<ChevronDown size={14}/></button></div>
   <section className="hero"><div className="orbit"><div/><div/><span><Sparkles size={22}/></span></div><div className="hero-kicker"><Bot size={15}/> THE AKSYORA INTELLIGENCE</div><h2>Ask your business<br/>a better question.</h2><p>Bring your people, operations and numbers into one conversation.</p><div className="ask"><Command size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==='Enter'&&setQuery('')} placeholder="Ask anything about your business..."/><kbd>↵</kbd><button onClick={()=>setQuery('')} aria-label="Clear question"><ArrowUpRight size={17}/></button></div><div className="prompts"><span>TRY</span><button onClick={()=>setQuery('What needs my attention today?')}>What needs my attention today?</button><button onClick={()=>setQuery('Give me a business health check')}>Business health check</button></div></section>
   <div className="section-head"><div><label>CONNECTED BY DESIGN</label><h3>Your business ecosystem</h3></div><button onClick={()=>setActive('All modules')}>Explore all modules <ArrowUpRight size={15}/></button></div>
   <div className="modules">{modules.map(({name,desc,icon:Icon,tag},i)=><button className="module" key={name} onClick={()=>setActive(name)}><div className="module-head"><span className={`module-icon tone-${i}`}><Icon size={19}/></span><small>{tag}</small></div><h4>{name}</h4><p>{desc}</p><div className="module-foot">Explore workspace <ArrowUpRight size={15}/></div></button>)}</div>
   <div className="notice"><span className="notice-icon"><Activity size={18}/></span><div><b>A smarter way to run work is taking shape.</b><p>Your connected workspace will surface priorities, patterns and next steps as modules come online.</p></div><small>FOUNDATION PHASE</small></div>
   <footer><span>AKSYORA <i>•</i> ONE PLATFORM. EVERY BUSINESS. EVERYTHING CONNECTED.</span><span>BUILT FOR WHAT'S NEXT <Sparkles size={12}/></span></footer>
  </div></section>
 </main>;
}