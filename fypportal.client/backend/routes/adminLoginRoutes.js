const express = require('express');
const router = express.Router();
const AdminLogin = require('../models/adminLoginModel');
const bcrypt = require('bcryptjs'); // ✅ make sure to import this
const Settings = require('../models/settingsModel');


router.post('/', async (req, res) => {
    const { adminId, password } = req.body;



    try {
        const admin = await AdminLogin.findOne({ adminId });

        if (!admin) {
       
            return res.status(401).json({ message: 'Invalid ID or Password' });
        }

 

        const isMatch = await bcrypt.compare(password, admin.password);


        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid ID or Password' });
        }

        return res.status(200).json({ message: 'Login successful' });

    } catch (err) {
        console.error('💥 Admin login error:', err);
        return res.status(500).json({ message: 'Server error' });
    }
});

// ✅ POST: set supervisor group limit
router.post('/set-supervisor-limit', async (req, res) => {
    try {
        const { maxGroups } = req.body;

        if (!maxGroups || isNaN(maxGroups) || maxGroups <= 0) {
            return res.status(400).json({ message: 'Invalid group limit' });
        }

        await Settings.findOneAndUpdate(
            { key: 'supervisor_group_limit' },
            { value: maxGroups },
            { upsert: true }
        );

        res.status(200).json({ message: 'Group limit saved' });
    } catch (err) {
        console.error('Set supervisor group limit error:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ✅ GET: get supervisor group limit
router.get('/get-supervisor-limit', async (req, res) => {
    try {
        const record = await Settings.findOne({ key: 'supervisor_group_limit' });

        if (!record) {
            return res.status(404).json({ message: 'Group limit not found' });
        }

        res.status(200).json({ limit: record.value });
    } catch (err) {
        console.error('Get supervisor group limit error:', err);
        res.status(500).json({ message: 'Server error' });
    }
});


module.exports = router;
