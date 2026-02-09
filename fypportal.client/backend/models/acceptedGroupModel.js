const mongoose = require('mongoose');

const acceptedGroupSchema = new mongoose.Schema({
    groupId: String,
    projectTitle: String,
    projectType: String,
    supervisor: String,
    supervisorEmail: String,
    supervisorId: String,
    members: [
        {
            name: String,
            rollNo: String
        }
    ]
}, { timestamps: true });

module.exports = mongoose.model('AcceptedGroup', acceptedGroupSchema);
