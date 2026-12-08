import { useState } from 'react';
import { MessageSquare, Plus } from 'lucide-react';
import { Heading, Badge, Empty, Button, Select, subjectOptions, studentOptions, fullDate } from './ui.jsx';
export function Feedback({
  user,
  data,
  form
}) {
  const [subjectId, setSubject] = useState('');
  const staff = ['admin', 'teacher'].includes(user.role);
  const rows = data.feedback.filter(f => !subjectId || f.subject_id === subjectId);
  return <><Heading eyebrow="CLEAR FEEDBACK. CONFIDENT NEXT STEPS." title={staff ? 'A few words can make a difference.' : 'See what’s going well. Know what’s next.'} description={staff ? 'Share constructive, student-specific feedback with the learner and their linked guardians.' : 'Personal feedback from the people supporting this learning journey.'} action={staff && <Button variant="primary" onClick={() => form('Write student feedback', [{
      name: 'subjectId',
      label: 'Subject',
      options: subjectOptions(data)
    }, {
      name: 'studentId',
      label: 'Student',
      options: studentOptions(data)
    }, {
      name: 'category',
      label: 'Feedback type',
      options: [{
        id: 'achievement',
        name: 'Achievement'
      }, {
        id: 'improvement',
        name: 'Next step for improvement'
      }, {
        id: 'general',
        name: 'General feedback'
      }]
    }, {
      name: 'body',
      label: 'Your feedback',
      type: 'textarea',
      maxLength: 5000
    }], '/feedback')}><Plus size={17} />Write feedback</Button>} /><div className="s-filter-row"><Select label="Filter by subject" value={subjectId} onChange={setSubject} options={subjectOptions(data)} empty="All subjects" /></div><div className="s-feedback-grid">{rows.map(f => <article className="s-panel s-feedback-card" key={f.id}><div className="s-section-head"><span className={`s-icon ${f.category === 'achievement' ? 'mint' : 'lavender'}`}><MessageSquare size={23} /></span><Badge tone={f.category === 'achievement' ? 'green' : f.category === 'improvement' ? 'amber' : 'purple'}>{f.category}</Badge></div>{staff && <h2>{f.student_name}</h2>}<span className="s-eyebrow">{f.subject_name}</span><p className="s-preserve">{f.body}</p><footer><strong>{f.author_name}</strong><small>{fullDate(f.created_at)}</small></footer></article>)}</div>{!rows.length && <Empty title="Every learner has a story">Teacher feedback will appear here as that story develops.</Empty>}</>;
}
