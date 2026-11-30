import { hashPassword } from './security.js';
export async function seed(db) {
  if ((await db.query('SELECT id FROM users LIMIT 1')).length) return;
  const password = hashPassword('TeamMatch2026!');
  const now = new Date().toISOString();
  const profiles = [['student-tanisha', 'Tanisha Thapa', 'tanisha@demo.teammatch.test', 'student', {
    headline: 'Computer Science · Year 3',
    bio: 'Building thoughtful digital experiences. Interested in technology that makes education more accessible.',
    skills: [{
      name: 'React',
      level: 3,
      evidence: 'Portfolio web application'
    }, {
      name: 'UI/UX Design',
      level: 4,
      evidence: 'Student design portfolio'
    }, {
      name: 'JavaScript',
      level: 3,
      evidence: 'Web development coursework'
    }],
    courses: ['Web Development', 'Database Systems'],
    interests: ['Education', 'Sustainability'],
    roles: ['Designer', 'Frontend developer'],
    availability: ['Mon afternoon', 'Wed afternoon', 'Fri morning'],
    goals: 'Learn to ship a full-stack product.',
    year: 'Year 3'
  }], ['student-aarav', 'Aarav Sharma', 'aarav@demo.teammatch.test', 'student', {
    headline: 'Computer Science · Year 3',
    bio: 'Backend developer who enjoys clean APIs and reliable data models.',
    skills: [{
      name: 'Node.js',
      level: 4,
      evidence: 'REST API coursework'
    }, {
      name: 'MySQL',
      level: 4,
      evidence: 'Database project'
    }],
    courses: ['Web Development', 'Database Systems'],
    interests: ['Education', 'Health'],
    roles: ['Backend developer'],
    availability: ['Mon afternoon', 'Wed afternoon'],
    goals: 'Build useful tools with a great team.'
  }], ['student-priya', 'Priya Patel', 'priya@demo.teammatch.test', 'student', {
    headline: 'Computing · Year 3',
    bio: 'Curious researcher with a passion for inclusive design and testing.',
    skills: [{
      name: 'Research',
      level: 4,
      evidence: 'Usability research report'
    }, {
      name: 'UI/UX Design',
      level: 3,
      evidence: 'Figma prototype'
    }, {
      name: 'Testing',
      level: 3,
      evidence: 'Software testing module'
    }],
    courses: ['Web Development', 'Database Systems'],
    interests: ['Education', 'Community'],
    roles: ['Researcher', 'Tester'],
    availability: ['Mon afternoon', 'Fri morning'],
    goals: 'Make research part of every product decision.'
  }], ['student-rohan', 'Rohan Gurung', 'rohan@demo.teammatch.test', 'student', {
    headline: 'Data Science · Year 3',
    bio: 'Exploring machine learning for practical, everyday problems.',
    skills: [{
      name: 'Python',
      level: 4,
      evidence: 'Data analysis notebook'
    }, {
      name: 'Machine Learning',
      level: 3,
      evidence: 'Classification project'
    }, {
      name: 'Research',
      level: 3,
      evidence: 'Research methods coursework'
    }],
    courses: ['Database Systems', 'Machine Learning'],
    interests: ['Health', 'Sustainability'],
    roles: ['Data scientist'],
    availability: ['Tue morning', 'Wed afternoon'],
    goals: 'Apply responsible machine learning.'
  }], ['teacher-maya', 'Dr. Maya Shrestha', 'maya@demo.teammatch.test', 'teacher', {
    headline: 'Senior Lecturer · Software Engineering',
    bio: 'Helping students turn ambitious ideas into useful, well-crafted software.',
    skills: [],
    courses: [],
    interests: ['Education', 'Community'],
    expertise: ['Web development', 'UI/UX Design', 'Software architecture'],
    roles: [],
    availability: ['Mon afternoon', 'Wed afternoon'],
    goals: ''
  }], ['teacher-arjun', 'Dr. Arjun Rai', 'arjun@demo.teammatch.test', 'teacher', {
    headline: 'Lecturer · Data Science & AI',
    bio: 'Researching responsible AI, data-driven health, and sustainable systems.',
    skills: [],
    courses: [],
    interests: ['Health', 'Sustainability'],
    expertise: ['Machine Learning', 'Python', 'Research'],
    roles: [],
    availability: ['Tue morning', 'Wed afternoon'],
    goals: ''
  }], ['admin', 'Alex Morgan', 'admin@demo.teammatch.test', 'admin', {
    headline: 'Academic coordinator',
    bio: '',
    skills: [],
    courses: [],
    interests: [],
    roles: [],
    availability: []
  }]];
  await db.transaction(async q => {
    for (const [id, name, email, role, profile] of profiles) await q('INSERT INTO users (id,name,email,password,role,status,profile,created_at) VALUES (?,?,?,?,?,?,?,?)', [id, name, email, password, role, 'active', JSON.stringify(profile), now]);
    const projects = [['project-learn', 'teacher-maya', 'Learning without limits', 'An accessible learning platform that connects students with peer tutors, shared resources, and the support they need to thrive. Research the learning journey, build an intuitive interface, and create a reliable backend.', 'Education', {
      skills: [{
        name: 'React',
        level: 3
      }, {
        name: 'UI/UX Design',
        level: 3
      }, {
        name: 'Node.js',
        level: 3
      }, {
        name: 'MySQL',
        level: 3
      }, {
        name: 'Research',
        level: 3
      }],
      courses: ['Web Development', 'Database Systems'],
      roles: ['Frontend developer', 'Designer', 'Backend developer', 'Researcher'],
      availability: ['Mon afternoon', 'Wed afternoon'],
      minSize: 3,
      maxSize: 5,
      hours: 8,
      duration: '12 weeks',
      milestones: ['Research & discovery', 'Prototype review', 'Working application', 'Final evaluation']
    }], ['project-green', 'teacher-arjun', 'A greener campus, together', 'Help our campus understand its environmental footprint. Design a dashboard for tracking energy, waste, and everyday sustainable choices with clear, actionable insights.', 'Sustainability', {
      skills: [{
        name: 'React',
        level: 3
      }, {
        name: 'UI/UX Design',
        level: 3
      }, {
        name: 'Python',
        level: 3
      }, {
        name: 'Research',
        level: 2
      }],
      courses: ['Database Systems'],
      roles: ['Frontend developer', 'Data scientist', 'Researcher'],
      availability: ['Wed afternoon', 'Fri morning'],
      minSize: 3,
      maxSize: 4,
      hours: 6,
      duration: '10 weeks',
      milestones: ['Campus research', 'Data prototype', 'Dashboard launch']
    }], ['project-health', 'teacher-arjun', 'Small signals. Better health.', 'Explore how explainable machine learning can help people understand health patterns using synthetic data. Build a responsible, accessible prototype with a clear account of its limitations.', 'Health', {
      skills: [{
        name: 'Python',
        level: 4
      }, {
        name: 'Machine Learning',
        level: 3
      }, {
        name: 'UI/UX Design',
        level: 3
      }],
      courses: ['Machine Learning'],
      roles: ['Data scientist', 'Designer', 'Researcher'],
      availability: ['Tue morning', 'Wed afternoon'],
      minSize: 3,
      maxSize: 4,
      hours: 10,
      duration: '14 weeks',
      milestones: ['Data ethics review', 'Model evaluation', 'Accessible prototype']
    }], ['project-local', 'teacher-maya', 'Good things, closer to home', 'Create a community exchange where people can share skills, volunteer opportunities, and useful resources. Put trust, accessibility, and meaningful connections at the heart of the experience.', 'Community', {
      skills: [{
        name: 'JavaScript',
        level: 3
      }, {
        name: 'Node.js',
        level: 3
      }, {
        name: 'Testing',
        level: 3
      }],
      courses: ['Web Development'],
      roles: ['Frontend developer', 'Backend developer', 'Tester'],
      availability: ['Mon afternoon', 'Fri morning'],
      minSize: 2,
      maxSize: 4,
      hours: 6,
      duration: '10 weeks',
      milestones: ['Community interviews', 'Exchange prototype', 'Usability testing']
    }]];
    for (const [id, teacher, title, description, category, requirements] of projects) await q('INSERT INTO projects (id,teacher_id,title,description,category,status,requirements,created_at) VALUES (?,?,?,?,?,?,?,?)', [id, teacher, title, description, category, 'open', JSON.stringify(requirements), now]);
    await q('INSERT INTO notifications (id,user_id,body,seen,created_at) VALUES (?,?,?,?,?)', ['welcome', 'student-tanisha', 'Welcome to your next chapter. Complete your profile to find projects and teammates that fit.', 0, now]);
  });
}
