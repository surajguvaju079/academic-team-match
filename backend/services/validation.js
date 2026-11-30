import { randomUUID } from 'node:crypto';
export const now = () => new Date().toISOString();
export const id = () => randomUUID();
export const fail = (status, message, fields = {}) => {
  throw Object.assign(new Error(message), {
    status, fields
  });
};
export const text = (value, label, max = 2000, min = 1) => {
  if (typeof value !== 'string' || value.trim().length < min || value.length > max) fail(400, `${label} must contain ${min}–${max} characters.`);
  return value.trim();
};
export const list = (value, label, max = 30) => {
  if (!Array.isArray(value) || value.length > max || value.some(x => typeof x !== 'string' || !x.trim() || x.length > 120)) fail(400, `Invalid ${label}.`);
  return [...new Set(value.map(x => x.trim()))];
};
export const integer = (value, min, max, label) => {
  if (!Number.isInteger(value) || value < min || value > max) fail(400, `${label} must be an integer from ${min} to ${max}.`);
  return value;
};
export function validateProfile(p) {
  if (!p || !Array.isArray(p.skills) || p.skills.length > 30) fail(400, 'Provide up to 30 skills.');
  const skills = p.skills.map(s => {
    if (!s || typeof s !== 'object') fail(400, 'Invalid skill.');
    return {
      name: text(s.name, 'Skill', 80),
      level: integer(s.level, 1, 5, 'Skill level'),
      evidence: text(s.evidence || '', 'Evidence', 500, 0)
    };
  });
  if (new Set(skills.map(s => s.name.toLowerCase())).size !== skills.length) fail(400, 'Each skill must be unique.');
  return {
    weeklyHours: integer(p.weeklyHours ?? 10, 1, 40, 'Weekly capacity'),
    enrolledCourses: list(p.enrolledCourses || [], 'enrolled courses'),
    headline: text(p.headline || '', 'Headline', 160, 0),
    bio: text(p.bio || '', 'Bio', 2000, 0),
    skills,
    courses: list(p.courses, 'courses'),
    interests: list(p.interests, 'interests'),
    roles: list(p.roles, 'roles'),
    availability: list(p.availability, 'availability'),
    expertise: list(p.expertise || [], 'expertise'),
    goals: text(p.goals || '', 'Learning goals', 1000, 0)
  };
}
export function validateRequirements(r) {
  if (!r || !Array.isArray(r.skills) || !r.skills.length || r.skills.length > 30) fail(400, 'Add 1–30 required skills.');
  const minSize = integer(r.minSize, 2, 12, 'Minimum team size');
  const skills = r.skills.map(s => {
    if (!s || typeof s !== 'object') fail(400, 'Invalid required skill.');
    return {
      name: text(s.name, 'Skill', 80),
      level: integer(s.level, 1, 5, 'Skill level')
    };
  });
  if (new Set(skills.map(s => s.name.toLowerCase())).size !== skills.length) fail(400, 'Required skills must be unique.');
  return {
    optionalSkills: Array.isArray(r.optionalSkills) ? r.optionalSkills.map(s => ({
      name: text(s.name, 'Optional skill', 80),
      level: integer(s.level, 1, 5, 'Level')
    })) : [],
    skills,
    courses: list(r.courses, 'prerequisites'),
    roles: list(r.roles, 'roles'),
    availability: list(r.availability, 'availability'),
    minSize,
    maxSize: integer(r.maxSize, minSize, 12, 'Maximum team size'),
    hours: integer(r.hours, 1, 40, 'Weekly hours'),
    duration: text(r.duration, 'Duration', 80),
    milestones: list(r.milestones, 'milestones', 12)
  };
}
