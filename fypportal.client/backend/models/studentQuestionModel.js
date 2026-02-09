const mongoose = require('mongoose');

const studentQuestionSchema = new mongoose.Schema(
    {
        groupId: String,
        supervisorId: String,
        studentRollNo: String,
        question: String
    },
    { timestamps: true }
);

module.exports = mongoose.model('StudentQuestion', studentQuestionSchema);
