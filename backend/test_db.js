import mongoose from 'mongoose';

async function checkDb() {
  await mongoose.connect('mongodb://localhost:27017/skillsphere');
  const db = mongoose.connection.db;
  const users = await db.collection('users').find().toArray();
  console.log('Users:', users.map(u => ({ email: u.email, name: u.name, _id: u._id })));
  
  const gigs = await db.collection('gigs').find().toArray();
  console.log('Gigs:', gigs.map(g => ({ title: g.title, author: g.authorId || g.client || g.user, _id: g._id })));
  
  process.exit(0);
}
checkDb();
