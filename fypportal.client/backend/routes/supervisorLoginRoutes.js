const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const SupervisorLogin = require('../models/supervisorLoginModel');
const Supervisor = require('../models/supervisorModel'); // 👈 Add this line
const GroupRequest = require('../models/groupRequestModel'); // ✅ Import this
const CreateProjectNotification = require('../models/createProjectNotificationModel');



router.post('/', async (req, res) => {
    console.log('✅ Supervisor login route hit');

    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password required' });
    }

    try {
        const supervisorLogin = await SupervisorLogin.findOne({ email });

        if (!supervisorLogin) {
            return res.status(401).json({ message: 'Invalid email or password (user not found)' });
        }

        const isMatch = await bcrypt.compare(password, supervisorLogin.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        // 🔍 Now fetch supervisor name from main collection
        const supervisor = await Supervisor.findOne({ email });
        if (!supervisor) {
            return res.status(404).json({ message: 'Supervisor record not found' });
        }

        // ✅ Return full info
        return res.status(200).json({
            message: 'Login successful',
            supervisorId: supervisor.id || supervisor.supervisorId || supervisor._id,

            name: supervisor.name,
            email: supervisor.email
        });

    } catch (err) {
        console.error('Supervisor login error:', err);
        return res.status(500).json({ message: 'Server error' });
    }
});
// ✅ POST: Add Supervisor Login (Admin Panel)

// ✅ POST: Add Supervisor Login (Admin Panel)
router.post('/add', async (req, res) => {
    try {
        const { id, name, email, password } = req.body;

        if (!id || !name || !email || !password) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        // Check if already exists
        const existingLogin = await SupervisorLogin.findOne({ $or: [{ email }, { id }] });
        const existingProfile = await Supervisor.findOne({ $or: [{ email }, { id }] });

        if (existingLogin || existingProfile) {
            return res.status(409).json({ message: 'Supervisor with this ID or email already exists' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Save to SupervisorLogin collection (with password)
        const loginData = new SupervisorLogin({
            id,
            name,
            email,
            password: hashedPassword
        });
        await loginData.save();

        // Save to Supervisor collection (without password)
        const profileData = new Supervisor({
            id,
            name,
            email
        });
        await profileData.save();

        res.status(201).json({ message: '✅ Supervisor added successfully', login: loginData, profile: profileData });

    } catch (err) {
        console.error('❌ Error adding supervisor:', err);
        res.status(500).json({ message: 'Server error while adding supervisor.' });
    }
});



// ✅ DELETE /api/supervisors/delete/:id
router.delete('/delete/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // 1. Find and delete from SupervisorLogin by custom ID
        const supervisorLogin = await SupervisorLogin.findOneAndDelete({ id });
        if (!supervisorLogin) {
            return res.status(404).json({ message: 'Supervisor login not found' });
        }

        const supervisorEmail = supervisorLogin.email;

        // 2. Delete corresponding Supervisor profile
        const deletedProfile = await Supervisor.findOneAndDelete({ email: supervisorEmail });

        // 3. 🧹 HOUSEKEEPING: Handle all related GroupRequests
        //    - Delete pending ones
        //    - Expire accepted/rejected ones (so students can't reuse "OK")

        // 🔴 Delete ONLY pending 'supervisor'-type requests
        const pendingDeleteResult = await GroupRequest.deleteMany({
            supervisorEmail,
            type: 'supervisor',
            'members.status': 'pending'
        });

        console.log(`🧹 Deleted ${pendingDeleteResult.deletedCount} pending requests`);

        // 🟡 Expire ALL accepted/rejected 'supervisor'-type requests
        const expireResult = await GroupRequest.updateMany(
            {
                supervisorEmail,
                type: 'supervisor',
                'members.status': { $in: ['accepted', 'rejected'] }
            },
            {
                $set: {
                    'members.$[elem].expired': true,
                }
            },
            {
                arrayFilters: [{ 'elem.status': { $in: ['accepted', 'rejected'] } }]
            }
        );

        console.log(`✅ Expired ${expireResult.modifiedCount} accepted/rejected requests`);

        // Optional: Clear notifications
        await CreateProjectNotification.deleteMany({ supervisorEmail });

        res.json({
            message: '✅ Supervisor deleted. Pending requests removed, others expired.',
            deletedLogin: supervisorLogin,
            deletedProfile: deletedProfile || 'No profile found',
            deletedPendingRequests: pendingDeleteResult.deletedCount,
            expiredHistoricalRequests: expireResult.modifiedCount
        });

    } catch (err) {
        console.error('❌ Error deleting supervisor:', err);
        res.status(500).json({ message: 'Server error' });
    }
});


module.exports = router;
