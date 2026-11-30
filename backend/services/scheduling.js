import { fail } from './validation.js';
export async function checkMeetingConflict(db, g, startsAt, duration, exclude = '') {
  const start = new Date(startsAt).getTime(),
    end = start + duration * 60000;
  const rows = await db.query("SELECT m.* FROM meetings m JOIN guidance g ON g.id=m.guidance_id WHERE m.status='accepted' AND m.id<>? AND (g.student_id IN (?,?) OR g.teacher_id IN (?,?))", [exclude, g.student_id, g.teacher_id, g.student_id, g.teacher_id]);
  if (rows.some(m => new Date(m.starts_at).getTime() < end && new Date(m.starts_at).getTime() + m.duration * 60000 > start)) fail(409, 'This time conflicts with an accepted meeting for one of the participants.');
}
