const mongoose = require('mongoose');

const studentSubmissionSchema = new mongoose.Schema(
    {
        groupId: String,
        supervisorId: String,
        studentRollNo: String,
        filename: String,
        fileUrl: String
    },
    { timestamps: true }
);

module.exports = mongoose.model('StudentSubmission', studentSubmissionSchema);
