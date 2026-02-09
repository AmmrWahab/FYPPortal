const mongoose = require('mongoose');

const groupRequestSchema = new mongoose.Schema({
    groupId: String,
    projectTitle: String,
    projectType: String,
    supervisor: String,
    supervisorEmail: String,
    supervisorId: String,

    type: {
        type: String,
        enum: ['supervisor', 'join'], // 💡 This is the new field
        default: 'supervisor'
    },

    leaderRollNo: String, // ✅ Only used in join requests

    members: [
        {
            name: String,
            rollNo: String,
            email: String,
            phone: String,
            status: {
                type: String,
                enum: ['pending', 'accepted', 'rejected'],
                default: 'pending'
            },
            seen: {
                type: Boolean,
                default: false
            },
            expired: {
                type: Boolean,
                default: false
            },
            accepts: {
                type: Boolean,
                default: false
            },
            requestedBy: String // only in join requests
        }
    ]
}, {
    timestamps: true
});

module.exports = mongoose.model('GroupRequest', groupRequestSchema);
