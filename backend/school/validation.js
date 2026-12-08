import { fail, text } from '../services/validation.js';
export const schoolTimezone = process.env.SCHOOL_TIMEZONE || 'Asia/Kathmandu';
export function today() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en', {
    timeZone: schoolTimezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date()).map(p => [p.type, p.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
export function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(new Date(value).getTime()) || new Date(value).toISOString().slice(0, 10) !== value) fail(400, 'Enter a valid calendar date.');
  return value;
}
export function timestamp(value) {
  if (typeof value !== 'string' || !Number.isFinite(new Date(value).getTime())) fail(400, 'Enter a valid date and time.');
  return new Date(value).toISOString();
}
export function link(value) {
  if (!value) return '';
  const v = text(value, 'Link', 2000);
  let u;
  try {
    u = new URL(v);
  } catch {
    fail(400, 'Enter a valid HTTPS or HTTP link.');
  }
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) fail(400, 'Only HTTP and HTTPS links without credentials are allowed.');
  return u.toString();
}
export function score(value, max) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > max) fail(400, `Score must be between 0 and ${max}.`);
  return value;
}
export const grade = percent => percent >= 90 ? 'A+' : percent >= 80 ? 'A' : percent >= 70 ? 'B+' : percent >= 60 ? 'B' : percent >= 50 ? 'C' : percent >= 40 ? 'D' : 'F';
