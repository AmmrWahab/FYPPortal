// routes/supervisorRoutes.js
const express = require('express');
const Supervisor = require('../models/supervisorModel');

const router = express.Router();

// GET /api/supervisors
router.get('/', async (req, res) => {
    try {
        const supervisors = await Supervisor.find({});
        res.json(supervisors);
    } catch (err) {
        res.status(500).json({ message: 'Server error while fetching supervisors.' });
    }
});

module.exports = router;
