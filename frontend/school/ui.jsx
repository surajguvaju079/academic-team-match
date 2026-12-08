import { useState } from 'react';
import { GraduationCap, LoaderCircle, Inbox } from 'lucide-react';
import { Modal as BaseModal } from '../components/ui.jsx';
export const Modal = BaseModal;
export function Brand() {
  return <div className="school-brand"><span><GraduationCap size={25} /></span><div>classora<small>SCHOOL WORKSPACE</small></div></div>;
}
export function Badge({
  children,
  tone = ''
}) {
  return <span className={`s-badge ${tone}`}>{typeof children === 'string' ? children.replaceAll('_', ' ') : children}</span>;
}
export function Button({
  children,
  busy,
  variant = '',
  ...props
}) {
  return <button {...props} disabled={busy || props.disabled} className={`s-button ${variant} ${props.className || ''}`}>{busy && <LoaderCircle className="s-spin" size={16} />} {children}</button>;
}
export function Heading({
  eyebrow,
  title,
  description,
  action
}) {
  return <div className="s-heading"><div><span className="s-eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}
export function Empty({
  title = 'A fresh start',
  children,
  action
}) {
  return <div className="s-empty"><span><Inbox size={30} /></span><h3>{title}</h3><p>{children}</p>{action}</div>;
}
export function Field({
  label,
  children,
  hint
}) {
  return <label className="s-field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
export function Select({
  label,
  value,
  onChange,
  options,
  empty = 'Choose…',
  required = false
}) {
  return <Field label={label}><select value={value} onChange={e => onChange(e.target.value)} required={required}><option value="">{empty}</option>{options.map(o => <option value={o.id} key={o.id}>{o.label || o.name}</option>)}</select></Field>;
}
export function RecordForm({
  fields,
  initial = {},
  submit,
  label = 'Save changes',
  children
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  return <form className="s-record-form" onSubmit={async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    for (const f of fields) if (f.type === 'number' && data[f.name] !== '') data[f.name] = Number(data[f.name]);
    setBusy(true);
    setError('');
    try {
      await submit(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }}><div className="s-form-grid">{fields.map(f => <Field key={f.name} label={f.label} hint={f.hint}>{f.options ? <select name={f.name} required={f.required !== false} defaultValue={initial[f.name] ?? f.defaultValue ?? ''}><option value="">Choose…</option>{f.options.map(o => typeof o === 'string' ? <option key={o}>{o}</option> : <option key={o.id} value={o.id}>{o.label || o.name}</option>)}</select> : f.type === 'textarea' ? <textarea name={f.name} required={f.required !== false} rows={4} maxLength={f.maxLength || 10000} defaultValue={initial[f.name] || ''} /> : <input name={f.name} type={f.type || 'text'} required={f.required !== false} min={f.min} max={f.max} step={f.step} maxLength={f.maxLength || 180} defaultValue={initial[f.name] ?? f.defaultValue ?? ''} autoComplete={f.autoComplete || 'off'} placeholder={f.placeholder} />}</Field>)}</div>{children}{error && <p className="s-error" role="alert">{error}</p>}<div className="s-form-actions"><Button variant="primary" busy={busy}>{label}</Button></div></form>;
}
export const fullDate = value => new Date(value).toLocaleDateString(undefined, {
  day: 'numeric',
  month: 'short',
  year: 'numeric'
});
export const dateTime = value => new Date(value).toLocaleString(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short'
});
export const initials = name => name.split(' ').map(s => s[0]).slice(0, 2).join('');
export const classNameFor = (data, id) => {
  const c = data.classes.find(c => c.id === id);
  return c ? `${c.name} · ${c.section}` : 'Class';
};
export const subjectOptions = data => data.subjects.map(s => ({
  id: s.id,
  label: `${s.name} · ${classNameFor(data, s.class_id)}`
}));
export const studentOptions = (data, classId) => data.students.filter(s => !classId || s.class_id === classId).map(s => ({
  id: s.id,
  label: `${s.roll_number} · ${s.name}`
}));
