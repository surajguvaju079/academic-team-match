import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, Compass, Users, GraduationCap, MessageSquare, UserRound, Bell, Search, Plus, X, Check, ChevronRight, ChevronDown, LogOut, Menu, Sparkles, Clock3, CalendarDays, BookOpen, Leaf, HeartPulse, Globe2, SlidersHorizontal, CircleHelp, ShieldCheck, CheckCircle2, Circle, Send, ExternalLink, Pencil, Target, Layers3, Mail, AlertCircle } from 'lucide-react';
import { api, Avatar, Badge, Field, Button, PageTitle, CsvField } from '../components/ui.jsx';
export function Profile({
  user,
  setUser,
  flash
}) {
  const [profile, setProfile] = useState(() => structuredClone(user.profile)),
    [busy, setBusy] = useState(false);
  const change = (key, value) => setProfile(p => ({
    ...p,
    [key]: value
  }));
  const submit = async e => {
    e.preventDefault();
    setBusy(true);
    try {
      const result = await api('/profile', {
        method: 'PUT',
        body: profile
      });
      setUser(result.user);
      flash('Your profile is ready for new possibilities.');
    } catch (e) {
      flash(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  return <><PageTitle eyebrow="LET YOUR STRENGTHS SPEAK" title="There’s a place for what you bring." description="Share what you know, what you’re curious about, and when you can make things happen." /><form onSubmit={submit} className="profile-layout"><aside className="panel profile-summary"><Avatar name={user.name} size="extra-large" /><h2>{user.name}</h2><Badge tone="green">{user.role} · {user.status}</Badge><p>{user.email}</p><div className="profile-summary-note"><ShieldCheck size={21} /><p>Your email is shared with accepted teammates and guidance connections.</p></div><div className="profile-summary-note"><Sparkles size={21} /><p>Missing information stays unknown in your recommendations. Add it to see a more useful fit.</p></div></aside><div className="profile-sections"><section className="panel"><div className="section-heading"><h2>A little about you</h2><UserRound size={21} /></div><Field label="Academic headline"><input value={profile.headline || ''} maxLength={160} placeholder="Computer Science · Year 3" onChange={e => change('headline', e.target.value)} /></Field><Field label="Bio"><textarea rows={3} value={profile.bio || ''} maxLength={2000} placeholder="What do you enjoy building or exploring?" onChange={e => change('bio', e.target.value)} /></Field><Field label="Learning goals"><textarea rows={2} value={profile.goals || ''} maxLength={1000} placeholder="What would you like to learn with your next team?" onChange={e => change('goals', e.target.value)} /></Field></section><section className="panel"><div className="section-heading"><div><h2>Your toolkit</h2><p>Levels: 1 beginner · 2 developing · 3 proficient · 4 advanced · 5 expert</p></div><Button type="button" onClick={() => change('skills', [...(profile.skills || []), {
              name: '',
              level: 1,
              evidence: ''
            }])}><Plus size={15} />Add skill</Button></div><div className="skills-editor">{profile.skills?.map((s, i) => <div className="skill-editor-row" key={i}><Field label="Skill"><input required aria-label={`Skill ${i + 1} name`} value={s.name} maxLength={80} onChange={e => change('skills', profile.skills.map((x, j) => j === i ? {
                  ...x,
                  name: e.target.value
                } : x))} /></Field><Field label="Level"><select aria-label={`Skill ${i + 1} level`} value={s.level} onChange={e => change('skills', profile.skills.map((x, j) => j === i ? {
                  ...x,
                  level: Number(e.target.value)
                } : x))}>{[1, 2, 3, 4, 5].map(n => <option key={n}>{n}</option>)}</select></Field><Field label="Evidence or portfolio reference"><input aria-label={`Skill ${i + 1} evidence`} value={s.evidence || ''} maxLength={500} placeholder="Coursework, project, or portfolio link" onChange={e => change('skills', profile.skills.map((x, j) => j === i ? {
                  ...x,
                  evidence: e.target.value
                } : x))} /></Field><button type="button" className="icon-button" aria-label={`Remove skill ${i + 1}`} onClick={() => change('skills', profile.skills.filter((_, j) => i !== j))}><X size={18} /></button></div>)}</div>{!profile.skills?.length && <p className="muted">Add your first skill to make your strengths visible.</p>}<p className="muted">Skills and evidence are self-reported. They are not independently verified.</p></section><section className="panel"><h2>Your direction</h2><Field label="Weekly project capacity (hours)"><input type="number" min={1} max={40} value={profile.weeklyHours || 10} onChange={e => change('weeklyHours', Number(e.target.value))} /></Field><CsvField label="Currently enrolled courses" values={profile.enrolledCourses || []} onChange={v => change('enrolledCourses', v)} placeholder="Courses you are currently studying" /><div className="form-two-col"><CsvField label="Completed courses" values={profile.courses} onChange={v => change('courses', v)} placeholder="Web Development, Database Systems" /><CsvField label="Interests" values={profile.interests} onChange={v => change('interests', v)} placeholder="Education, Sustainability" /><CsvField label="Preferred roles" values={profile.roles} onChange={v => change('roles', v)} placeholder="Designer, Frontend developer" />{user.role === 'teacher' && <CsvField label="Areas of expertise" values={profile.expertise} onChange={v => change('expertise', v)} placeholder="Web development, Research" />}</div><Field label="Weekly availability" hint="Select the recurring times you can reliably meet. All times follow your institution’s local time."><div className="availability-grid">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(day => <div key={day}><strong>{day}</strong>{['morning', 'afternoon'].map(time => {
                  const slot = `${day} ${time}`;
                  return <button type="button" key={slot} className={profile.availability?.includes(slot) ? 'selected' : ''} onClick={() => change('availability', profile.availability?.includes(slot) ? profile.availability.filter(s => s !== slot) : [...(profile.availability || []), slot])} aria-pressed={profile.availability?.includes(slot)}>{time}{profile.availability?.includes(slot) && <Check size={12} />}</button>;
                })}</div>)}</div></Field></section><div className="profile-save"><span><ShieldCheck size={16} />Your profile stays in your academic workspace.</span><Button busy={busy} className="primary">Save profile</Button></div></div></form></>;
}
