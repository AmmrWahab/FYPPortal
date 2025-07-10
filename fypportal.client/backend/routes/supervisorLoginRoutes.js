const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const SupervisorLogin = require('../models/supervisorLoginModel');

router.post('/', async (req, res) => {
    console.log('? Supervisor login route hit');  // ? Add this for debugging

    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password required' });
    }

    try {
        const supervisor = await SupervisorLogin.findOne({ email });

        if (!supervisor) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const isMatch = await bcrypt.compare(password, supervisor.password);

        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        return res.status(200).json({ message: 'Login successful', email: supervisor.email });

    } catch (err) {
        console.error('Supervisor login error:', err);
        return res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
