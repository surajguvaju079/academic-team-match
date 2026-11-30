export const DEFAULT_WEIGHTS = {
  skills: 0.4,
  academics: 0.15,
  interests: 0.2,
  availability: 0.15,
  roles: 0.1
};
const unique = values => [...new Set(values)];
const overlap = (a = [], b = []) => a.filter(x => b.some(y => y.toLowerCase() === x.toLowerCase()));
export function eligibility(profile, requirements, status = 'active') {
  const reasons = [];
  if (status !== 'active') reasons.push('Account must be verified and active.');
  const missing = (requirements.courses || []).filter(c => !overlap([c], profile.courses).length);
  if (missing.length) reasons.push(`Complete prerequisite: ${missing.join(', ')}.`);
  return {
    eligible: !reasons.length,
    reasons
  };
}
export function coverage(profiles, requirements) {
  const skills = (requirements.skills || []).map(req => {
    const level = Math.max(0, ...profiles.map(p => p.skills?.find(s => s.name.toLowerCase() === req.name.toLowerCase())?.level || 0));
    return {
      ...req,
      actual: level,
      covered: level >= req.level
    };
  });
  const roles = (requirements.roles || []).map(name => ({
    name,
    covered: profiles.some(p => overlap([name], p.roles).length)
  }));
  const sharedAvailability = profiles.length ? profiles.reduce((a, p) => overlap(a, p.availability || []), profiles[0].availability || []) : [];
  return {
    skills,
    roles,
    threshold: skills.length ? Math.round(skills.filter(s => s.covered).length / skills.length * 100) : 100,
    weighted: skills.length ? Math.round(skills.reduce((n, s) => n + Math.min(s.actual / s.level, 1), 0) / skills.length * 100) : 100,
    sharedAvailability,
    actions: [...skills.filter(s => !s.covered).map(s => `Invite a teammate with ${s.name} at level ${s.level}, or request guidance to build this skill.`), ...roles.filter(r => !r.covered).map(r => `Find a teammate interested in the ${r.name} role.`), ...(profiles.length && !sharedAvailability.length ? ['Agree a common meeting time; no shared availability is recorded.'] : [])]
  };
}
export function projectFit(profile, project, status = 'active', weights = DEFAULT_WEIGHTS) {
  const req = project.requirements;
  const check = eligibility(profile, req, status);
  const report = coverage([profile], req);
  const percent = (a, b) => b.length ? Math.round(overlap(a, b).length / b.length * 100) : null;
  const components = {
    skills: profile.skills?.length && req.skills?.length ? report.weighted : null,
    academics: profile.courses?.length && req.courses?.length ? percent(profile.courses, req.courses) : null,
    interests: profile.interests?.length ? percent(profile.interests, [project.category]) : null,
    availability: profile.availability?.length && req.availability?.length ? percent(profile.availability, req.availability) : null,
    roles: profile.roles?.length && req.roles?.length ? percent(profile.roles, req.roles) : null
  };
  // Missing data adds no points. We do not renormalize, which would inflate incomplete profiles.
  if (components.availability !== null && profile.weeklyHours && req.hours) components.availability = Math.min(components.availability, Math.round(Math.min(profile.weeklyHours / req.hours, 1) * 100));
  const score = Math.round(Object.entries(components).reduce((n, [key, value]) => n + (value ?? 0) * weights[key], 0));
  return {
    ...check,
    score,
    components,
    weights,
    coverage: report,
    effort: {
      required: req.hours || null,
      available: profile.weeklyHours || null,
      compatible: profile.weeklyHours ? profile.weeklyHours >= req.hours : null
    },
    unknown: Object.keys(components).filter(k => components[k] === null),
    reasons: [...check.reasons, ...report.skills.filter(s => s.covered).map(s => `Your ${s.name} meets the required level ${s.level}.`), ...(components.interests ? [`Matches your interest in ${project.category}.`] : [])]
  };
}
export function complementarity(candidate, members, project) {
  const before = coverage(members, project.requirements);
  const after = coverage([...members, candidate], project.requirements);
  const addedSkills = after.skills.filter((s, i) => s.covered && !before.skills[i].covered).map(s => s.name);
  const addedRoles = after.roles.filter((s, i) => s.covered && !before.roles[i].covered).map(s => s.name);
  return {
    score: Math.round((after.weighted - before.weighted) * 0.7 + addedRoles.length / Math.max(1, after.roles.length) * 20 + (after.sharedAvailability.length ? 10 : 0)),
    addedSkills,
    addedRoles,
    sharedAvailability: after.sharedAvailability,
    coverageGain: after.threshold - before.threshold
  };
}
