import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, Compass, Users, GraduationCap, MessageSquare, UserRound, Bell, Search, Plus, X, Check, ChevronRight, ChevronDown, LogOut, Menu, Sparkles, Clock3, CalendarDays, BookOpen, Leaf, HeartPulse, Globe2, SlidersHorizontal, CircleHelp, ShieldCheck, CheckCircle2, Circle, Send, ExternalLink, Pencil, Target, Layers3, Mail, AlertCircle } from 'lucide-react';
export async function api(path, {
  method = 'GET',
  body
} = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json'
    },
    ...(body ? {
      body: JSON.stringify(body)
    } : {})
  });
  const data = await response.json().catch(() => ({
    error: 'The server could not be reached. Please try again.'
  }));
  if (response.status === 401) window.dispatchEvent(new Event('teammatch:unauthorized'));
  if (!response.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}
export const initials = name => name.split(' ').filter(n => n !== 'Dr.').map(n => n[0]).slice(0, 2).join('');
export const pretty = value => value.replaceAll('_', ' ');
export const dateLabel = value => new Date(value).toLocaleDateString(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric'
});
export const categoryIcons = {
  Education: BookOpen,
  Sustainability: Leaf,
  Health: HeartPulse,
  Community: Globe2
};
export const colors = {
  Education: 'peach',
  Sustainability: 'green',
  Health: 'purple',
  Community: 'blue'
};
export function Avatar({
  name,
  size = '',
  index = 0
}) {
  return <span className={`avatar avatar-${index % 5} ${size}`} aria-label={name}>{initials(name)}</span>;
}
export function Badge({
  children,
  tone = ''
}) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
export function Empty({
  icon: Icon = Users,
  title,
  children,
  action
}) {
  return <div className="empty"><span className="empty-icon"><Icon size={30} /></span><h3>{title}</h3><p>{children}</p>{action}</div>;
}
export function Modal({
  title,
  children,
  onClose,
  wide = false
}) {
  const ref = useRef(null),
    closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement;
    const dialog = ref.current;
    dialog?.focus();
    const listener = e => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key === 'Tab') {
        const all = [...dialog.querySelectorAll('button, input, select, textarea, a[href], [tabindex="0"]')].filter(n => !n.disabled);
        const first = all[0],
          last = all[all.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', listener);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', listener);
      document.body.style.overflow = '';
      previous?.focus();
    };
  }, []);
  return <div className="modal-backdrop" onClick={e => {
    if (e.target === e.currentTarget) onClose();
  }}><section className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabIndex={-1} ref={ref}><div className="modal-head"><h2 id="dialog-title">{title}</h2><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={21} /></button></div>{children}</section></div>;
}
export function Field({
  label,
  children,
  hint
}) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
export function Button({
  children,
  busy,
  className = '',
  ...props
}) {
  return <button {...props} className={`button ${className}`} disabled={busy || props.disabled}>{busy ? <span className="spinner" /> : null}{children}</button>;
}
export function Logo() {
  return <div className="logo"><span className="logo-mark"><i /><i /><i /><i /></span><span>Team<span className="logo-light">Match</span><small>ACADEMIC COLLABORATION</small></span></div>;
}
export function TeamArt({
  large = false
}) {
  return <div className={`team-art ${large ? 'large' : ''}`} aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit-line line-one" /><div className="orbit-line line-two" /><div className="art-center"><Layers3 size={large ? 44 : 31} /></div><span className="art-person person-one">TT</span><span className="art-person person-two">AS</span><span className="art-person person-three">PP</span><span className="art-spark"><Sparkles size={23} /></span><span className="art-label"><Check size={13} /> A better fit</span><span className="art-dot dot-one" /><span className="art-dot dot-two" /></div>;
}
export function PageTitle({
  eyebrow,
  title,
  description,
  action
}) {
  return <div className="page-title"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}
export function CsvField({
  label,
  values,
  onChange,
  placeholder
}) {
  const [value, setValue] = useState((values || []).join(', '));
  return <Field label={label} hint="Separate each item with a comma."><input value={value} placeholder={placeholder} onChange={e => {
      setValue(e.target.value);
      onChange(e.target.value.split(',').map(s => s.trim()).filter(Boolean));
    }} /></Field>;
}
