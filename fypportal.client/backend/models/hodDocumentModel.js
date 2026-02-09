// models/hodDocumentModel.js
const mongoose = require('mongoose');

const hodDocumentSchema = new mongoose.Schema(
    {
        filename: String,
        fileUrl: String
    },
    { timestamps: true }
);

module.exports = mongoose.model('HODDocument', hodDocumentSchema);
