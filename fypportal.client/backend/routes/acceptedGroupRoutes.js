const express = require('express');
const router = express.Router();
const AcceptedGroup = require('../models/acceptedGroupModel');
const Settings = require('../models/settingsModel');

// ✅ POST /api/acceptedgroups - Save or update accepted group info
router.post('/', async (req, res) => {
    const {
        studentName,
        studentRollNo,
        supervisorName,
        supervisorId,
        supervisorEmail,
        groupId,
        projectType,
        projectTitle
    } = req.body;

    if (!studentName || !studentRollNo || !supervisorName || !supervisorId || !groupId || !supervisorEmail) {
        return res.status(400).json({ message: '❌ Missing required fields' });
    }

    try {
        // ✅ 1. Fetch supervisor limit
        const limitRecord = await Settings.findOne({ key: 'supervisor_group_limit' });
        if (!limitRecord || !limitRecord.value) {
            return res.status(500).json({ message: '❌ Settings not found or invalid' });
        }
        const supervisorLimit = parseInt(limitRecord.value, 10);
        if (isNaN(supervisorLimit)) {
            return res.status(500).json({ message: '❌ Supervisor group limit is not a valid number' });
        }

        // ✅ 2. Count how many groups this supervisor owns
        const supervisorGroupCount = await AcceptedGroup.countDocuments({ supervisorId });

        // ✅ 3. Check if student already exists in any group
        const existingStudentGroup = await AcceptedGroup.findOne({
            "members.rollNo": studentRollNo
        });
        if (existingStudentGroup) {
            return res.status(409).json({ message: '❌ Student already in a group' });
        }

        // ✅ 4. Try to find existing group by groupId
        const existingGroup = await AcceptedGroup.findOne({ groupId });
        if (existingGroup) {
            console.log(`🔍 Found existing group ${groupId} under supervisor ${existingGroup.supervisorId}`);

            // ✅ Determine member limit
            const studentLimitRecord = await Settings.findOne({ key: 'students_per_group_limit' });
            const defaultLimit = existingGroup.projectType?.trim().toUpperCase() === 'SD' ? 3 : 2;
            const memberLimit = studentLimitRecord && !isNaN(studentLimitRecord.value)
                ? parseInt(studentLimitRecord.value)
                : defaultLimit;

            // ✅ Prevent duplicates
            if (existingGroup.members.some(m => m.rollNo === studentRollNo)) {
                return res.status(409).json({ message: '❌ Student already in this group' });
            }

            // ✅ Enforce size limit
            if (existingGroup.members.length >= memberLimit) {
                return res.status(400).json({
                    message: `❌ Cannot add more students. Group is full (max ${memberLimit} members).`
                });
            }

            // ✅ Add member
            existingGroup.members.push({ name: studentName, rollNo: studentRollNo });
            await existingGroup.save();
            console.log(`✅ Added ${studentRollNo} to existing group ${groupId}`);
            return res.json({ message: '✅ Student added to existing group' });
        }

        // ✅ 5. Only now: Prevent new group if supervisor limit reached
        if (supervisorGroupCount >= supervisorLimit) {
            return res.status(403).json({
                message: `❌ Supervisor has reached the maximum group limit of ${supervisorLimit}.`
            });
        }

        // ✅ 6. Create new group
        const newGroup = new AcceptedGroup({
            groupId,
            projectTitle,
            projectType,
            supervisor: supervisorName,
            supervisorEmail,
            supervisorId,
            members: [{ name: studentName, rollNo: studentRollNo }]
        });

        await newGroup.save();
        console.log(`✅ Created new group ${groupId} for supervisor ${supervisorId}`);
        return res.status(201).json({ message: '✅ New group created and student added' });

    } catch (error) {
        console.error('❌ Error saving accepted group:', error);
        return res.status(500).json({ message: 'Server error' });
    }
});

// ✅ GET /api/acceptedgroups/supervisor/:supervisorId - Get groups under a supervisor
router.get('/supervisor/:supervisorId', async (req, res) => {
    const { supervisorId } = req.params;

    console.log("🔍 Fetching groups for supervisorId:", supervisorId);

    try {
        const groups = await AcceptedGroup.find({ supervisorId });
        console.log("📦 Raw groups:", groups); // <-- Debug output

        const grouped = {};
        groups.forEach(entry => {
            const gid = entry.groupId;
            if (!grouped[gid]) {
                grouped[gid] = {
                    groupId: gid,
                    projectType: entry.projectType,
                    members: [...entry.members]
                };
            }
        });

        res.json(Object.values(grouped));
    } catch (error) {
        console.error('Supervisor group fetch error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ✅ GET /api/acceptedgroups/group/:groupId
router.get('/group/:groupId', async (req, res) => {
    const { groupId } = req.params;

    try {
        const group = await AcceptedGroup.findOne({ groupId });
        if (!group) return res.status(404).json({ message: 'Group not found' });

        res.json(group);
    } catch (err) {
        console.error('Group fetch error:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ✅ GET /api/acceptedgroups/:rollNo - Check if student is in any accepted group
router.get('/:rollNo', async (req, res) => {
    const { rollNo } = req.params;

    try {
        const record = await AcceptedGroup.findOne({
            "members.rollNo": rollNo
        });

        if (!record) {
            return res.json({ found: false });
        }

        res.json({ found: true, data: record });

    } catch (err) {
        console.error('Check accepted group error:', err);
        res.status(500).json({ message: 'Server error' });
    }
});





// GET /api/acceptedgroups/supervisor/:supervisorId/limit-check
router.get('/supervisor/:supervisorId/limit-check', async (req, res) => {
    const { supervisorId } = req.params;

    try {
        // Get supervisor group limit
        const limitRecord = await Settings.findOne({ key: 'supervisor_group_limit' });
        const supervisorGroupLimit = parseInt(limitRecord?.value || '2', 10);

        // Count how many groups this supervisor has
        const count = await AcceptedGroup.countDocuments({ supervisorId });

        res.json({
            limitReached: count >= supervisorGroupLimit,
            currentCount: count,
            limit: supervisorGroupLimit
        });
    } catch (err) {
        console.error('Error checking supervisor limit:', err);
        res.status(500).json({ message: 'Server error' });
    }
});


module.exports = router;