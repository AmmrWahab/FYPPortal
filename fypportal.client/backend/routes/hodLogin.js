const express = require('express');
const router = express.Router();
const HOD = require('../models/HODLogin');

router.post('/hodlogin', async (req, res) => {
    try {
        const { email, password } = req.body;

        const hod = await HOD.findOne({ email });

        if (!hod) {
            return res.status(401).json({ message: 'HOD not found' });
        }

        // ⚠️ Plain password (same as your supervisor logic)
        if (hod.password !== password) {
            return res.status(401).json({ message: 'Invalid password' });
        }

        res.status(200).json({
            hodId: hod._id,
            name: hod.name,
            email: hod.email,
            department: hod.department
        });

    } catch (err) {
        console.error('HOD login error:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
