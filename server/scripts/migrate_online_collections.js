require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const Student = require('../models/Student');
const OnlineStudent = require('../models/OnlineStudent');
const Course = require('../models/Course');
const OnlineCourse = require('../models/OnlineCourse');

async function migrate() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  const onlineStudents = await Student.find({ studentType: 'online' }).lean();
  console.log(`Found ${onlineStudents.length} online students to migrate`);
  if (onlineStudents.length > 0) {
    for (const s of onlineStudents) {
      await OnlineStudent.updateOne({ _id: s._id }, { $setOnInsert: s }, { upsert: true });
    }
    await Student.deleteMany({ _id: { $in: onlineStudents.map(s => s._id) } });
  }

  const onlineCourses = await Course.find({ type: 'Online Courses' }).lean();
  console.log(`Found ${onlineCourses.length} online courses to migrate`);
  if (onlineCourses.length > 0) {
    for (const c of onlineCourses) {
      await OnlineCourse.updateOne({ _id: c._id }, { $setOnInsert: c }, { upsert: true });
    }
    await Course.deleteMany({ _id: { $in: onlineCourses.map(c => c._id) } });
  }

  console.log('Migration complete');
  await mongoose.disconnect();
}

migrate().catch(err => {
  console.error(err);
  process.exit(1);
});
