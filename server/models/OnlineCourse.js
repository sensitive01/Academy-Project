const mongoose = require('mongoose');
const Course = require('./Course');

const onlineCourseSchema = Course.schema.clone();

module.exports = mongoose.model('OnlineCourse', onlineCourseSchema, 'onlinecourses');
