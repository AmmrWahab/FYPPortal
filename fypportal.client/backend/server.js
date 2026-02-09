const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');



// Models
const Student = require('./models/studentModel');
const Supervisor = require('./models/supervisorModel');
const GroupRequest = require('./models/groupRequestModel');
const SupervisorLogin = require('./models/supervisorLoginModel');
const AcceptedGroup = require('./models/acceptedGroupModel');
const AdminLogin = require('./models/adminLoginModel'); // ✅ Your new model here
const Settings = require('./models/settingsModel'); 
const CreateProjectNotification = require('./models/createProjectNotificationModel');

// Routes
const studentRoutes = require('./routes/studentRoutes');
const supervisorRoutes = require('./routes/supervisorRoutes');
const supervisorLoginRoutes = require('./routes/supervisorLoginRoutes');
const acceptedGroupRoutes = require('./routes/acceptedGroupRoutes');
const groupRequestRoutes = require('./routes/groupRequestRoutes');
const adminLoginRoutes = require('./routes/adminLoginRoutes');
const createProjectNotificationRoutes = require('./routes/createProjectNotificationRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const hodLoginRoute = require('./routes/hodLogin');
const hodRoutes = require('./routes/hodRoutes');
const hodNotificationRoutes = require('./routes/hodNotificationRoutes');
const hodDocumentRoutes = require('./routes/hodDocumentRoutes');




const app = express();
const PORT = 5000;


// Middleware
app.use(cors());
app.use(express.json());




// MongoDB connection
mongoose.connect('mongodb://localhost:27017/fypportal')
    .then(async () => {
        console.info('✅ MongoDB connected');
    })
    .catch(err => {
        console.error('❌ MongoDB connection error:', err);
    });


/*require('dotenv').config(); // 👈 Load environment variables
const mongoose = require('mongoose');

mongoose.connect(process.env.MONGO_URI) // 👈 Use the .env variable
    .then(() => console.log('✅ Connected to MongoDB Atlas'))
    .catch(err => console.error('❌ Failed to connect to Atlas:', err));*/

// Use routes
app.use('/api/students', studentRoutes);
app.use('/api/supervisors', supervisorRoutes);
app.use('/api/supervisorlogin', supervisorLoginRoutes); // ✅ Ensure this route exists
app.use('/api/acceptedgroups', acceptedGroupRoutes);
app.use('/api/grouprequests', groupRequestRoutes);
app.use('/api/admin-login', adminLoginRoutes);
app.use('/api/notifications', createProjectNotificationRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api', hodLoginRoute);
app.use('/api', hodRoutes);
app.use('/api/hod-notifications', hodNotificationRoutes);
app.use('/api/hod-documents', hodDocumentRoutes);
app.use('/uploads', express.static('uploads'));
app.use('/api/student-submissions', require('./routes/studentSubmissionRoutes'));
app.use('/api/student-questions', require('./routes/studentQuestionRoutes'));







// POST /api/acceptedgroups/save-on-ok/:rollNo
// POST /api/acceptedgroups/save‑on‑ok/:rollNo
app.post('/api/acceptedgroups/save-on-ok/:rollNo', async (req, res) => {
    try {
        /* ------------------------------------------------------------------ */
        /* 0. BASIC INPUTS & SETTINGS                                         */
        /* ------------------------------------------------------------------ */
        const { rollNo } = req.params;
        if (!rollNo) {
            console.log('❌ No roll number provided');
            return res.status(400).json({ message: '❌ Roll number is required' });
        }
        console.log(`📥 Received save‑on‑ok request for rollNo: ${rollNo}`);

        // read supervisorId / groupId from body once, reuse everywhere
        const { supervisorId, groupId } = req.body || {};
        console.log('📥 Body received:', req.body);

        /* ------------------------------------------------------------------ */
        /* 1. SUPERVISOR‑GROUP LIMIT                                          */
        /* ------------------------------------------------------------------ */
        const limitRecord = await Settings.findOne({ key: 'supervisor_group_limit' });
        if (!limitRecord || isNaN(+limitRecord.value)) {
            return res.status(500).json({ message: '❌ Supervisor group‑limit setting missing/invalid' });
        }
        const supervisorGroupLimit = +limitRecord.value;
        console.log('🔧 Supervisor group‑limit is', supervisorGroupLimit);

        /* ------------------------------------------------------------------ */
        /* 2. FIND THE ACCEPTED REQUEST FOR THIS STUDENT                      */
        /* ------------------------------------------------------------------ */
        const requestResult = await GroupRequest.aggregate([
            {
                $match: {
                    'members.rollNo': rollNo.trim(),
                    'members.status': 'accepted',
                    'members.expired': { $ne: true },
                    supervisorId: { $regex: new RegExp(`^${supervisorId.trim()}$`, 'i') },
                    groupId: { $regex: new RegExp(`^${groupId.trim()}$`, 'i') }
                }
            },

            {
                $addFields: {
                    matchedMember: {
                        $first: {
                            $filter: {
                                input: '$members',
                                as: 'm',
                                cond: {
                                    $and: [
                                        { $eq: ['$$m.rollNo', rollNo] },
                                        { $eq: ['$$m.status', 'accepted'] },
                                        { $ne: ['$$m.expired', true] }
                                    ]
                                }
                            }
                        }
                    }
                }
            },
            { $limit: 1 }
        ]);

        console.log('🔍 Aggregation result:', JSON.stringify(requestResult[0] || {}, null, 2));

        if (!requestResult.length || !requestResult[0].matchedMember) {
            return res.status(404).json({ message: '❌ No valid, non‑expired accepted request found' });
        }

        const request = requestResult[0];
        const memberData = request.matchedMember;

        /* ------------------------------------------------------------------ */
        /* 3. ENFORCE SUPERVISOR LIMIT (use body supervisorId directly)       */
        /* ------------------------------------------------------------------ */
        const supervisorGroupCount = await AcceptedGroup.countDocuments({ supervisorId });
        console.log(`👥 Supervisor ${supervisorId} has ${supervisorGroupCount}/${supervisorGroupLimit} groups`);

        if (supervisorGroupCount >= supervisorGroupLimit) {
            return res.status(403).json({
                message: `❌ Supervisor has reached the limit of ${supervisorGroupLimit} groups`
            });
        }

        /* ------------------------------------------------------------------ */
        /* 4. ENSURE STUDENT NOT ALREADY IN A GROUP                           */
        /* ------------------------------------------------------------------ */
        if (await AcceptedGroup.findOne({ 'members.rollNo': rollNo })) {
            return res.status(409).json({ message: '❌ Student is already in a group' });
        }

        /* ------------------------------------------------------------------ */
        /* 5. SAVE INTO AcceptedGroup                                         */
        /* ------------------------------------------------------------------ */
        const newMember = { name: memberData.name, rollNo: memberData.rollNo };

        let targetGroup = await AcceptedGroup.findOne({ groupId: request.groupId });
        const memberLimit = request.projectType === 'SD' ? 3 : 2;

        if (targetGroup) {
            if (targetGroup.members.length >= memberLimit) {
                return res.status(400).json({ message: `Group already has maximum ${memberLimit} members` });
            }
            targetGroup.members.push(newMember);
            await targetGroup.save();
            console.log(`✅ Added student ${rollNo} to existing group ${request.groupId}`);
        } else {
            await AcceptedGroup.create({
                groupId: request.groupId,
                projectTitle: request.projectTitle,
                projectType: request.projectType,
                supervisor: request.supervisor,
                supervisorEmail: request.supervisorEmail,
                supervisorId,                    // <- from body
                members: [newMember]
            });
            console.log(`✅ Created new group ${request.groupId} for student ${rollNo}`);
        }

        /* ------------------------------------------------------------------ */
        /* 6. student accepts                                       */
        /* ------------------------------------------------------------------ */
        await GroupRequest.updateOne(
            {
                supervisorId,
                groupId,
                'members.rollNo': rollNo
            },
            {
                $set: { 'members.$.accepts': true }
            }
        );
        console.log(`✅ Marked accepts=true for student ${rollNo} in GroupRequest`);

        /* ------------------------------------------------------------------ */
        /* 7. HOUSEKEEPING – Delete ALL Pending Requests + Expire Others      */
        /* ------------------------------------------------------------------ */

        // ✅ 1. DELETE ALL documents where this student has a PENDING request
        await GroupRequest.deleteMany({
            'members.rollNo': rollNo,
            'members.status': 'pending'
        });
        console.log(`🧹 Deleted all PENDING GroupRequest documents for ${rollNo}`);

        // ✅ 2. Mark ALL accepted/rejected entries as EXPIRED (keep for history)
        await GroupRequest.updateMany(
            {
                'members.rollNo': rollNo,
                'members.status': { $in: ['accepted', 'rejected'] }
            },
            { $set: { 'members.$[elem].expired': true } },
            { arrayFilters: [{ 'elem.rollNo': rollNo }] }
        );
        console.log(`✅ Marked all accepted/rejected requests as expired for ${rollNo}`);

        // ✅ 3. Clean up any orphaned documents (with no members left)
        await GroupRequest.deleteMany({
            members: { $exists: true, $size: 0 }
        });

        // ✅ 4. Clear notifications
        await CreateProjectNotification.deleteMany({ 'members.rollNo': rollNo });
        console.log(`🧹 Cleared CreateProjectNotification entries for ${rollNo}`);

        console.log(`✅ Housekeeping complete for student ${rollNo}`);

        /* ------------------------------------------------------------------ */
        /* 8. DONE                                                            */
        /* ------------------------------------------------------------------ */
        return res.status(200).json({
            message: '✅ Student successfully joined group. Notifications expired properly.'
        });

    } catch (err) {
        console.error('❌ Save‑on‑ok error:', err);
        return res.status(500).json({ message: '❌ Server error', error: err.message });
    }
});




// ✅ POST /api/grouprequests - Send new group request
app.post('/api/grouprequests', async (req, res) => {
    try {
        const {
            groupId,
            projectType,
            projectTitle,
            supervisorEmail,
            members
        } = req.body;

        const student = members[0] || {}; // Get first member

        // ✅ Get supervisor from either Supervisor or SupervisorLogin
        let supervisor = await Supervisor.findOne({ email: supervisorEmail });
        if (!supervisor) {
            supervisor = await SupervisorLogin.findOne({ email: supervisorEmail });
        }

        if (!supervisor) {
            return res.status(404).json({ message: 'Supervisor not found' });
        }

        const supervisorId = supervisor.id || supervisor.supervisorId || supervisor._id.toString();

        // ✅ Check if supervisor group limit is reached
        const limitRecord = await Settings.findOne({ key: 'supervisor_group_limit' });
        const maxGroups = parseInt(limitRecord?.value || '0', 10);

        const acceptedCount = await AcceptedGroup.countDocuments({ supervisorId });

        if (acceptedCount >= maxGroups) {
            return res.status(400).json({
                message: '❌ Supervisor has already accepted the maximum number of groups.'
            });
        }

        // ✅ Check if a pending request already exists for this student + supervisor
        const existingRequest = await GroupRequest.findOne({
            'members.rollNo': student.rollNo,
            'members.status': 'pending',
            supervisorId: supervisorId
        });


        if (existingRequest) {
            return res.status(409).json({
                message: '⚠️ You already sent a request to this supervisor.'
            });
        }

        // ✅ Save new request
        const newRequest = new GroupRequest({
            groupId,
            projectType,
            projectTitle,
            supervisor: supervisor.name,
            supervisorEmail: supervisor.email,
            supervisorId,
            type: 'supervisor', // ✅ NEW FIELD
            status: 'pending',
            members: [{
                name: student.name,
                rollNo: student.rollNo,
                email: student.email,
                phone: student.phone
            }]
        });

        await newRequest.save();
        return res.status(201).json(newRequest);

    } catch (error) {
        console.error('❌ Group request error:', error);
        res.status(500).json({ message: 'Failed to send group request', error: error.message, stack: error.stack });

    }
});




// ✅ GET /api/grouprequests/:supervisorId - Get pending requests by ID
app.get('/api/grouprequests/:supervisorId', async (req, res) => {
    const supervisorId = req.params.supervisorId.trim();

    try {
        const requests = await GroupRequest.find({
            supervisorId: supervisorId,
            $or: [
                // ✅ supervisor-type requests still pending
                {
                    type: 'supervisor',
                    members: { $elemMatch: { status: "pending" } }
                },
                // ✅ join-type requests that have been accepted (to notify supervisor)
                {
                    type: 'join',
                    members: { $elemMatch: { status: "accepted", seen: false } }
                }
            ]
        });

        res.status(200).json(requests);
    } catch (err) {
        console.error('❌ Error fetching grouprequests:', err);
        res.status(500).json({ message: 'Server error' });
    }
});




// ✅ PATCH /api/grouprequests/:id/accept
app.patch('/api/grouprequests/:id/accept', async (req, res) => {
    try {
        const { id } = req.params;

        // 1. Find the request
        const request = await GroupRequest.findById(id);
        if (!request) {
            return res.status(404).json({ message: 'Request not found' });
        }

        // 2. Get group limit from settings
        const limitRecord = await Settings.findOne({ key: 'supervisor_group_limit' });
        const maxGroups = parseInt(limitRecord?.value || '0', 10);

        // 3. Count how many groups are already saved in AcceptedGroup
        const acceptedGroups = await AcceptedGroup.countDocuments({
            supervisorId: request.supervisorId
        });
        console.log("🔍 SupervisorId:", request.supervisorId, "| Groups found:", acceptedGroups);
        if (acceptedGroups >= maxGroups) {
            return res.status(400).json({ message: '❌ Supervisor already accepted maximum number of groups' });
        }

        // ✅ Update member status to 'accepted'
        request.members = request.members.map(member => ({
            ...member.toObject(),
            status: 'accepted',
            accepts: false // 👈 Add this here
        }));


        // ✅ Save status changes
        await request.save();

        // ✅ Save a copy to notifications
        const notification = new CreateProjectNotification({
            ...request.toObject(),
            status: 'accepted',
            members: request.members.map(m => ({
                ...m,
                status: 'accepted'
            }))
        });
        await notification.save();
       


        res.json({ message: '✅ Request accepted and notification saved' });

    } catch (err) {
        console.error('❌ Accept error:', err);
        res.status(500).json({ message: 'Server error' });
    }
});



// ✅ PATCH /api/grouprequests/:id/reject
app.patch('/api/grouprequests/:id/reject', async (req, res) => {
    try {
        const { id } = req.params;

        const request = await GroupRequest.findById(id);
        if (!request) {
            return res.status(404).json({ message: 'Request not found' });
        }

        // ✅ Update all members' statuses to 'rejected'
        request.members = request.members.map(member => ({
            ...member.toObject(),
            status: 'rejected'
        }));

        await request.save();

        // ✅ Save a copy to notifications
        const notification = new CreateProjectNotification({
            ...request.toObject(),
            status: 'rejected',
            members: request.members.map(m => ({
                ...m,
                status: 'rejected'
            }))
        });
        await notification.save();

        res.json({ message: '❌ Request rejected and notification saved', request });

    } catch (err) {
        console.error('❌ Reject error:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
});
