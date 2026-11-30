import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../app.js';
import { database } from '../db.js';
async function setup(t) {
  const db = await database({
    file: ':memory:',
    url: null
  });
  const {
    app
  } = await createApp({
    db
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await db.close();
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const request = async (path, {
    cookie,
    method = 'GET',
    body,
    origin
  } = {}) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(cookie ? {
          cookie
        } : {}),
        ...(origin ? {
          origin
        } : {})
      },
      ...(body !== undefined ? {
        body: JSON.stringify(body)
      } : {})
    });
    return {
      status: res.status,
      body: await res.json(),
      cookie: res.headers.get('set-cookie')?.split(';')[0]
    };
  };
  const login = async key => {
    const result = await request('/auth/login', {
      method: 'POST',
      body: {
        email: `${key}@demo.teammatch.test`,
        password: 'TeamMatch2026!'
      }
    });
    assert.equal(result.status, 200);
    return result.cookie;
  };
  return {
    request,
    login,
    db
  };
}
test('authentication, role checks, validation, and contact privacy', async t => {
  const {
    request,
    login
  } = await setup(t);
  assert.equal((await request('/projects')).status, 401);
  assert.equal((await request('/auth/login', {
    method: 'POST',
    body: {
      email: 'tanisha@demo.teammatch.test',
      password: 'incorrect'
    }
  })).status, 401);
  const student = await login('tanisha');
  assert.equal((await request('/admin/users', {
    cookie: student
  })).status, 403);
  assert.equal((await request('/projects', {
    cookie: student,
    method: 'POST',
    body: {}
  })).status, 403);
  assert.equal((await request('/profile', {
    cookie: student,
    method: 'PUT',
    body: {
      skills: [null]
    }
  })).status, 400);
  assert.equal((await request('/profile', {
    cookie: student,
    method: 'PUT',
    body: []
  })).status, 400);
  assert.equal((await request('/auth/logout', {
    cookie: student,
    method: 'POST',
    body: {},
    origin: 'https://untrusted.example'
  })).status, 403);
  const teachers = await request('/teachers', {
    cookie: student
  });
  assert.ok(teachers.body.every(u => !u.email && !u.password));
  const bad = await request('/auth/register', {
    method: 'POST',
    body: {
      name: 'New Student',
      email: 'invalid',
      password: 'LongPassword123'
    }
  });
  assert.equal(bad.status, 400);
  const registered = await request('/auth/register', {
    method: 'POST',
    body: {
      name: 'New Student',
      email: 'new@example.test',
      password: 'LongPassword123',
      role: 'admin'
    }
  });
  assert.equal(registered.status, 201);
  assert.equal(registered.body.user.role, 'student');
  assert.ok(registered.cookie);
  assert.equal((await request('/auth/logout', {
    cookie: student,
    method: 'POST',
    body: {}
  })).status, 200);
  assert.equal((await request('/auth/me', {
    cookie: student
  })).status, 401);
});
test('end-to-end team creation, complementary invitations, review and milestones', async t => {
  const {
    request,
    login
  } = await setup(t);
  const student = await login('tanisha'),
    aarav = await login('aarav'),
    priya = await login('priya'),
    teacher = await login('maya'),
    otherTeacher = await login('arjun');
  const send = (path, body, cookie = student, method = 'POST') => request(path, {
    method,
    body,
    cookie
  });
  assert.equal((await send('/teams', {
    projectId: 'project-health',
    name: 'Ineligible'
  })).status, 400);
  const created = await send('/teams', {
    projectId: 'project-learn',
    name: 'Learning Collective'
  });
  assert.equal(created.status, 201);
  const teamId = created.body.id;
  assert.equal((await send('/teams', {
    projectId: 'project-green',
    name: 'Second team'
  })).status, 409);
  assert.equal((await send(`/teams/${teamId}/submit`, {})).status, 400);
  assert.equal((await request(`/teams/${teamId}/candidates`, {
    cookie: aarav
  })).status, 403);
  const candidates = await request(`/teams/${teamId}/candidates`, {
    cookie: student
  });
  assert.ok(candidates.body.find(c => c.id === 'student-aarav').complementarity.addedSkills.includes('Node.js'));
  assert.ok(candidates.body.every(c => !c.email));
  for (const userId of ['student-aarav', 'student-priya']) assert.equal((await send(`/teams/${teamId}/invitations`, {
    userId
  })).status, 201);
  assert.equal((await send(`/teams/${teamId}/invitations`, {
    userId: 'student-aarav'
  })).status, 409);
  for (const cookie of [aarav, priya]) {
    const inv = (await request('/invitations', {
      cookie
    })).body[0];
    assert.equal((await send(`/invitations/${inv.id}/respond`, {
      action: 'accepted'
    }, teacher)).status, 403);
    assert.equal((await send(`/invitations/${inv.id}/respond`, {
      action: 'accepted'
    }, cookie)).status, 200);
    assert.equal((await send(`/invitations/${inv.id}/respond`, {
      action: 'accepted'
    }, cookie)).status, 409);
  }
  let team = (await request('/teams', {
    cookie: student
  })).body[0];
  assert.equal(team.members.length, 3);
  assert.equal(team.coverage.threshold, 100);
  assert.equal((await send(`/teams/${teamId}/submit`, {})).status, 200);
  assert.equal((await send(`/teams/${teamId}/leave`, {}, aarav)).status, 409);
  assert.equal((await send(`/teams/${teamId}/review`, {
    decision: 'approved'
  }, otherTeacher)).status, 403);
  assert.equal((await send(`/teams/${teamId}/review`, {
    decision: 'changes_requested',
    feedback: 'Clarify the testing role.'
  }, teacher)).status, 200);
  assert.equal((await send(`/teams/${teamId}/submit`, {})).status, 200);
  assert.equal((await send(`/teams/${teamId}/review`, {
    decision: 'approved',
    feedback: 'A well-balanced team.'
  }, teacher)).status, 200);
  team = (await request('/teams', {
    cookie: student
  })).body[0];
  assert.equal(team.status, 'approved');
  assert.equal(team.milestones.length, 4);
  assert.equal((await send(`/teams/${teamId}/review`, {
    decision: 'approved'
  }, teacher)).status, 409);
  assert.equal((await send(`/milestones/${team.milestones[0].id}`, {
    status: 'completed',
    note: 'Discovery interviews finished.'
  }, aarav, 'PUT')).status, 200);
  assert.equal((await request('/teams', {
    cookie: student
  })).body[0].milestones[0].status, 'completed');
});
test('capacity and single-team membership hold for simultaneous accepts', async t => {
  const {
    request,
    login,
    db
  } = await setup(t);
  const student = await login('tanisha'),
    aarav = await login('aarav'),
    priya = await login('priya');
  const created = await request('/teams', {
    cookie: student,
    method: 'POST',
    body: {
      projectId: 'project-local',
      name: 'Small team'
    }
  });
  const teamId = created.body.id;
  const row = (await db.query('SELECT requirements FROM projects WHERE id=?', ['project-local']))[0];
  const req = JSON.parse(row.requirements);
  req.maxSize = 2;
  await db.query('UPDATE projects SET requirements=? WHERE id=?', [JSON.stringify(req), 'project-local']);
  for (const userId of ['student-aarav', 'student-priya']) assert.equal((await request(`/teams/${teamId}/invitations`, {
    cookie: student,
    method: 'POST',
    body: {
      userId
    }
  })).status, 201);
  const invA = (await request('/invitations', {
    cookie: aarav
  })).body[0];
  const invP = (await request('/invitations', {
    cookie: priya
  })).body[0];
  const responses = await Promise.all([[aarav, invA], [priya, invP]].map(([cookie, inv]) => request(`/invitations/${inv.id}/respond`, {
    cookie,
    method: 'POST',
    body: {
      action: 'accepted'
    }
  })));
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 409]);
  assert.equal((await request('/teams', {
    cookie: student
  })).body[0].members.length, 2);
});
test('guidance consent, private messages, meetings, and account moderation', async t => {
  const {
    request,
    login
  } = await setup(t);
  const student = await login('tanisha'),
    teacher = await login('maya'),
    other = await login('aarav'),
    admin = await login('admin');
  const send = (path, body, cookie = student, method = 'POST') => request(path, {
    cookie,
    method,
    body
  });
  assert.equal((await send('/guidance', {
    teacherId: 'teacher-maya',
    topic: 'Accessible learning',
    body: 'Could you review our first prototype?'
  })).status, 201);
  let g = (await request('/guidance', {
    cookie: student
  })).body[0];
  assert.equal(g.contact, undefined);
  assert.equal((await send(`/guidance/${g.id}/messages`, {
    body: 'Hello'
  })).status, 403);
  assert.equal((await send(`/guidance/${g.id}/messages`, {
    body: 'I am an outsider'
  }, other)).status, 403);
  assert.equal((await send(`/guidance/${g.id}/respond`, {
    action: 'accepted'
  }, teacher)).status, 200);
  g = (await request('/guidance', {
    cookie: student
  })).body[0];
  assert.equal(g.contact.email, 'maya@demo.teammatch.test');
  assert.equal((await send(`/guidance/${g.id}/messages`, {
    body: 'Thank you for your time.'
  })).status, 201);
  assert.equal((await request('/guidance', {
    cookie: teacher
  })).body[0].messages[0].body, 'Thank you for your time.');
  const startsAt = new Date(Date.now() + 86400000).toISOString();
  assert.equal((await send(`/guidance/${g.id}/meetings`, {
    startsAt,
    duration: 30
  })).status, 201);
  const meeting = (await request('/guidance', {
    cookie: teacher
  })).body[0].meetings[0];
  assert.equal((await send(`/meetings/${meeting.id}/respond`, {
    action: 'accepted'
  })).status, 409);
  assert.equal((await send(`/meetings/${meeting.id}/respond`, {
    action: 'accepted'
  }, teacher)).status, 200);
  assert.equal((await send('/admin/users/student-tanisha', {
    role: 'student',
    status: 'suspended'
  }, admin, 'PUT')).status, 200);
  assert.equal((await request('/auth/me', {
    cookie: student
  })).status, 401);
  const audit = (await request('/admin/audit', {
    cookie: admin
  })).body;
  assert.ok(audit.some(a => a.action === 'user.moderated'));
});
test('teacher project ownership, requirement locking, notification isolation, and invitation withdrawal', async t => {
  const { request, login } = await setup(t);
  const teacher = await login('maya'), otherTeacher = await login('arjun');
  const student = await login('tanisha'), candidate = await login('aarav');
  const project = {
    title: 'Peer support studio', description: 'Build a peer support prototype.', category: 'Education', status: 'open',
    requirements: { skills: [{ name: 'React', level: 3 }], courses: ['Web Development'], roles: ['Designer'], availability: ['Mon afternoon'], minSize: 2, maxSize: 3, hours: 6, duration: '10 weeks', milestones: ['Research', 'Prototype'] }
  };
  const create = await request('/projects', { cookie: teacher, method: 'POST', body: project });
  assert.equal(create.status, 201);
  const projectId = create.body.id;
  assert.equal((await request(`/projects/${projectId}`, { cookie: otherTeacher, method: 'PUT', body: project })).status, 403);
  assert.equal((await request(`/projects/${projectId}`, { cookie: teacher, method: 'PUT', body: { ...project, title: 'Peer support, together' } })).status, 200);
  const team = await request('/teams', { cookie: student, method: 'POST', body: { projectId, name: 'Support circle' } });
  assert.equal(team.status, 201);
  assert.equal((await request(`/projects/${projectId}`, { cookie: teacher, method: 'PUT', body: project })).status, 409);
  assert.equal((await request(`/teams/${team.body.id}/invitations`, { cookie: student, method: 'POST', body: { userId: 'student-aarav' } })).status, 201);
  const inv = (await request('/invitations', { cookie: candidate })).body[0];
  assert.equal((await request(`/invitations/${inv.id}/withdraw`, { cookie: student, method: 'POST', body: {} })).status, 200);
  assert.equal((await request(`/invitations/${inv.id}/respond`, { cookie: candidate, method: 'POST', body: { action: 'accepted' } })).status, 409);
  await request('/notifications/read', { cookie: student, method: 'POST', body: {} });
  assert.ok((await request('/notifications', { cookie: student })).body.every(n => n.seen === 1));
  assert.ok((await request('/notifications', { cookie: candidate })).body.some(n => n.seen === 0));
});
