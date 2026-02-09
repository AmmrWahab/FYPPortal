const express = require('express');
const router = express.Router();
const CreateProjectNotification = require('../models/createProjectNotificationModel');

// GET /api/notifications?rollNo=FA21-BSE-103
router.get('/', async (req, res) => {
    const { rollNo } = req.query;
    if (!rollNo) return res.status(400).json({ message: 'Roll number is required' });

    try {
        const notifications = await CreateProjectNotification.find({
            'members.rollNo': rollNo
        });

        res.json(notifications);
    } catch (err) {
        console.error('Error fetching notifications:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;