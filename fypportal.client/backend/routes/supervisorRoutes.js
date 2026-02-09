// routes/supervisorRoutes.js
const express = require('express');
const Supervisor = require('../models/supervisorModel');

const router = express.Router();

// ✅ GET all supervisors
router.get('/', async (req, res) => {
    try {
        const supervisors = await Supervisor.find({});
        res.json(supervisors);
    } catch (err) {
        res.status(500).json({ message: 'Server error while fetching supervisors.' });
    }
});

// ✅ POST: Add supervisor (only id, name, email — no password)
router.post('/add', async (req, res) => {
    const { id, name, email } = req.body;

    if (!id || !name || !email) {
        return res.status(400).json({ message: 'All fields (id, name, email) are required.' });
    }

    try {
        // Prevent duplicates
        const exists = await Supervisor.findOne({ $or: [{ id }, { email }] });
        if (exists) {
            return res.status(409).json({ message: 'Supervisor with this ID or email already exists.' });
        }

        const newSupervisor = new Supervisor({ id, name, email });
        await newSupervisor.save();

        res.status(201).json({ message: '✅ Supervisor added successfully to supervisor collection.' });
    } catch (err) {
        console.error('❌ Error saving supervisor in supervisorRoutes:', err);
        res.status(500).json({ message: 'Server error while saving supervisor profile.' });
    }
});

module.exports = router;
