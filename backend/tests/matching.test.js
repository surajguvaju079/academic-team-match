import test from 'node:test';
import assert from 'node:assert/strict';
import { projectFit, coverage, complementarity, eligibility } from '../matching.js';
const requirements = {
  skills: [{
    name: 'React',
    level: 3
  }, {
    name: 'Node.js',
    level: 3
  }],
  courses: ['Web Development'],
  roles: ['Designer', 'Backend developer'],
  availability: ['Mon afternoon'],
  minSize: 2,
  maxSize: 3
};
const designer = {
  skills: [{
    name: 'React',
    level: 3
  }],
  courses: ['Web Development'],
  roles: ['Designer'],
  interests: ['Education'],
  availability: ['Mon afternoon']
};
const backend = {
  skills: [{
    name: 'Node.js',
    level: 4
  }],
  courses: ['Web Development'],
  roles: ['Backend developer'],
  interests: ['Education'],
  availability: ['Mon afternoon']
};
const project = {
  category: 'Education',
  requirements
};
test('academic prerequisites and account status are hard constraints', () => {
  assert.equal(eligibility(designer, requirements).eligible, true);
  assert.equal(eligibility({
    ...designer,
    courses: []
  }, requirements).eligible, false);
  assert.equal(eligibility(designer, requirements, 'suspended').eligible, false);
  assert.equal(projectFit({
    ...designer,
    courses: []
  }, project).eligible, false);
});
test('empty profiles are unknown and receive no hidden points', () => {
  const fit = projectFit({}, project);
  assert.equal(fit.score, 0);
  assert.equal(fit.unknown.length, 5);
});
test('fit scores expose weighted contributions', () => {
  const fit = projectFit(designer, project);
  assert.deepEqual(fit.components, {
    skills: 50,
    academics: 100,
    interests: 100,
    availability: 100,
    roles: 50
  });
  assert.equal(fit.score, 75);
});
test('threshold coverage differs from weighted coverage for weak skills', () => {
  const result = coverage([{
    skills: [{
      name: 'React',
      level: 2
    }],
    availability: []
  }], requirements);
  assert.equal(result.threshold, 0);
  assert.equal(result.weighted, 33);
  assert.equal(result.skills[0].covered, false);
  assert.ok(result.actions.some(x => x.includes('React')));
});
test('complementary candidates outrank duplicate strengths', () => {
  const gain = complementarity(backend, [designer], project);
  const duplicate = complementarity(designer, [designer], project);
  assert.ok(gain.score > duplicate.score);
  assert.deepEqual(gain.addedSkills, ['Node.js']);
  assert.deepEqual(gain.addedRoles, ['Backend developer']);
  assert.equal(gain.coverageGain, 50);
  assert.deepEqual(coverage([designer, backend], requirements).sharedAvailability, ['Mon afternoon']);
});
test('availability requires every member to share the same slot', () => {
  const report = coverage([designer, backend, {
    ...backend,
    availability: ['Tue morning']
  }], requirements);
  assert.deepEqual(report.sharedAvailability, []);
  assert.ok(report.actions.some(a => a.includes('meeting time')));
});
