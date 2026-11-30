import { ConversationTools } from './operations.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, Compass, Users, GraduationCap, MessageSquare, UserRound, Bell, Search, Plus, X, Check, ChevronRight, ChevronDown, LogOut, Menu, Sparkles, Clock3, CalendarDays, BookOpen, Leaf, HeartPulse, Globe2, SlidersHorizontal, CircleHelp, ShieldCheck, CheckCircle2, Circle, Send, ExternalLink, Pencil, Target, Layers3, Mail, AlertCircle } from 'lucide-react';
import { dateLabel, Avatar, Badge, Empty, Button, PageTitle } from '../components/ui.jsx';
export function Guidance({
  user,
  data,
  setModal,
  act
}) {
  const [selected, setSelected] = useState(null),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  const current = data.guidance.find(g => g.id === selected) || data.guidance[0];
  const send = async e => {
    e.preventDefault();
    setBusy(true);
    try {
      await act(`/guidance/${current.id}/messages`, {
        body: message
      }, 'Message sent.');
      setMessage('');
    } catch {} finally {
      setBusy(false);
    }
  };
  const respond = async action => {
    setBusy(true);
    try {
      await act(`/guidance/${current.id}/respond`, {
        action
      }, `Request ${action}.`);
    } catch {} finally {
      setBusy(false);
    }
  };
  return <><PageTitle eyebrow="KEEP THE CONVERSATION GOING" title="A space for your next question." description="Thoughtful guidance, useful conversations, and time to work things through." />{!data.guidance.length ? <Empty title="Every connection starts with a question." icon={MessageSquare}>Find a mentor and send a guidance request. Your conversations and meeting proposals will appear here.</Empty> : <div className="messaging-layout"><aside className="conversation-list"><h3>Your conversations <Badge>{data.guidance.length}</Badge></h3>{data.guidance.map(g => <button key={g.id} className={current?.id === g.id ? 'selected' : ''} onClick={() => setSelected(g.id)}><Avatar name={user.role === 'student' ? g.teacher_name : g.student_name} index={2} /><span><strong>{user.role === 'student' ? g.teacher_name : g.student_name}</strong><small>{g.topic}</small><Badge tone={g.status === 'accepted' ? 'green' : ''}>{g.status}</Badge></span></button>)}</aside><section className="conversation"><div className="conversation-head"><div><h2>{current.topic}</h2><p>With {user.role === 'student' ? current.teacher_name : current.student_name}</p></div><Badge tone={current.status === 'accepted' ? 'green' : ''}>{current.status}</Badge></div><div className="conversation-body"><div className="request-bubble"><span className="eyebrow">GUIDANCE REQUEST · {dateLabel(current.created_at)}</span><p>{current.body}</p></div>{current.status === 'pending' && <div className="conversation-notice"><ShieldCheck size={22} /><p>{user.role === 'teacher' ? 'Accept this request to open messaging and share your contact details with this student.' : 'Your request is with the mentor. Messaging and meeting proposals open after acceptance.'}</p>{user.role === 'teacher' && <div className="inline-actions"><Button busy={busy} className="primary" onClick={() => respond('accepted')}>Accept request</Button><Button disabled={busy} onClick={() => respond('rejected')}>Decline</Button></div>}</div>}{current.status === 'rejected' && <div className="conversation-notice">This request was declined. You can connect with another mentor through Find a mentor.</div>}{current.status === 'accepted' && <><div className="contact-strip"><Mail size={15} /><a href={`mailto:${current.contact?.email}`}>{current.contact?.email}</a><button className="text-button" onClick={() => setModal({
                type: 'meeting',
                guidance: current
              })}><CalendarDays size={15} />Propose a meeting</button></div>{current.messages.map(m => <div key={m.id} className={`chat-bubble ${m.sender_id === user.id ? 'own' : ''}`}><small>{m.sender_name} · {new Date(m.created_at).toLocaleTimeString(undefined, {
                  hour: '2-digit',
                  minute: '2-digit'
                })}</small><p>{m.body}</p></div>)}{current.meetings.map(m => <div className="meeting-card" key={m.id}><CalendarDays size={23} /><div><strong>{new Date(m.starts_at).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short'
                  })}</strong><p>{m.duration} minutes · {Intl.DateTimeFormat().resolvedOptions().timeZone} · <Badge>{m.status}</Badge></p></div>{m.status === 'pending' && m.proposer_id !== user.id && <div className="inline-actions"><Button onClick={() => act(`/meetings/${m.id}/respond`, {
                  action: 'accepted'
                }, 'Meeting accepted.').catch(() => {})}>Accept</Button><Button onClick={() => act(`/meetings/${m.id}/respond`, {
                  action: 'rejected'
                }, 'Meeting declined.').catch(() => {})}>Decline</Button></div>}</div>)}</>}</div>{current.status === 'accepted' && <form className="message-form" onSubmit={send}><input required maxLength={3000} aria-label="Message" placeholder="Share a question, idea, or update…" value={message} onChange={e => setMessage(e.target.value)} /><Button busy={busy} className="primary" aria-label="Send message"><Send size={18} /></Button></form>}</section></div>}{current && <ConversationTools guidance={current} user={user} act={act} />}</>;
}
