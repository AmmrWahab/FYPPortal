const mongoose = require('mongoose');

const supervisorSchema = new mongoose.Schema({
    id: {
        type: String,
        required: true,
        unique: true // recommended to prevent duplicate supervisor IDs like #1, #2
    },
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    }
}, {
    collection: 'supervisor' // Make sure it matches your MongoDB collection name
});

module.exports = mongoose.model('Supervisor', supervisorSchema);
