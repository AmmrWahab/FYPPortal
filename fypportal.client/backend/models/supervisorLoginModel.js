const mongoose = require('mongoose');

const supervisorLoginSchema = new mongoose.Schema({
    email: { type: String, required: true },
    password: { type: String, required: true },
});

module.exports = mongoose.model('SupervisorLogin', supervisorLoginSchema);
