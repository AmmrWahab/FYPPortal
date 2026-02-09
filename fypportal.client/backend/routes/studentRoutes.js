const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const Student = require('../models/studentModel');
const GroupRequest = require('../models/groupRequestModel');
const AcceptedGroup = require('../models/acceptedGroupModel');
const CreateProjectNotification = require('../models/createProjectNotificationModel');

// ✅ Helper: Normalize roll number (remove special chars, uppercase)
const normalizeRollNo = (rollNo) => {
    return rollNo?.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
};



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
// ✅ GET /api/students/check-group?rollNo=...
router.get('/check-group', async (req, res) => {
    try {
        const rollNo = req.query.rollNo;
        if (!rollNo) return res.status(400).json({ message: 'Missing rollNo' });

        const cleaned = rollNo.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();

        const rollNoVariants = [
            rollNo,
            rollNo.toUpperCase(),
            rollNo.toLowerCase(),
            cleaned,
            cleaned.toUpperCase(),
            cleaned.toLowerCase(),
        ];



        const requests = await GroupRequest.find({
            members: {
                $elemMatch: {
                    rollNo: { $in: rollNoVariants },
                    status: { $in: ['pending', 'accepted', 'rejected'] }
                }
            }
        });


        res.json(requests);
    } catch (error) {
        console.error('❌ Error in /check-group:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// GET /api/students/email-by-roll/:rollNo
router.get('/email-by-roll/:rollNo', async (req, res) => {
    try {
        const rollNo = req.params.rollNo;
        const clean = rollNo.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
        const formatted = `${clean.slice(0, 4)}-${clean.slice(4, 7)}-${clean.slice(7, 10)}`.trim();

        const student = await Student.findOne({ rollNo: formatted });

        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        return res.status(200).json({
            email: student.email,
            rollNo: student.rollNo
        });

    } catch (err) {
        return res.status(500).json({ message: 'Server error' });
    }
});



//add student through admin panel
router.post('/add', async (req, res) => {
    console.log('✅ /api/students/add HIT');
    const { rollNo, email, password } = req.body;

    if (!rollNo || !email || !password) {
        return res.status(400).json({ message: 'Missing fields' });
    }

    try {
        // Check if student already exists
        const existing = await Student.findOne({ rollNo });
        if (existing) {
            return res.status(409).json({ message: 'Student already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newStudent = new Student({
            rollNo,
            email,
            password: hashedPassword
        });

        await newStudent.save();
        res.status(201).json({ message: 'Student added' });

    } catch (err) {
        console.error('❌ Add student error:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

// DELETE /api/students/delete/:rollNo (Admin Panel)
router.delete('/delete/:rollNo', async (req, res) => {
    const rawRollNo = req.params.rollNo?.trim();

    if (!rawRollNo) {
        return res.status(400).json({ message: '❌ Invalid roll number' });
    }

    // ✅ Normalize for comparison
    const normalize = (r) => r?.replace(/[^A-Z0-9]/g, '').toUpperCase();
    const targetKey = normalize(rawRollNo);

    try {
        // 🔹 Step 1: Delete from Student collection (use regex for case-insensitive)
        const studentResult = await Student.deleteOne({
            rollNo: { $regex: new RegExp(`^${rawRollNo}$`, 'i') }
        });

        console.log(`🗑️ Deleted ${studentResult.deletedCount} student(s)`);

        // 🔹 Step 2: Find ALL groups where ANY member matches this rollNo (loose match)
        const groups = await AcceptedGroup.find({});

        let modifiedCount = 0;

        for (const group of groups) {
            // Check if any member matches via normalized key
            const matchingMembers = group.members.filter(m =>
                normalize(m.rollNo) === targetKey
            );

            if (matchingMembers.length > 0) {
                // Extract original rollNos (to avoid regex issues)
                const rollNosToRemove = matchingMembers.map(m => m.rollNo);

                const result = await AcceptedGroup.updateOne(
                    { _id: group._id },
                    { $pull: { members: { rollNo: { $in: rollNosToRemove } } } }
                );

                if (result.modifiedCount > 0) {
                    modifiedCount++;
                    console.log(`✅ Removed ${rollNosToRemove.join(', ')} from group ${group.groupId}`);
                }
            }
        }

        // 🔹 Step 3: Clean up empty groups
        const cleanupResult = await AcceptedGroup.deleteMany({
            members: { $size: 0 }
        });

        // 🔹 Step 4: Remove from pending GroupRequests
        const requestCleanup = await GroupRequest.deleteMany({
            'members.rollNo': { $regex: new RegExp(`^${rawRollNo}$`, 'i') }
        });

        // 🔹 Step 5: Clear CreateProjectNotification
        const notificationCleanup = await CreateProjectNotification.deleteMany({
            'members.rollNo': { $regex: new RegExp(`^${rawRollNo}$`, 'i') }
        });

        console.log(`🧹 Cleared ${notificationCleanup.deletedCount} notification entries`);

        return res.status(200).json({
            message: `✅ Student ${rawRollNo} removed from all records`,
            modifiedGroups: modifiedCount,
            deletedEmptyGroups: cleanupResult.deletedCount,
            deletedRequests: requestCleanup.deletedCount
        });

    } catch (err) {
        console.error('❌ Error deleting student:', err);
        return res.status(500).json({
            message: 'Server error while deleting student',
            error: err.message
        });
    }
});





// Export the route
module.exports = router;