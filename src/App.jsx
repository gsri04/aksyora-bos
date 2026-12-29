import React, { useEffect, useMemo, useState } from "react";

const modules = [
  { name: "People & HR", tag: "PEOPLE", desc: "Employee lifecycle, attendance, leave and payroll workflows.", icon: "✳", status: "In progress" },
  { name: "Business Analytics", tag: "INSIGHTS", desc: "Turn operational data into clear, decision-ready insight.", icon: "◫", status: "Planned" },
  { name: "Work Management", tag: "DELIVERY", desc: "Projects, tasks, approvals and team execution in one place.", icon: "▦", status: "Planned" },
  { name: "Operations", tag: "OPERATIONS", desc: "Standardise recurring work, requests and service processes.", icon: "⌘", status: "Planned" },
  { name: "AI Command Centre", tag: "INTELLIGENCE", desc: "A governed assistant layer for questions and business actions.", icon: "✧", status: "Planned" },
  { name: "Administration", tag: "CONTROL", desc: "Workspace settings, roles and access controls.", icon: "⚙", status: "Planned" }
];

const initialEmployees = [
  { id: "AK-001", name: "Aarav Mehta", role: "HR Executive", department: "People", status: "Active" },
  { id: "AK-002", name: "Mira Rao", role: "Business Analyst", department: "Analytics", status: "Active" },
  { id: "AK-003", name: "Kabir Shah", role: "Operations Associate", department: "Operations", status: "Active" }
];
const initialLeaves = [
  { id: 1, name: "Mira Rao", type: "Casual leave", dates: "12–13 Jan", status: "Pending" },
  { id: 2, name: "Kabir Shah", type: "Sick leave", dates: "15 Jan", status: "Pending" }
];

function useDemoStorage(key, fallback) {
  const [value, setValue] = useState(() => {
    try {
      const saved = window.localStorage.getItem(key);
      return saved ? JSON.parse(saved) : fallback;
    } catch {
      return fallback;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // The demo remains usable if browser storage is unavailable.
    }
  }, [key, value]);
  return [value, setValue];
}

