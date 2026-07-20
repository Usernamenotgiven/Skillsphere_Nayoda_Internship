// MongoDB script to add more new gigs under client 2416221@saec.ac.in
const clientUserId = ObjectId('6a435d7337ee5f0a48aa4723');

const moreGigs = [
  {
    client: clientUserId,
    title: 'React Native Mobile App UI Development',
    description: 'Convert existing Adobe XD designs into a responsive React Native (Expo) app. Focus is on smooth navigation transitions, clean codebase structure, and responsive layout across iOS and Android.',
    location: 'Chennai (Velachery)',
    skillsRequired: ['React Native', 'Expo', 'JavaScript', 'Adobe XD'],
    budgetMin: 300,
    budgetMax: 800,
    milestones: [],
    status: 'open',
    invitedFreelancers: [],
    attachments: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    __v: 0
  },
  {
    client: clientUserId,
    title: 'NestJS Backend Developer for Microservices',
    description: 'Develop a scalable microservice using NestJS, Redis (caching), and RabbitMQ (event queue). Strong understanding of backend microservice architecture and TypeScript is required.',
    location: 'Remote',
    skillsRequired: ['NestJS', 'TypeScript', 'Redis', 'RabbitMQ', 'Node js'],
    budgetMin: 400,
    budgetMax: 900,
    milestones: [],
    status: 'open',
    invitedFreelancers: [],
    attachments: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    __v: 0
  },
  {
    client: clientUserId,
    title: 'Tailwind CSS & Webflow Landing Page Builder',
    description: 'Convert design layout into a responsive Tailwind CSS landing page. Needs to load very fast (90+ score on PageSpeed Insights). Focus on clean HTML structure and semantic design.',
    location: 'Chennai (Adyar)',
    skillsRequired: ['Tailwind CSS', 'HTML', 'CSS', 'PageSpeed Insights'],
    budgetMin: 80,
    budgetMax: 200,
    milestones: [],
    status: 'open',
    invitedFreelancers: [],
    attachments: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    __v: 0
  }
];

db.gigs.insertMany(moreGigs);
print('Successfully inserted ' + moreGigs.length + ' more new gigs under user 2416221@saec.ac.in.');
