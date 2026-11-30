import React, { useState } from 'react';
import { api, Field, Button } from '../components/ui.jsx';
export function TeacherMilestones({
  team,
  user,
  refresh,
  flash
}) {
  const [error, setError] = useState('');
  if (team.project.teacher_id !== user.id || !team.milestones.length) return null;
  return <section className="panel"><h2>Milestone schedule</h2>{error && <p role="alert" className="form-error">{error}</p>}{team.milestones.map(m => <form className="management-row" key={m.id} onSubmit={async e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.currentTarget));
      try {
        await api(`/milestones/${m.id}/schedule`, {
          method: 'PUT',
          body: {
            title: data.title,
            dueAt: new Date(data.dueAt + 'T12:00:00').toISOString()
          }
        });
        await refresh();
        flash('Milestone schedule saved.');
      } catch (e) {
        setError(e.message);
      }
    }}><Field label="Milestone title"><input name="title" required maxLength={160} defaultValue={m.title} /></Field><Field label="Due date"><input type="date" required name="dueAt" defaultValue={m.due_at.slice(0, 10)} /></Field><Button>Save deadline</Button></form>)}</section>;
}
export function TeamRoleAssignments({
  team,
  user,
  refresh,
  flash
}) {
  const [roles, setRoles] = useState({}),
    [error, setError] = useState('');
  React.useEffect(() => {
    api(`/teams/${team.id}/roles`).then(rows => setRoles(Object.fromEntries(rows.map(r => [r.user_id, r.role_name])))).catch(e => setError(e.message));
  }, [team.id]);
  return <section className="panel"><h2>Project responsibilities</h2>{error && <p role="alert">{error}</p>}{team.members.map(m => <div className="management-row" key={m.id}><strong>{m.name}</strong>{team.leader_id === user.id ? <select aria-label={`Assigned role for ${m.name}`} value={roles[m.id] || ''} onChange={async e => {
        const role = e.target.value;
        try {
          await api(`/teams/${team.id}/roles`, {
            method: 'PUT',
            body: {
              userId: m.id,
              role
            }
          });
          setRoles(r => ({
            ...r,
            [m.id]: role
          }));
          flash('Responsibility updated.');
        } catch (e) {
          setError(e.message);
        }
      }}><option value="">Choose a responsibility</option>{team.project.requirements.roles.map(r => <option key={r}>{r}</option>)}</select> : <span>{roles[m.id] || 'Not assigned yet'}</span>}</div>)}</section>;
}