function PeopleWorkspace({ onBack }) {
  const [tab, setTab] = useState("Employees");
  const [employees, setEmployees] = useDemoStorage("aksyora-demo-employees-v1", initialEmployees);
  const [leaves, setLeaves] = useDemoStorage("aksyora-demo-leaves-v1", initialLeaves);
  const [attendance, setAttendance] = useDemoStorage("aksyora-demo-attendance-v1", {});
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", role: "", department: "" });
  const [notice, setNotice] = useState("Demo workspace: changes are saved in this browser only. This is not secure production HR storage.");

  const addEmployee = (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.role.trim() || !form.department.trim()) return;
    const id = "AK-" + String(employees.length + 1).padStart(3, "0");
    setEmployees([...employees, { id, ...form, status: "Active" }]);
    setForm({ name: "", role: "", department: "" });
    setShowForm(false);
    setNotice("Employee saved in this browser demo.");
  };
  const markAttendance = (id, value) => {
    setAttendance({ ...attendance, [id]: value });
    setNotice("Attendance saved in this browser demo.");
  };
  const updateLeave = (id, status) => {
    setLeaves(leaves.map(item => item.id === id ? { ...item, status } : item));
    setNotice("Leave request " + status.toLowerCase() + " in this browser demo.");
  };

  return <div className="hr-workspace">
    <div className="hr-heading">
      <div><button className="back-link" onClick={onBack}>← All modules</button><div className="eyebrow">PEOPLE OPERATIONS</div><h2>People & HR</h2><p>Manage the employee experience from one workspace.</p></div>
      <span className="demo-pill">BROWSER DEMO · NOT PRODUCTION STORAGE</span>
    </div>
    <div className="hr-stats">
      <div className="hr-stat"><span>TEAM MEMBERS</span><strong>{employees.length}</strong><small>In this demo workspace</small></div>
      <div className="hr-stat"><span>MARKED PRESENT</span><strong>{Object.values(attendance).filter(v => v === "Present").length}</strong><small>Today's demo attendance</small></div>
      <div className="hr-stat"><span>PENDING LEAVES</span><strong>{leaves.filter(l => l.status === "Pending").length}</strong><small>Awaiting a decision</small></div>
    </div>
    <div className="hr-toolbar">
      <div className="hr-tabs">{["Employees", "Attendance", "Leave requests"].map(item => <button key={item} className={tab === item ? "hr-tab selected" : "hr-tab"} onClick={() => setTab(item)}>{item}</button>)}</div>
      {tab === "Employees" && <button className="primary" onClick={() => setShowForm(!showForm)}>{showForm ? "Close form" : "+ Add employee"}</button>}
    </div>
    {showForm && tab === "Employees" && <form className="employee-form" onSubmit={addEmployee}>
      <label>Full name<input value={form.name} onChange={e => setForm({...form,name:e.target.value})} placeholder="e.g. Ananya Sharma" required /></label>
      <label>Job title<input value={form.role} onChange={e => setForm({...form,role:e.target.value})} placeholder="e.g. HR Associate" required /></label>
      <label>Department<input value={form.department} onChange={e => setForm({...form,department:e.target.value})} placeholder="e.g. Human Resources" required /></label>
      <button className="primary" type="submit">Save employee</button>
    </form>}
    {tab === "Employees" && <div className="table-wrap"><table><thead><tr><th>EMPLOYEE</th><th>EMPLOYEE ID</th><th>ROLE</th><th>DEPARTMENT</th><th>STATUS</th></tr></thead><tbody>{employees.map(person => <tr key={person.id}><td><b>{person.name}</b></td><td>{person.id}</td><td>{person.role}</td><td>{person.department}</td><td><span className="active-status">{person.status}</span></td></tr>)}</tbody></table></div>}
    {tab === "Attendance" && <div className="table-wrap"><table><thead><tr><th>EMPLOYEE</th><th>DEPARTMENT</th><th>ATTENDANCE</th><th>ACTION</th></tr></thead><tbody>{employees.map(person => <tr key={person.id}><td><b>{person.name}</b><small className="cell-sub">{person.id}</small></td><td>{person.department}</td><td><span className={attendance[person.id] ? "active-status" : "pending-status"}>{attendance[person.id] || "Not marked"}</span></td><td><div className="action-group"><button className="mini-action" onClick={() => markAttendance(person.id,"Present")}>Present</button><button className="mini-action muted-action" onClick={() => markAttendance(person.id,"Absent")}>Absent</button></div></td></tr>)}</tbody></table></div>}
    {tab === "Leave requests" && <div className="table-wrap"><table><thead><tr><th>EMPLOYEE</th><th>LEAVE TYPE</th><th>DATES</th><th>STATUS</th><th>DECISION</th></tr></thead><tbody>{leaves.map(item => <tr key={item.id}><td><b>{item.name}</b></td><td>{item.type}</td><td>{item.dates}</td><td><span className={item.status === "Approved" ? "active-status" : item.status === "Rejected" ? "rejected-status" : "pending-status"}>{item.status}</span></td><td>{item.status === "Pending" ? <div className="action-group"><button className="mini-action" onClick={() => updateLeave(item.id,"Approved")}>Approve</button><button className="mini-action muted-action" onClick={() => updateLeave(item.id,"Rejected")}>Decline</button></div> : "Decision recorded"}</td></tr>)}</tbody></table></div>}
    <div className="demo-notice">ⓘ {notice}</div>
  </div>;
}


function PlannedWorkspace({ name, onBack }) {
  const module = modules.find(item => item.name === name);
  return <section className="hr-workspace">
    <div className="hr-heading">
      <div>
        <button className="back-link" onClick={onBack}>← Back to overview</button>
        <div className="eyebrow">{module?.tag || "WORKSPACE"}</div>
        <h2>{name}</h2>
        <p>{module?.desc || "This workspace is part of the AKSYORA product roadmap."}</p>
      </div>
      <span className="demo-pill">ROADMAP PREVIEW</span>
    </div>
    <div className="hr-stat" style={{maxWidth:"560px", marginTop:"28px"}}>
      <span>DEVELOPMENT STATUS</span>
      <strong style={{fontSize:"22px"}}>Planned</strong>
      <small>This area is not active yet. No business data is being processed here.</small>
    </div>
    <div className="demo-notice">AKSYORA is being built in phases. This preview intentionally avoids presenting unfinished features as live functionality.</div>
  </section>;
}



const approvalStages = ["Manager review", "Department head review", "Final review"];
const initialWorkflowItems = [
  { id: "WF-001", title: "New equipment request", category: "Procurement", owner: "Mira Rao", detail: "Request for a replacement work laptop.", status: "Pending", stage: 0, created: "29 Dec 2026", history: [{ action: "Request submitted", actor: "Mira Rao", date: "29 Dec 2026" }] },
  { id: "WF-002", title: "Remote work request", category: "People", owner: "Kabir Shah", detail: "One-day remote work request.", status: "Approved", stage: 3, created: "28 Dec 2026", history: [{ action: "Request submitted", actor: "Kabir Shah", date: "28 Dec 2026" }, { action: "Approved in demo", actor: "Workspace reviewer", date: "28 Dec 2026" }] }
];

