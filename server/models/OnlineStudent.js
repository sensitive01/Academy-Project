const mongoose = require('mongoose');
const Student = require('./Student');

const onlineStudentSchema = Student.schema.clone();

module.exports = mongoose.model('OnlineStudent', onlineStudentSchema, 'onlinestudents');