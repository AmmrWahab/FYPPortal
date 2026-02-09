const express = require('express');
const router = express.Router();
const HODNotification = require('../models/hodNotificationModel');

// ✅ POST – HOD sends notification
router.post('/send', async (req, res) => {
    const { title, message } = req.body;

    if (!title || !message) {
        return res.status(400).json({ message: 'All fields required' });
    }

    try {
        const note = await HODNotification.create({ title, message });
        res.status(201).json(note);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// ✅ GET – Students fetch notifications
router.get('/all', async (req, res) => {
    try {
        const notes = await HODNotification.find()
            .sort({ createdAt: -1 });
        res.json(notes);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