function WorkflowsWorkspace() {
  const [items, setItems] = useDemoStorage("aksyora-demo-workflows-v2", initialWorkflowItems);
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [expanded, setExpanded] = useState("");
  const [draft, setDraft] = useState({ title: "", category: "People", owner: "", detail: "" });
  const [notice, setNotice] = useState("Demo only: approval stages and audit entries are simulated in this browser.");
  const today = () => new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const addRequest = (event) => {
    event.preventDefault();
    if (!draft.title.trim() || !draft.owner.trim()) return;
    const id = "WF-" + String(Date.now()).slice(-5);
    const date = today();
    const record = { ...draft, id, title: draft.title.trim(), owner: draft.owner.trim(), detail: draft.detail.trim(), status: "Pending", stage: 0, created: date, history: [{ action: "Request submitted", actor: draft.owner.trim(), date }] };
    setItems([record, ...items]);
    setDraft({ title: "", category: "People", owner: "", detail: "" });
    setShowForm(false);
    setExpanded(id);
    setNotice("Request added to the demo. No real approver was notified.");
  };
  const decide = (id, decision) => {
    setItems(items.map(item => {
      if (item.id !== id || item.status !== "Pending") return item;
      const date = today();
      const actor = "Demo reviewer";
      if (decision === "Declined") return { ...item, status: "Declined", history: [...(item.history || []), { action: "Declined", actor, date }] };
      const nextStage = (item.stage || 0) + 1;
      const final = nextStage >= approvalStages.length;
      return { ...item, stage: nextStage, status: final ? "Approved" : "Pending", history: [...(item.history || []), { action: final ? "Approved" : "Passed " + approvalStages[item.stage || 0], actor, date }] };
    }));
    setNotice(decision === "Declined" ? "Decline recorded in the local demo audit trail." : "Approval stage updated in the local demo audit trail.");
  };
  const shown = filter === "All" ? items : items.filter(item => item.status === filter);
  return <section className="hr-workspace">
    <div className="hr-heading"><div><div className="eyebrow">PROCESS AUTOMATION</div><h2>Workflows</h2><p>Track requests through a staged review and inspect their decision history.</p></div><span className="demo-pill">SIMULATED APPROVALS · LOCAL DATA</span></div>
    <div className="hr-stats">
      <div className="hr-stat"><span>TOTAL REQUESTS</span><strong>{items.length}</strong><small>In this browser demo</small></div>
      <div className="hr-stat"><span>AWAITING REVIEW</span><strong>{items.filter(item => item.status === "Pending").length}</strong><small>Open demo requests</small></div>
      <div className="hr-stat"><span>COMPLETED</span><strong>{items.filter(item => item.status !== "Pending").length}</strong><small>Approved or declined</small></div>
    </div>
    <div className="hr-toolbar"><div className="hr-tabs">{["All", "Pending", "Approved", "Declined"].map(value => <button key={value} className={filter === value ? "hr-tab selected" : "hr-tab"} onClick={() => setFilter(value)}>{value}</button>)}</div><button className="primary" onClick={() => setShowForm(!showForm)}>{showForm ? "Close form" : "+ New request"}</button></div>
    {showForm && <form className="workflow-form" onSubmit={addRequest}>
      <label>Request title<input value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Software access request" maxLength={90} required /></label>
      <label>Request type<select value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value })}><option>People</option><option>Procurement</option><option>Finance</option><option>Operations</option><option>IT support</option></select></label>
      <label>Requested by<input value={draft.owner} onChange={e => setDraft({ ...draft, owner: e.target.value })} placeholder="Employee name" maxLength={60} required /></label>
      <label className="workflow-wide">Details<textarea value={draft.detail} onChange={e => setDraft({ ...draft, detail: e.target.value })} placeholder="Add context for the reviewer..." rows="3" maxLength={500} /></label>
      <button className="primary" type="submit">Submit demo request</button>
    </form>}
    <div className="workflow-list">{shown.length ? shown.map(item => <article className="workflow-card" key={item.id}>
      <div className="workflow-card-top"><span className="eyebrow">{item.category} · {item.id}</span><span className={item.status === "Approved" ? "active-status" : item.status === "Declined" ? "rejected-status" : "pending-status"}>{item.status}</span></div>
      <h3>{item.title}</h3><p>{item.detail || "No additional details provided."}</p>
      <div className="workflow-meta"><span>Requested by <b>{item.owner}</b></span><span>{item.created}</span></div>
      {item.status === "Pending" && <div className="approval-progress"><span>Current stage</span><b>{approvalStages[item.stage || 0]}</b><div className="approval-steps">{approvalStages.map((stage, index) => <span key={stage} className={index <= (item.stage || 0) ? "step-done" : ""}>{index + 1}</span>)}</div><div className="action-group workflow-actions"><button className="mini-action" onClick={() => decide(item.id, "Approved")}>{(item.stage || 0) === approvalStages.length - 1 ? "Final approve" : "Approve stage"}</button><button className="mini-action muted-action" onClick={() => decide(item.id, "Declined")}>Decline</button></div></div>}
      <button className="history-toggle" onClick={() => setExpanded(expanded === item.id ? "" : item.id)}>{expanded === item.id ? "Hide audit history ↑" : "View audit history ↓"}</button>
      {expanded === item.id && <div className="audit-list">{(item.history || []).map((entry, index) => <div className="audit-entry" key={index}><span className="audit-marker"></span><div><b>{entry.action}</b><small>{entry.actor} · {entry.date}</small></div></div>)}</div>}
    </article>) : <div className="empty-state"><strong>No requests in this view</strong><p>Choose another filter or create a new request.</p></div>}</div>
    <div className="demo-notice">ⓘ {notice} Stage progression uses a shared demo reviewer, not real role-based routing. Audit entries are browser-editable and are not a compliance-grade record.</div>
  </section>;
}


