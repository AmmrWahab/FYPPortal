const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    groupId: { type: String, required: true },
    projectTitle: { type: String },
    projectType: { type: String },
    supervisor: { type: String },
    supervisorEmail: { type: String },
    supervisorId: { type: String },
    status: { type: String, enum: ['accepted', 'rejected'], required: true },
    members: [{
        name: { type: String },
        rollNo: { type: String },
        email: { type: String },
        phone: { type: String },
        status: { type: String, enum: ['accepted', 'rejected'], required: true }
    }],
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('CreateProjectNotification', notificationSchema);