// models/studentModel.js
const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
    rollNo: { type: String, required: true, unique: true },
    email: { type: String, required: true },
    password: { type: String, required: true }
});



module.exports = mongoose.model('Student', studentSchema);
