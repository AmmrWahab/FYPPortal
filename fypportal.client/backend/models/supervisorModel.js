// models/supervisorModel.js
const mongoose = require('mongoose');

const supervisorSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true }
}, {
    collection: 'supervisor' // ?? Explicitly match your MongoDB collection
});

module.exports = mongoose.model('Supervisor', supervisorSchema);
