const mongoose = require('mongoose');

const groupRequestSchema = new mongoose.Schema({
    groupId: String,
    name: String,
    rollNo: String,
    email: String,
    phone: String,
    projectType: String,

    supervisor: String,         // Name of the supervisor (for display)
    supervisorEmail: String,     // Email to identify supervisor
    supervisorId: String,       // ID for accurate backend match
    status: {
        type: String,
        default: 'pending',
        enum: ['pending', 'accepted', 'rejected'] // ✅ Ensures valid status values
    }
});

module.exports = mongoose.model('GroupRequest', groupRequestSchema);