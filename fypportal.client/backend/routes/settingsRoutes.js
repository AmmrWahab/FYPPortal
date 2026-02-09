const express = require('express');
const router = express.Router();
const Settings = require('../models/settingsModel');

// ✅ GET /api/settings
router.get('/', async (req, res) => {
    try {
        const settings = await Settings.find({
            key: { $in: ['supervisor_group_limit', 'students_per_group_limit'] }
        });

        const result = {};
        settings.forEach(s => {
            result[s.key] = parseInt(s.value) || 0;
        });

        res.json(result);
    } catch (err) {
        console.error('Settings fetch error:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ✅ POST /api/settings/set-students-limit
router.post('/set-students-limit', async (req, res) => {
    const { key, value } = req.body;

    if (key !== 'students_per_group_limit' || isNaN(value)) {
        return res.status(400).json({ message: 'Invalid key or value' });
    }

    try {
        const updated = await Settings.findOneAndUpdate(
            { key },
            { $set: { value } },
            { upsert: true, new: true }
        );

        res.status(200).json({ message: '✅ Student limit updated', updated });
    } catch (err) {
        console.error('❌ Error saving student limit:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
