const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const Student = require('../models/studentModel');

// Utility: Format Roll Number for DB Matching
const formatRollNo = (input) => {
    const clean = input.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

    if (clean.length >= 10) {
        return `${clean.slice(0, 4)}-${clean.slice(4, 7)}-${clean.slice(7, 10)}`;
    } else if (clean.length === 6) {
        return `${clean.slice(0, 4)}-${clean.slice(4)}`;
    }

    return clean;
};

// POST /api/students/login - Student Login Route
router.post('/login', async (req, res) => {
    const { rollNo, password } = req.body;

    if (!rollNo || !password) {
        return res.status(400).json({ message: 'Roll No and Password required' });
    }

    try {
        // Format rollNo before querying DB
        const formattedRollNo = formatRollNo(rollNo);
        const student = await Student.findOne({ rollNo: formattedRollNo });

        if (!student) {
            console.log('Student not found:', formattedRollNo);
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, student.password);

        if (!isMatch) {
            console.log('Password mismatch');
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        console.log('Login successful');

        // ✅ Return all necessary fields for CreateProject bell icon
        res.json({
            message: 'Login successful',
            student: {
                rollNo: student.rollNo,
                email: student.email
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Export the route
module.exports = router;