const sampleMonthly = [
  { month: "Jul", revenue: 420000, orders: 82 },
  { month: "Aug", revenue: 510000, orders: 96 },
  { month: "Sep", revenue: 465000, orders: 89 },
  { month: "Oct", revenue: 590000, orders: 108 },
  { month: "Nov", revenue: 640000, orders: 119 },
  { month: "Dec", revenue: 720000, orders: 134 }
];
const sampleSegments = [
  { name: "Technology", revenue: 980000, share: 31 },
  { name: "Professional services", revenue: 760000, share: 24 },
  { name: "Consumer goods", revenue: 690000, share: 22 },
  { name: "Other", revenue: 730000, share: 23 }
];
function formatINR(value) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}
function splitCsvLine(line) {
  const cells = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"' && line[i + 1] === '"' && quoted) { value += '"'; i++; }
    else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) { cells.push(value.trim()); value = ""; }
    else value += char;
  }
  cells.push(value.trim());
  return cells;
}
function AnalyticsWorkspace({ onBack }) {
  const [period, setPeriod] = useState("6 months");
  const [metric, setMetric] = useState("Revenue");
  const [selectedRegion, setSelectedRegion] = useState("All regions");
  const [selectedCategory, setSelectedCategory] = useState("All categories");
  const [importedMonths, setImportedMonths] = useDemoStorage("aksyora-demo-analytics-import-v1", null);
  const [importedBreakdowns, setImportedBreakdowns] = useDemoStorage("aksyora-demo-analytics-breakdowns-v1", null);
  const [importMessage, setImportMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const activeMonths = importedMonths && importedMonths.length ? importedMonths : sampleMonthly;
  const isImported = Boolean(importedMonths && importedMonths.length);
  const dimensionRows = importedBreakdowns?.transactions || [];
  const regionOptions = [...new Set(dimensionRows.map(row => row.region).filter(Boolean))].sort();
  const categoryOptions = [...new Set(dimensionRows.map(row => row.category).filter(Boolean))].sort();
  const hasDimensionFilters = dimensionRows.length > 0;
  const filteredTransactions = hasDimensionFilters ? dimensionRows.filter(row => (selectedRegion === "All regions" || row.region === selectedRegion) && (selectedCategory === "All categories" || row.category === selectedCategory)) : [];
  const filteredMonthly = hasDimensionFilters ? (() => {
    const grouped = new Map();
    filteredTransactions.forEach(row => {
      const current = grouped.get(row.month) || { month: row.month, revenue: 0, orders: 0, orderIds: new Set(), rowCount: 0, hasExplicitOrders: row.hasExplicitOrders };
      current.revenue += row.revenue;
      current.rowCount += 1;
      if (row.orderId) current.orderIds.add(row.orderId);
      current.orders += row.explicitOrders || 0;
      grouped.set(row.month, current);
    });
    return [...grouped.values()].map(row => ({ month: row.month, revenue: row.revenue, orders: row.hasExplicitOrders ? row.orders : row.orderIds.size || row.rowCount })).slice(-24);
  })() : activeMonths;
  const visibleMonths = period === "3 months" ? filteredMonthly.slice(-3) : filteredMonthly.slice(-6);
  const values = visibleMonths.map(item => metric === "Revenue" ? item.revenue : item.orders);
  const maxValue = Math.max(...values);
  const totalRevenue = visibleMonths.reduce((sum, item) => sum + item.revenue, 0);
  const totalOrders = visibleMonths.reduce((sum, item) => sum + item.orders, 0);
  const averageOrder = Math.round(totalRevenue / Math.max(totalOrders, 1));
  const loadSampleCsv = async () => {
    setBusy(true);
    setImportMessage("");
    try {
      const response = await fetch("https://raw.githubusercontent.com/gsri04/ba-analytics-showcase-of-srija/main/01_Sales_Performance_Analysis/sales_orders_sample.csv");
      if (!response.ok) throw new Error("Could not retrieve the sample CSV. Please try the file upload instead.");
      const file = new File([await response.text()], "sales_orders_sample.csv", { type: "text/csv" });
      await importCsv({ target: { files: [file], value: "" } });
    } catch (error) {
      setBusy(false);
      setImportMessage(error.message || "Could not load the sample CSV.");
    }
  };
  const importCsv = async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    setBusy(true);
    setImportMessage("");
    try {
      const raw = await file.text();
      const lines = raw.replace(/^\uFEFF/, "").split(/\r?\n/).filter(line => line.trim());
      if (lines.length < 2) throw new Error("The CSV needs a header row and at least one data row.");
      const headers = splitCsvLine(lines[0]).map(value => value.toLowerCase().replace(/[^a-z0-9]/g, ""));
      const monthIndex = headers.findIndex(value => ["month", "date", "orderdate", "period"].includes(value));
      const revenueIndex = headers.findIndex(value => ["revenue", "sales", "netsales", "netrevenue", "netrevenueinr", "revenueinr", "netsalesinr"].includes(value));
      const ordersIndex = headers.findIndex(value => ["orders", "ordercount", "transactions"].includes(value));
      const orderIdIndex = headers.findIndex(value => ["orderid", "transactionid"].includes(value));
      const regionIndex = headers.findIndex(value => ["region", "salesregion", "territory"].includes(value));
      const categoryIndex = headers.findIndex(value => ["category", "productcategory", "segment"].includes(value));
      const profitIndex = headers.findIndex(value => ["profit", "estimatedprofit", "estimatedprofitinr", "netprofit"].includes(value));
      const isDateColumn = ["date", "orderdate"].includes(headers[monthIndex]);
      if (monthIndex < 0 || revenueIndex < 0) throw new Error("Required columns not found. Include Month and Revenue. Orders is optional.");
      const grouped = new Map();
      const transactionRows = [];
      const regionTotals = new Map();
      const categoryTotals = new Map();
      let totalProfit = 0;
      let profitRows = 0;
      lines.slice(1).forEach(line => {
        const cells = splitCsvLine(line);
        const monthRaw = cells[monthIndex] || "";
        const parsedDate = isDateColumn ? new Date(monthRaw) : null;
        const month = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : monthRaw.trim();
        const revenue = Number(String(cells[revenueIndex] || "").replace(/[₹,$\s]/g, ""));
        const ordersRaw = ordersIndex >= 0 ? Number(String(cells[ordersIndex] || "").replace(/[,\s]/g, "")) : 1;
        if (!month || !Number.isFinite(revenue) || !Number.isFinite(ordersRaw) || ordersRaw < 0) return;
        const current = grouped.get(month) || { month, revenue: 0, orders: 0, rowCount: 0, orderIds: new Set() };
        current.revenue += revenue;
        current.rowCount += 1;
        const region = regionIndex >= 0 ? (cells[regionIndex] || "").trim() : "";
        const category = categoryIndex >= 0 ? (cells[categoryIndex] || "").trim() : "";
        if (region) regionTotals.set(region, (regionTotals.get(region) || 0) + revenue);
        if (category) categoryTotals.set(category, (categoryTotals.get(category) || 0) + revenue);
        transactionRows.push({ month, region, category, revenue, orderId: orderIdIndex >= 0 ? (cells[orderIdIndex] || "").trim() : "", explicitOrders: ordersIndex >= 0 ? ordersRaw : 0, hasExplicitOrders: ordersIndex >= 0 });
        if (profitIndex >= 0) {
          const profit = Number(String(cells[profitIndex] || "").replace(/[₹,$\\s]/g, ""));
          if (Number.isFinite(profit) && cells[profitIndex] !== "") { totalProfit += profit; profitRows += 1; }
        }
        if (ordersIndex >= 0) current.orders += ordersRaw;
        if (orderIdIndex >= 0 && cells[orderIdIndex]) current.orderIds.add(cells[orderIdIndex].trim());
        grouped.set(month, current);
      });
      const rows = [...grouped.values()].map(item => ({
        month: item.month,
        revenue: item.revenue,
        orders: ordersIndex >= 0 ? item.orders : orderIdIndex >= 0 ? item.orderIds.size : item.rowCount
      })).filter(item => item.orders > 0).slice(-24);
      if (!rows.length) throw new Error("No usable rows found. Check that Month, Revenue and optional Orders contain valid values.");
      setImportedMonths(rows);
      setSelectedRegion("All regions");
      setSelectedCategory("All categories");
      setImportedBreakdowns({
        regions: [...regionTotals.entries()].map(([name, revenue]) => ({ name, revenue })).sort((a,b) => b.revenue-a.revenue),
        categories: [...categoryTotals.entries()].map(([name, revenue]) => ({ name, revenue })).sort((a,b) => b.revenue-a.revenue),
        totalProfit: profitRows ? totalProfit : null,
        transactions: transactionRows
      });
      setPeriod(rows.length > 3 ? "6 months" : "3 months");
      setImportMessage("Imported " + rows.length + " reporting periods from " + file.name + ". Data is saved only in this browser.");
    } catch (error) {
      setImportMessage(error.message || "Could not read this CSV file.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  };
  return <section className="hr-workspace analytics-workspace">
    <div className="hr-heading"><div><button className="back-link" onClick={onBack}>← All modules</button><div className="eyebrow">BUSINESS INTELLIGENCE</div><h2>Business Analytics</h2><p>A decision workspace for tracking performance and spotting movement.</p></div><span className="demo-pill">{isImported ? "YOUR CSV · BROWSER ONLY" : "ILLUSTRATIVE SAMPLE DATA"}</span></div>
    <div className="analytics-warning">ⓘ {isImported ? "Showing your imported CSV data. It is stored in this browser only and has not been uploaded to a cloud database." : "These figures are fictional examples. Import a CSV to view your own data. Nothing is sent to a server."}</div>
    <div className="analytics-import-panel"><div><div className="eyebrow">BRING YOUR DATA</div><h3>Import a CSV file</h3><p>Required columns: <b>Month</b> and <b>Revenue</b>. Optional: <b>Orders</b>. Rows with the same month are combined.</p></div><label className="analytics-upload">{busy ? "Reading file…" : "Choose CSV"}<input type="file" accept=".csv,text/csv" onChange={importCsv} disabled={busy} /></label><button className="quiet analytics-reset" type="button" onClick={loadSampleCsv} disabled={busy}>{busy ? "Loading…" : "Load AKSYORA sample data"}</button>{isImported && <button className="quiet analytics-reset" onClick={() => { setImportedMonths(null); setImportedBreakdowns(null); setImportMessage("Returned to illustrative sample data."); }}>Use sample data</button>}{importMessage && <div className="analytics-import-message">{importMessage}</div>}</div>
    <div className="analytics-controls"><div className="hr-tabs">{["3 months", "6 months"].map(value => <button key={value} className={period === value ? "hr-tab selected" : "hr-tab"} onClick={() => setPeriod(value)}>{value}</button>)}</div><span className="analytics-period">Reporting view · {period}</span></div>
    {isImported && hasDimensionFilters && <div className="analytics-filter-row"><label>Region<select value={selectedRegion} onChange={e => setSelectedRegion(e.target.value)}><option>All regions</option>{regionOptions.map(value => <option key={value}>{value}</option>)}</select></label><label>Category<select value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)}><option>All categories</option>{categoryOptions.map(value => <option key={value}>{value}</option>)}</select></label><button className="quiet" onClick={() => { setSelectedRegion("All regions"); setSelectedCategory("All categories"); }}>Clear filters</button></div>}
    <div className="hr-stats analytics-kpis">
      <div className="hr-stat"><span>REVENUE IN PERIOD</span><strong>{formatINR(totalRevenue)}</strong><small>{isImported ? "From imported CSV" : "Illustrative net sales"}</small></div>
      <div className="hr-stat"><span>ORDERS</span><strong>{totalOrders.toLocaleString("en-IN")}</strong><small>{isImported ? "From imported CSV" : "Sample completed orders"}</small></div>
      <div className="hr-stat"><span>AVERAGE ORDER VALUE</span><strong>{formatINR(averageOrder)}</strong><small>{isImported ? "Imported revenue ÷ orders" : "Revenue ÷ orders"}</small></div>
      <div className="hr-stat"><span>ESTIMATED PROFIT</span><strong>{isImported && importedBreakdowns?.totalProfit != null ? formatINR(importedBreakdowns.totalProfit) : "—"}</strong><small>{isImported && importedBreakdowns?.totalProfit != null ? "Whole-file imported profit" : "Import a profit column to calculate"}</small></div>
    </div>
    <div className="analytics-grid">
      <div className="analytics-panel">
        <div className="analytics-panel-head"><div><div className="eyebrow">PERFORMANCE TREND</div><h3>{metric} over time</h3></div><select value={metric} onChange={e => setMetric(e.target.value)}><option>Revenue</option><option>Orders</option></select></div>
        <div className="analytics-chart" role="img" aria-label={metric + " trend for " + period}>
          {visibleMonths.map(item => { const value = metric === "Revenue" ? item.revenue : item.orders; return <div className="chart-column" key={item.month}><strong>{metric === "Revenue" ? (value / 1000).toFixed(0) + "k" : value}</strong><div className="chart-track"><div className="chart-bar" style={{height: Math.max(8, value / maxValue * 100) + "%"}}></div></div><span>{item.month}</span></div>; })}
        </div>
        <p className="analytics-footnote">{metric === "Revenue" ? "Values shown in INR, rounded to thousands on the chart." : "Order counts by month."} Select a metric to change the chart.</p>
      </div>
      <div className="analytics-panel">
        <div className="eyebrow">IMPORTED DIMENSIONS</div><h3>Category & region performance</h3>
        {isImported && (importedBreakdowns?.categories?.length || importedBreakdowns?.regions?.length) ? <div className="dimension-columns">
          <div><b className="dimension-heading">Top categories</b>{(importedBreakdowns.categories || []).slice(0,5).map(item => <div className="dimension-row" key={item.name}><span>{item.name}</span><strong>{formatINR(item.revenue)}</strong></div>)}</div>
          <div><b className="dimension-heading">Regions</b>{(importedBreakdowns.regions || []).slice(0,5).map(item => <div className="dimension-row" key={item.name}><span>{item.name}</span><strong>{formatINR(item.revenue)}</strong></div>)}</div>
        </div> : isImported ? <p className="analytics-footnote">Your CSV does not include recognised Category or Region columns. Add either column to see its revenue breakdown.</p> : <><div className="segment-list">{sampleSegments.map(item => <div className="segment-row" key={item.name}><div className="segment-label"><b>{item.name}</b><span>{item.share}%</span></div><div className="segment-track"><div className="segment-fill" style={{width:item.share + "%"}}></div></div><small>{formatINR(item.revenue)}</small></div>)}</div><p className="analytics-footnote">Illustrative segment breakdown. Percentages are sample values.</p></>}
      </div>
    </div>
    <div className="analytics-panel analytics-table-panel"><div className="eyebrow">MONTHLY DETAIL</div><h3>Performance register</h3><div className="table-wrap"><table><thead><tr><th>MONTH</th><th>REVENUE</th><th>ORDERS</th><th>AVG. ORDER VALUE</th></tr></thead><tbody>{visibleMonths.map(item => <tr key={item.month}><td><b>{item.month}</b></td><td>{formatINR(item.revenue)}</td><td>{item.orders}</td><td>{formatINR(Math.round(item.revenue / item.orders))}</td></tr>)}</tbody></table></div></div>
    <div className="demo-notice">CSV import runs locally in this browser. Files are not sent to AKSYORA servers. Cloud storage, live refresh, and multi-user reports are not connected.</div>
  </section>;
}

function SettingsWorkspace() {
  const [workspace, setWorkspace] = useDemoStorage("aksyora-demo-workspace-v1", { name: "Starter workspace", timezone: "Asia/Kolkata" });
  const [draft, setDraft] = useState(workspace.name);
  const [saved, setSaved] = useState(false);
  const save = (event) => {
    event.preventDefault();
    if (!draft.trim()) return;
    setWorkspace({ ...workspace, name: draft.trim() });
    setSaved(true);
  };
  return <section className="hr-workspace">
    <div className="hr-heading"><div><div className="eyebrow">WORKSPACE CONTROL</div><h2>Settings</h2><p>Manage the local preview identity and understand what is not connected yet.</p></div><span className="demo-pill">LOCAL PREVIEW SETTINGS</span></div>
    <div className="settings-grid">
      <form className="settings-panel" onSubmit={save}>
        <div className="eyebrow">GENERAL</div><h3>Workspace profile</h3><p>Choose the name shown in this browser preview.</p>
        <label>Workspace name<input value={draft} onChange={e => { setDraft(e.target.value); setSaved(false); }} maxLength={48} required /></label>
        <div className="settings-meta"><span>Time zone</span><strong>India Standard Time (Asia/Kolkata)</strong></div>
        <button className="primary" type="submit">Save preview settings</button>
        {saved && <small className="settings-saved">Saved in this browser.</small>}
      </form>
      <div className="settings-panel">
        <div className="eyebrow">PLATFORM STATUS</div><h3>What is connected?</h3>
        <div className="connection-row"><span><i className="connection-dot local"></i>Browser demo storage</span><b>Available</b></div>
        <div className="connection-row"><span><i className="connection-dot off"></i>Cloud database</span><b>Not connected</b></div>
        <div className="connection-row"><span><i className="connection-dot off"></i>Sign-in and user roles</span><b>Not active</b></div>
        <div className="connection-row"><span><i className="connection-dot off"></i>Email notifications</span><b>Not active</b></div>
        <p className="settings-footnote">This page changes only the preview stored in this browser. It does not create an organisation, invite users, or change live account permissions.</p>
      </div>
    </div>
  </section>;
}

export default function App() {
  const [active, setActive] = useState("Overview");
  const [query, setQuery] = useState("");
  const visible = useMemo(() => modules.filter(m => (m.name + m.desc).toLowerCase().includes(query.toLowerCase())), [query]);
  const openPeople = active === "People & HR";
  const openWorkflows = active === "Workflows";
  const openAnalytics = active === "Business Analytics";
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
      {openPeople ? <PeopleWorkspace onBack={() => setActive("Modules")} /> : openWorkflows ? <WorkflowsWorkspace /> : openAnalytics ? <AnalyticsWorkspace onBack={() => setActive("Modules")} /> : active === "Settings" ? <SettingsWorkspace /> : modules.some(m => m.name === active) ? <PlannedWorkspace name={active} onBack={() => setActive("Overview")} /> : <>
        <section className="hero">
          <div className="eyebrow">ONE PLATFORM. EVERY BUSINESS.</div>
          <h1>Good work starts<br/><em>with clarity.</em></h1>
          <p>Your connected workspace for people, processes and better business decisions.</p>
          <div className="hero-actions"><button className="primary" onClick={() => setActive("Modules")}>Explore modules <span>↗</span></button><button className="quiet" onClick={() => setActive("Workflows")}>View workflows</button></div>
          <div className="hero-orbit orbit-one"></div><div className="hero-orbit orbit-two"></div><div className="hero-glyph">A</div>
        </section>
        <section className="section-head"><div><div className="eyebrow">YOUR COMMAND CANVAS</div><h2>{active === "Overview" ? "A clearer view of work." : active}</h2><p>Start with the essentials. Expand as your business grows.</p></div><div className="search"><span>⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a module..." /></div></section>
        <section className="module-grid">{visible.length ? visible.map(m=><article className="module-card" key={m.name}><div className="card-top"><div className="module-icon">{m.icon}</div><span className={m.status === "In progress" ? "pill foundation" : "pill"}>{m.status}</span></div><div className="eyebrow">{m.tag}</div><h3>{m.name}</h3><p>{m.desc}</p><button className="card-link" onClick={() => setActive(m.name)}>Open workspace <span>↗</span></button></article>) : <div className="empty-state"><strong>No modules found</strong><p>Try a different search term.</p><button className="quiet" onClick={() => setQuery("")}>Clear search</button></div>}</section>
      </>}
      <footer><span>AKSYORA <b>·</b> BUILDING A BETTER WAY TO WORK</span><span>V0.3 BROWSER-SAVED HR DEMO</span></footer>
    </main>
  </div>;
}
