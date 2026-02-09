const mongoose = require('mongoose');

const supervisorLoginSchema = new mongoose.Schema({
    id: {
        type: String,
        required: true,
        unique: true // optional but recommended
    },
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    }
});

module.exports = mongoose.model('SupervisorLogin', supervisorLoginSchema);
