import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import "./App.css";
import API_BASE_URL from "./config";

/* ── Constants ───────────────────────────────────────── */
const CATEGORIES = [
  { value: "Food",           emoji: "🍔", label: "Food" },
  { value: "Transportation", emoji: "🚗", label: "Transport" },
  { value: "Entertainment",  emoji: "🎬", label: "Fun" },
  { value: "Healthcare",     emoji: "🏥", label: "Health" },
  { value: "Shopping",       emoji: "🛍️", label: "Shopping" },
  { value: "Bills",          emoji: "📄", label: "Bills" },
  { value: "Education",      emoji: "📚", label: "Education" },
  { value: "Other",          emoji: "📌", label: "Other" },
];

const catEmoji = Object.fromEntries(CATEGORIES.map(c => [c.value, c.emoji]));

/* ── Alert Banner ────────────────────────────────────── */
function AlertBanner({ alert, onClose }) {
  if (!alert) return null;
  return (
    <div className={`alert-banner ${alert.type}`}>
      <span>{alert.message}</span>
      <button className="alert-close" onClick={onClose}>✕</button>
    </div>
  );
}

/* ── Sidebar ─────────────────────────────────────────── */
function Sidebar({ view, setView, total, count, isOpen, onClose }) {
  const handleNav = (v) => { setView(v); onClose(); };
  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}
      <aside className={`sidebar${isOpen ? " open" : ""}`}>
        <div className="sidebar-logo">
          <span className="logo-gem">◈</span>
          <span className="logo-name">Ledger</span>
        </div>

        <nav className="sidebar-nav">
          {[
            { id: "dashboard", icon: "⬡", label: "Dashboard" },
            { id: "add",       icon: "＋", label: "Add Entry" },
          ].map(n => (
            <button
              key={n.id}
              className={`nav-btn${view === n.id ? " active" : ""}`}
              onClick={() => handleNav(n.id)}
            >
              <span className="nav-icon">{n.icon}</span>
              {n.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-stat-box">
          <div className="stat-eyebrow">Total Spent</div>
          <div className="stat-big">₹{total.toFixed(2)}</div>
          <div className="stat-small">{count} {count === 1 ? "entry" : "entries"}</div>
        </div>
      </aside>
    </>
  );
}

/* ── Dashboard View ──────────────────────────────────── */
function Dashboard({ expenses, loading, category, setCategory, sortOrder, setSortOrder }) {
  const formatted = (dateStr) =>
    new Date(dateStr).toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" });

  return (
    <div className="page-view">
      <div className="page-header">
        <div>
          <h1 className="page-title">Expenses</h1>
          <p className="page-sub">Your financial record</p>
        </div>
      </div>

      {/* Category Pills */}
      <div className="cat-pills">
        <button className={`cat-pill${category === "" ? " active" : ""}`} onClick={() => setCategory("")}>All</button>
        {CATEGORIES.map(c => (
          <button key={c.value} className={`cat-pill${category === c.value ? " active" : ""}`} onClick={() => setCategory(c.value)}>
            {c.emoji} {c.label}
          </button>
        ))}
      </div>

      {/* Sort */}
      <div className="sort-row">
        <span className="sort-label">Sort</span>
        <select className="sort-select" value={sortOrder} onChange={e => setSortOrder(e.target.value)}>
          <option value="date_desc">Newest First</option>
          <option value="">Oldest First</option>
        </select>
      </div>

      {/* List */}
      {loading ? (
        <div className="loading-rows">
          <div className="spin-ring" />
          <span>Loading expenses…</span>
        </div>
      ) : expenses.length === 0 ? (
        <div className="empty-view">
          <div className="empty-glyph">◎</div>
          <p>No expenses found</p>
          <span>Add your first entry to get started</span>
        </div>
      ) : (
        <div className="expense-list">
          {expenses.map((exp, i) => (
            <div key={exp.id} className="expense-row" style={{ animationDelay: `${i * 0.035}s` }}>
              <div className="exp-icon">{catEmoji[exp.category] || "📌"}</div>
              <div className="exp-info">
                <div className="exp-desc">{exp.description}</div>
                <div className="exp-meta">
                  <span className="exp-cat">{exp.category}</span>
                  <span>{formatted(exp.date)}</span>
                </div>
              </div>
              <div className="exp-amount">₹{exp.amount.toFixed(2)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Add Expense View ────────────────────────────────── */
function AddEntry({ onAdd, showAlert }) {
  const today = new Date().toISOString().split("T")[0];
  const [form, setForm] = useState({ amount: "", category: "", description: "", date: today });
  const [submitting, setSubmitting] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.category) { showAlert("Please select a category", "error"); return; }
    setSubmitting(true);
    const ok = await onAdd({ ...form, amount: parseFloat(form.amount) });
    if (ok) setForm({ amount: "", category: "", description: "", date: today });
    setSubmitting(false);
  };

  return (
    <div className="page-view">
      <div className="page-header">
        <div>
          <h1 className="page-title">New Entry</h1>
          <p className="page-sub">Record an expense</p>
        </div>
      </div>

      <form className="add-form-wrap" onSubmit={handleSubmit}>
        {/* Amount + Date row */}
        <div className="two-col">
          <div className="form-section">
            <label className="form-label">Amount</label>
            <div className="amount-wrap">
              <span className="currency-prefix">₹</span>
              <input
                type="number" step="0.01" min="0.01" required
                placeholder="0.00"
                className="amount-input"
                value={form.amount}
                onChange={e => set("amount", e.target.value)}
              />
            </div>
          </div>
          <div className="form-section">
            <label className="form-label">Date</label>
            <input type="date" required className="form-input" value={form.date} onChange={e => set("date", e.target.value)} />
          </div>
        </div>

        {/* Description */}
        <div className="form-section">
          <label className="form-label">Description</label>
          <input type="text" required placeholder="What did you spend on?" className="form-input" value={form.description} onChange={e => set("description", e.target.value)} />
        </div>

        {/* Category */}
        <div className="form-section">
          <label className="form-label">Category</label>
          <div className="cat-pick-grid">
            {CATEGORIES.map(c => (
              <button
                key={c.value} type="button"
                className={`cat-pick-btn${form.category === c.value ? " active" : ""}`}
                onClick={() => set("category", c.value)}
              >
                <span className="cat-pick-emoji">{c.emoji}</span>
                <span>{c.label}</span>
              </button>
            ))}
          </div>
        </div>

        <button type="submit" className="submit-btn" disabled={submitting || !form.category}>
          {submitting ? <><div className="btn-spinner" /> Adding…</> : <>Add Expense</>}
        </button>
      </form>
    </div>
  );
}

/* ── App Root ────────────────────────────────────────── */
export default function App() {
  const [view, setView] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState("");
  const [sortOrder, setSortOrder] = useState("date_desc");
  const [alert, setAlert] = useState(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  const showAlert = useCallback((message, type = "success") => {
    setAlert({ message, type });
    setTimeout(() => setAlert(null), 5000);
  }, []);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category) params.append("category", category);
      if (sortOrder) params.append("sort", sortOrder);
      const { data } = await axios.get(`${API_BASE_URL}/expenses?${params}`);
      setExpenses(data.expenses);
    } catch {
      showAlert("Failed to load expenses. Is the backend running?", "error");
    } finally {
      setLoading(false);
    }
  }, [category, sortOrder, showAlert]);

  useEffect(() => { fetchExpenses(); }, [fetchExpenses]);

  useEffect(() => {
    const up   = () => { setIsOnline(true);  showAlert("Back online! Refreshing…", "success"); fetchExpenses(); };
    const down = () => { setIsOnline(false); showAlert("You are offline.", "warning"); };
    window.addEventListener("online",  up);
    window.addEventListener("offline", down);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", down); };
  }, [fetchExpenses, showAlert]);

  const handleAdd = async (data) => {
    try {
      const key = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      await axios.post(`${API_BASE_URL}/expenses`, data, { headers: { "Idempotency-Key": key } });
      showAlert("Expense added successfully!", "success");
      fetchExpenses();
      setView("dashboard");
      return true;
    } catch (err) {
      showAlert(err.response?.data?.error || "Failed to add expense", "error");
      return false;
    }
  };

  const total = expenses.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="app-shell">
      {/* Mobile sticky header */}
      <header className="mobile-header">
        <div className="mobile-logo">
          <span style={{ color: "var(--accent)" }}>◈</span> Ledger
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {!isOnline && <div className="offline-badge"><span className="offline-dot" /> Offline</div>}
          <button className="hamburger-btn" onClick={() => setSidebarOpen(o => !o)}>☰</button>
        </div>
      </header>

      <Sidebar
        view={view} setView={setView}
        total={total} count={expenses.length}
        isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)}
      />

      <div className="main-area">
        {/* Alert */}
        {alert && <div style={{ padding: "16px 40px 0" }}><AlertBanner alert={alert} onClose={() => setAlert(null)} /></div>}

        {view === "dashboard" ? (
          <Dashboard
            expenses={expenses} loading={loading}
            category={category} setCategory={setCategory}
            sortOrder={sortOrder} setSortOrder={setSortOrder}
          />
        ) : (
          <AddEntry onAdd={handleAdd} showAlert={showAlert} />
        )}
      </div>
    </div>
  );
}
