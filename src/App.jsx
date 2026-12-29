import React, { useMemo, useState } from "react";

const modules = [
  { name: "People & HR", tag: "PEOPLE", desc: "Employee lifecycle, attendance, leave and payroll workflows.", icon: "✳", status: "Foundation" },
  { name: "Business Analytics", tag: "INSIGHTS", desc: "Turn operational data into clear, decision-ready insight.", icon: "◫", status: "Planned" },
  { name: "Work Management", tag: "DELIVERY", desc: "Projects, tasks, approvals and team execution in one place.", icon: "▦", status: "Planned" },
  { name: "Operations", tag: "OPERATIONS", desc: "Standardise recurring work, requests and service processes.", icon: "⌘", status: "Planned" },
  { name: "AI Command Centre", tag: "INTELLIGENCE", desc: "A governed assistant layer for questions and business actions.", icon: "✧", status: "Planned" },
  { name: "Administration", tag: "CONTROL", desc: "Workspace settings, roles and access controls.", icon: "⚙", status: "Planned" }
];

export default function App() {
  const [active, setActive] = useState("Overview");
  const [query, setQuery] = useState("");
  const visible = useMemo(() => modules.filter(m => (m.name + m.desc).toLowerCase().includes(query.toLowerCase())), [query]);
  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">A</div><div><strong>AKSYORA</strong><small>BUSINESS OS</small></div></div>
      <div className="workspace-label">WORKSPACE</div>
      {["Overview", "Modules", "Workflows", "Insights", "Settings"].map(item =>
        <button key={item} className={active === item ? "nav active" : "nav"} onClick={() => setActive(item)}><span>{({Overview:"◈",Modules:"▦",Workflows:"⇄",Insights:"⌁",Settings:"⚙"})[item]}</span>{item}</button>
      )}
      <div className="sidebar-bottom"><div className="avatar">S</div><div><b>Workspace owner</b><small>Starter workspace</small></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><span>Workspace / {active}</span><div className="top-right"><span className="status-dot"></span> Preview environment <div className="avatar small">S</div></div></header>
      <section className="hero">
        <div className="eyebrow">ONE PLATFORM. EVERY BUSINESS.</div>
        <h1>Good work starts<br/><em>with clarity.</em></h1>
        <p>Your connected workspace for people, processes and better business decisions.</p>
        <div className="hero-actions"><button className="primary" onClick={() => setActive("Modules")}>Explore modules <span>↗</span></button><button className="quiet" onClick={() => setActive("Workflows")}>View workflows</button></div>
        <div className="hero-orbit orbit-one"></div><div className="hero-orbit orbit-two"></div><div className="hero-glyph">A</div>
      </section>
      <section className="section-head"><div><div className="eyebrow">YOUR COMMAND CANVAS</div><h2>{active === "Overview" ? "A clearer view of work." : active}</h2><p>Start with the essentials. Expand as your business grows.</p></div><div className="search"><span>⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a module..." /></div></section>
      <section className="module-grid">{visible.map((m,i)=><article className="module-card" key={m.name}><div className="card-top"><div className="module-icon">{m.icon}</div><span className={m.status === "Foundation" ? "pill foundation" : "pill"}>{m.status}</span></div><div className="eyebrow">{m.tag}</div><h3>{m.name}</h3><p>{m.desc}</p><button className="card-link" onClick={() => setActive(m.name)}>Open workspace <span>↗</span></button></article>)}</section>
      <footer><span>AKSYORA <b>·</b> BUILDING A BETTER WAY TO WORK</span><span>V0.1 FOUNDATION PREVIEW</span></footer>
    </main>
  </div>;
}
