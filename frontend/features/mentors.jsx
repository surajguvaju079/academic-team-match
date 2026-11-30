import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, Compass, Users, GraduationCap, MessageSquare, UserRound, Bell, Search, Plus, X, Check, ChevronRight, ChevronDown, LogOut, Menu, Sparkles, Clock3, CalendarDays, BookOpen, Leaf, HeartPulse, Globe2, SlidersHorizontal, CircleHelp, ShieldCheck, CheckCircle2, Circle, Send, ExternalLink, Pencil, Target, Layers3, Mail, AlertCircle } from 'lucide-react';
import { Avatar, Empty, Button, PageTitle } from '../components/ui.jsx';
export function Teachers({
  user,
  data,
  setModal
}) {
  const [query, setQuery] = useState('');
  const teachers = data.teachers.filter(t => `${t.name} ${t.profile.expertise?.join(' ')}`.toLowerCase().includes(query.toLowerCase()));
  return <><PageTitle eyebrow="A LITTLE GUIDANCE GOES A LONG WAY" title="Good ideas deserve good guidance." description="Connect with educators who understand your interests and can help you take the next step." /><div className="filter-bar"><div className="input-with-icon"><Search size={18} /><input aria-label="Search mentors" placeholder="Search mentors or areas of expertise…" value={query} onChange={e => setQuery(e.target.value)} /></div><span className="muted">Matched by shared topics and availability</span></div><div className="mentor-grid">{teachers.map((t, i) => <article className="mentor-card" key={t.id}><div className={`mentor-top ${i % 2 ? 'purple' : 'green'}`}><div className="mentor-pattern" /></div><Avatar name={t.name} index={i + 2} size="large" /><div className="mentor-content"><h2>{t.name}</h2><span className="mentor-title">{t.profile.headline}</span><p>{t.profile.bio}</p><div className="skill-chips">{t.profile.expertise?.map(e => <span key={e}>{e}</span>)}</div><div className="mentor-details"><span><CalendarDays size={16} />{t.profile.availability?.join(', ') || 'Ask about availability'}</span>{t.sharedTopics.length > 0 && <span className="shared"><Sparkles size={16} />{t.sharedTopics.length} shared interest{t.sharedTopics.length > 1 ? 's' : ''}: {t.sharedTopics.join(', ')}</span>}</div>{user.role === 'student' && <Button className="full" onClick={() => setModal({
            type: 'guidance',
            teacher: t
          })}><MessageSquare size={16} />Request guidance</Button>}</div></article>)}</div>{!teachers.length && <Empty title="No mentors found" icon={GraduationCap}>Try another name or area of expertise.</Empty>}<div className="privacy-note"><ShieldCheck size={20} /><p><strong>A connection on your terms.</strong> Contact details and messaging become available after a mentor accepts your request. Recommendations don’t guarantee supervision.</p></div></>;
}
