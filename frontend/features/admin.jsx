import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, Compass, Users, GraduationCap, MessageSquare, UserRound, Bell, Search, Plus, X, Check, ChevronRight, ChevronDown, LogOut, Menu, Sparkles, Clock3, CalendarDays, BookOpen, Leaf, HeartPulse, Globe2, SlidersHorizontal, CircleHelp, ShieldCheck, CheckCircle2, Circle, Send, ExternalLink, Pencil, Target, Layers3, Mail, AlertCircle } from 'lucide-react';
import { Avatar, Badge, Empty, Button, PageTitle } from '../components/ui.jsx';
export function Admin({
  user,
  data,
  act
}) {
  const [tab, setTab] = useState('accounts');
  return <><PageTitle eyebrow="A WELL-SUPPORTED COMMUNITY" title="Keep good collaboration possible." description="Verify accounts, manage access, and review an auditable history of important changes." /><div className="filter-tabs">{['accounts', 'audit history'].map(t => <button className={tab === t ? 'selected' : ''} key={t} onClick={() => setTab(t)}>{t === 'accounts' ? 'Accounts' : 'Audit history'}</button>)}</div><div className="panel table-panel"><div className="table-scroll">{tab === 'accounts' ? <table><thead><tr><th>Person</th><th>Role</th><th>Status</th><th>Moderation</th></tr></thead><tbody>{data.users.map(u => <AdminUser key={u.id} person={u} current={user} act={act} />)}</tbody></table> : <table><thead><tr><th>Action</th><th>Actor</th><th>Details</th><th>Date</th></tr></thead><tbody>{data.audit.map(a => <tr key={a.id}><td><Badge>{a.action}</Badge></td><td>{a.actor_name}</td><td>{a.detail || a.target_id}</td><td>{new Date(a.created_at).toLocaleString()}</td></tr>)}</tbody></table>}{tab !== 'accounts' && !data.audit.length && <Empty title="A clear trail starts here" icon={ShieldCheck}>Account moderation, team decisions, and project updates will appear in this log.</Empty>}</div></div></>;
}
export function AdminUser({
  person: u,
  current,
  act
}) {
  const [role, setRole] = useState(u.role),
    [status, setStatus] = useState(u.status),
    [busy, setBusy] = useState(false);
  return <tr><td><div className="table-user"><Avatar name={u.name} /><span><strong>{u.name}</strong><small>{u.email}</small></span></div></td><td><select aria-label={`Role for ${u.name}`} disabled={current.id === u.id} value={role} onChange={e => setRole(e.target.value)}>{['student', 'teacher', 'admin'].map(r => <option key={r}>{r}</option>)}</select></td><td><select aria-label={`Status for ${u.name}`} disabled={current.id === u.id} value={status} onChange={e => setStatus(e.target.value)}>{['active', 'pending', 'suspended'].map(s => <option key={s}>{s}</option>)}</select></td><td>{current.id === u.id ? <small>Your account</small> : <Button busy={busy} disabled={role === u.role && status === u.status} onClick={async () => {
        setBusy(true);
        try {
          await act(`/admin/users/${u.id}`, {
            role,
            status
          }, 'Account updated. Existing sessions were revoked.', 'PUT');
        } catch {} finally {
          setBusy(false);
        }
      }}>Save changes</Button>}</td></tr>;
}
