import { Plus, Video, Clock3, MapPin } from 'lucide-react';
import { Heading, Button, Empty, subjectOptions, classNameFor } from './ui.jsx';
const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export function Routine({
  user,
  data,
  form
}) {
  const staff = ['admin', 'teacher'].includes(user.role);
  return <><Heading eyebrow="MAKE SPACE FOR A GOOD SCHOOL WEEK" title="A rhythm for learning." description={`Your recurring class timetable. Lesson times follow ${data.timezone}.`} action={staff && <Button variant="primary" onClick={() => form('Schedule a lesson', [{
      name: 'subjectId',
      label: 'Subject and class',
      options: subjectOptions(data)
    }, {
      name: 'weekday',
      label: 'Day',
      type: 'number',
      options: days.map((d, i) => ({
        id: i + 1,
        name: d
      }))
    }, {
      name: 'startTime',
      label: 'Starts at',
      type: 'time'
    }, {
      name: 'endTime',
      label: 'Ends at',
      type: 'time'
    }, {
      name: 'room',
      label: 'Room',
      required: false
    }, {
      name: 'meetingUrl',
      label: 'Live classroom link (optional)',
      type: 'url',
      required: false,
      hint: 'An existing Google Meet, Teams, Zoom, or other HTTPS meeting link.'
    }], '/schedule')}><Plus size={17} />Add lesson</Button>} /><div className="s-notice"><Video size={20} /><p>Live classrooms use teacher-provided meeting links. Joining opens the meeting service in a new tab; video is hosted by that service.</p></div>{data.schedule.length ? <div className="s-week-grid">{days.map((day, index) => {
        const slots = data.schedule.filter(s => s.weekday === index + 1);
        return <section className="s-day-column" key={day}><header><span>{day.slice(0, 3)}</span><small>{slots.length} lesson{slots.length !== 1 ? 's' : ''}</small></header>{slots.map((s, i) => <article className={`s-routine-card tone-${i % 4}`} key={s.id}><span><Clock3 size={14} />{s.start_time}–{s.end_time}</span><h3>{s.subject_name}</h3><p>{classNameFor(data, s.class_id)}</p><small>{s.teacher_name}</small><span><MapPin size={14} />{s.room || 'Room to be confirmed'}</span>{s.meeting_url && <a className="s-button" href={s.meeting_url} target="_blank" rel="noopener noreferrer"><Video size={15} />Join classroom</a>}{staff && <button className="s-text-button" onClick={() => form('Remove this lesson?', [], `/schedule/${s.id}`, {}, 'DELETE', `${s.subject_name} on ${day}, ${s.start_time}–${s.end_time}.`)}>Remove lesson</button>}</article>)}{!slots.length && <p className="s-free-day">No lessons scheduled</p>}</section>;
      })}</div> : <Empty title="Your weekly rhythm starts here">An administrator or assigned teacher can add the first lesson.</Empty>}</>;
}
