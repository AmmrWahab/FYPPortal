// routes/groupRequestRoutes.js
const express = require('express');
const router = express.Router();
const GroupRequest = require('../models/groupRequestModel');
const AcceptedGroup = require('../models/acceptedGroupModel');
const Settings = require('../models/settingsModel'); // ✅ ADD THIS LINE
const CreateProjectNotification = require('../models/createProjectNotificationModel');



router.get('/by-supervisor', async (req, res) => {
    try {
        const supervisorId = req.query.supervisorId;

        const requests = await GroupRequest.find({
            supervisorId,
            type: 'supervisor',
            'members.status': { $in: ['pending', 'accepted'] } // ✅ Important fix
        });

        console.log(`🔍 Fetched ${requests.length} supervisor requests`);
        res.status(200).json(requests);
    } catch (error) {
        console.error('❌ Error fetching group requests:', error);
        res.status(500).json({ message: 'Server error' });
    }
});



// ✅ POST /api/grouprequests/check-duplicate
router.post('/check-duplicate', async (req, res) => {
    try {
        const { rollNo, supervisorEmail } = req.body;

        if (!rollNo || !supervisorEmail) {
            return res.status(400).json({ message: 'Missing rollNo or supervisorEmail' });
        }

        // Get supervisorId from either model
        const Supervisor = require('../models/supervisorModel');
        const SupervisorLogin = require('../models/supervisorLoginModel');

        let supervisor = await Supervisor.findOne({ email: supervisorEmail });
        if (!supervisor) {
            supervisor = await SupervisorLogin.findOne({ email: supervisorEmail });
        }

        if (!supervisor) {
            return res.status(404).json({ message: 'Supervisor not found' });
        }

        const supervisorId = supervisor.supervisorId; // Use your custom ID like '#1', '#2'


        const existingRequest = await GroupRequest.findOne({
            'members.rollNo': rollNo,
            supervisorId,
            status: 'pending'
        });

        if (existingRequest) {
            return res.status(200).json({ exists: true });
        } else {
            return res.status(200).json({ exists: false });
        }

    } catch (error) {
        console.error('❌ Error checking duplicate request:', error);
        res.status(500).json({ message: 'Server error' });
    }
});


// ✅ DELETE /api/grouprequests/clear-by-rollno/:rollNo - Delete only pending requests
router.delete('/clear-by-rollno/:rollNo', async (req, res) => {
    try {
        const rollNo = req.params.rollNo;
        console.log("🔍 Deleting pending group requests for rollNo (case-insensitive):", rollNo);

        const result = await GroupRequest.updateMany(
            {
                "members.rollNo": { $regex: new RegExp(`^${rollNo}$`, 'i') },
                "members.status": "pending"
            },
            {
                $pull: {
                    members: {
                        rollNo: { $regex: new RegExp(`^${rollNo}$`, 'i') },
                        status: "pending"
                    }
                }
            }
        );

        // Optional: Remove any group with empty members array
        await GroupRequest.deleteMany({ members: { $exists: true, $size: 0 } });

        console.log("✅ Deleted pending group requests count:", result.modifiedCount);
        res.status(200).json({
            message: 'Pending group requests cleared by roll number',
            deleted: result.modifiedCount
        });

    } catch (error) {
        console.error('❌ Error clearing group requests by roll number:', error);
        res.status(500).json({ message: 'Server error' });
    }
});


// ✅ PATCH /api/grouprequests/mark-seen/:rollNo
router.patch('/mark-seen/:rollNo', async (req, res) => {
    try {
        const rollNo = req.params.rollNo.trim();

        const result = await GroupRequest.updateMany(
            {
                'members.rollNo': rollNo,
                'members.status': { $in: ['accepted', 'rejected'] },
                'members.seen': false
            },
            {
                $set: { 'members.$[elem].seen': true }
            },
            {
                arrayFilters: [{ 'elem.rollNo': rollNo }]
            }
        );

        console.log(`✅ Marked seen=true for ${result.modifiedCount} group requests of ${rollNo}`);
        res.status(200).json({ message: 'Notifications marked as seen', updated: result.modifiedCount });
    } catch (error) {
        console.error('❌ Error marking notifications seen:', error);
        res.status(500).json({ message: 'Server error' });
    }
});


// GET /api/grouprequests/join
router.post('/join', async (req, res) => {
    const { groupId, name, email, phone, loginRollNo } = req.body;

    try {
        const group = await AcceptedGroup.findOne({ groupId: groupId });

        if (!group) {
            return res.status(404).json({ message: '❌ Please enter a valid Group ID.' });
        }

        const leader = group.members[0]; // 👑 First member is considered the group leader

        // Check if a pending join request already exists for this student and group
        const existingRequest = await GroupRequest.findOne({
            groupId: group.groupId,
            type: 'join',
            'members.rollNo': loginRollNo,
            'members.status': 'pending'
        });

        if (existingRequest) {
            return res.status(400).json({ message: '❌ You already sent a join request to this group.' });
        }


        // Create join request notification object
        const joinRequest = {
            groupId: group.groupId,
            projectTitle: group.projectTitle,
            projectType: group.projectType,
            supervisor: group.supervisor,
            supervisorEmail: group.supervisorEmail,
            supervisorId: group.supervisorId,
            type: 'join',              // ✅ NEW FIELD
            members: [
                {
                    name: name,
                    rollNo: loginRollNo, // ✅ use this instead of requestedRollNo
                    email: email,
                    phone: phone,
                    status: 'pending',
                    seen: false,
                    expired: false,
                    accepts: false,
                    requestedBy: loginRollNo // who is sending the request
                }
            ],
            leaderRollNo: leader.rollNo // only leader can approve
        };

        // Save as a join-type group request
        await GroupRequest.create(joinRequest);
        res.status(200).json({ message: '✅ Join request sent to group leader.' });
    } catch (err) {
        console.error('❌ Join group error:', err);
        res.status(500).json({ message: '❌ Server error while sending join request.' });
    }
});

// GET /api/grouprequests/notifications/:groupId
router.get('/notifications/:groupId', async (req, res) => {
    try {
        const groupId = req.params.groupId?.trim();
        console.log("✅ Hit /notifications/:groupId route with:", groupId);

        const requests = await GroupRequest.find({
            groupId,
            type: 'join',
            'members.status': 'pending'  // ✅ only show pending requests
        });

        console.log("📦 Found join requests:", requests.length);
        res.status(200).json(requests);
    } catch (err) {
        console.error('❌ Failed to fetch join request notifications:', err);
        res.status(500).json({ message: 'Server error' });
    }
});




// ✅ POST /api/grouprequests/accept-join
router.post('/accept-join', async (req, res) => {
    console.group("✅ [POST /accept-join] Processing join acceptance");

    const { groupId, member, leaderRollNo } = req.body;

    console.log("📥 Request Body:", { groupId, member, leaderRollNo });

    try {
        // 🔍 1. Find the group in AcceptedGroup collection
        const group = await AcceptedGroup.findOne({ groupId });
        if (!group) {
            console.warn(`❌ Group with ID ${groupId} not found`);
            return res.status(404).json({
                message: `❌ Group with ID "${groupId}" does not exist`
            });
        }

        console.log("📦 Found group:", {
            groupId: group.groupId,
            projectType: group.projectType,
            currentMembers: group.members.length,
            supervisor: group.supervisor,
            supervisorId: group.supervisorId
        });

        // 🔑 2. Validate that requester is the group leader
        const actualLeaderRollNo = group.members[0]?.rollNo;
        if (leaderRollNo !== actualLeaderRollNo) {
            console.warn(`❌ Unauthorized attempt: ${leaderRollNo} tried to accept but leader is ${actualLeaderRollNo}`);
            return res.status(403).json({
                message: '❌ Only the group leader can accept new members'
            });
        }

        // 🚫 3. Prevent duplicate joins
        const alreadyMember = group.members.some(m => m.rollNo === member.rollNo);
        if (alreadyMember) {
            console.warn(`⚠️ Attempt to re-add existing member: ${member.rollNo}`);
            return res.status(409).json({
                message: `❌ Student (${member.rollNo}) is already in this group`
            });
        }

        // ⚙️ 4. Fetch settings for max students per group
        const settings = await Settings.findOne({ key: 'students_per_group_limit' });
        const defaultLimit = group.projectType?.trim().toUpperCase() === 'SD' ? 3 : 2;
        const maxMembers = settings && !isNaN(settings.value)
            ? parseInt(settings.value, 10)
            : defaultLimit;

        console.log(`🎯 Member limit: ${maxMembers} | Current count: ${group.members.length}`);

        // 🛑 5. Enforce member limit
        if (group.members.length >= maxMembers) {
            console.warn(`🚫 Rejected: Group ${groupId} is full (${group.members.length}/${maxMembers})`);
            return res.status(400).json({
                message: `❌ Cannot add more students. Group is full (max ${maxMembers} members)`
            });
        }

        // ✅ 6. Add new member to group
        group.members.push({
            name: member.name,
            rollNo: member.rollNo,
            email: member.email,
            phone: member.phone
        });

        await group.save();
        console.log(`✅ Successfully added ${member.rollNo} to group ${groupId}`);


        /* ------------------------------------------------------------------ */
        /* 🔐 SECURITY: Expire all supervisor-type accepted requests          */
        /* Prevents user from using "OK" button after joining another group   */
        /* ------------------------------------------------------------------ */

        await GroupRequest.updateMany(
            {
                'members.rollNo': member.rollNo,
                type: 'supervisor',
                'members.status': 'accepted'
            },
            { $set: { 'members.$[elem].expired': true } },
            { arrayFilters: [{ 'elem.rollNo': member.rollNo }] }
        );

        console.log(`🔐 Expired all supervisor-type accepted requests for ${member.rollNo}`);

        // ✅ 7. Update this specific PENDING request to ACCEPTED
        await GroupRequest.updateOne(
            {
                groupId,
                'members.rollNo': member.rollNo,
                'members.status': 'pending'
            },
            {
                $set: {
                    'members.$.status': 'accepted',
                    'members.$.seen': true,
                    'members.$.expired': true,
                    'members.$.accepts': true
                }
            }
        );
        console.log(`📝 Updated join request: ${member.rollNo} → accepted`);

        /* ------------------------------------------------------------------ */
        /* 🔔 Notify Supervisor: Student has joined the group                  */
        /* ------------------------------------------------------------------ */

        const supervisorNotification = new GroupRequest({
            groupId: group.groupId,
            projectTitle: group.projectTitle,
            projectType: group.projectType,
            supervisor: group.supervisor,
            supervisorEmail: group.supervisorEmail,
            supervisorId: group.supervisorId,
            type: 'join',  // So SupervisorDashboard shows it
            status: 'accepted',
            members: [
                {
                    name: member.name,
                    rollNo: member.rollNo,
                    status: 'accepted',
                    seen: false,
                    expired: false,
                    accepts: true
                }
            ]
        });

        await supervisorNotification.save();
        console.log(`🔔 Notified supervisor ${group.supervisorId}: ${member.name} (${member.rollNo}) joined group ${groupId}`);

        /* ------------------------------------------------------------------ */
        /* 🧹 HOUSEKEEPING – Delete ALL other pending requests for this student */
        /* ------------------------------------------------------------------ */

        // ✅ Remove any other pending join/supervisor requests by this student
        await GroupRequest.deleteMany({
            'members.rollNo': member.rollNo,
            'members.status': 'pending'
        });

        console.log(`🧹 Deleted all pending requests for ${member.rollNo}`);

        // Optional: Clear from CreateProjectNotification
        await CreateProjectNotification.deleteMany({
            'members.rollNo': member.rollNo
        });
        console.log(`🧹 Cleared notifications for ${member.rollNo}`);

        // ✅ Send success response
        return res.status(200).json({
            message: `✅ ${member.name} has been successfully added to the group! Supervisor notified.`
        });

    } catch (err) {
        console.error('💥 Critical error in /accept-join:', err.stack || err);
        return res.status(500).json({
            message: '❌ Server error while processing join request'
        });
    } finally {
        console.groupEnd(); // End log grouping
    }
});


// rejects join
router.post('/reject-join', async (req, res) => {
    const { groupId, rollNo, leaderRollNo } = req.body;

    try {
        const group = await AcceptedGroup.findOne({ groupId });
        if (!group) return res.status(404).json({ message: 'Group not found' });

        // ✅ Validate leader
        const actualLeaderRollNo = group.members[0]?.rollNo;
        if (leaderRollNo !== actualLeaderRollNo) {
            return res.status(403).json({ message: '❌ Only the group leader can reject join requests.' });
        }

        // ✅ Update request status
        await GroupRequest.updateOne(
            {
                groupId,
                'members.rollNo': rollNo,
                'members.status': 'pending' // ✅ Only reject if still pending
            },
            {
                $set: {
                    'members.$.status': 'rejected',
                    'members.$.seen': true,
                    'members.$.expired': true,
                    'members.$.accepts': false
                }
            }
        );

        console.log(`🚫 Join request from ${rollNo} rejected in group ${groupId} by leader ${leaderRollNo}`);
        res.status(200).json({ message: 'Request rejected.' });
    } catch (err) {
        console.error('❌ Reject join error:', err);
        res.status(500).json({ message: 'Server error rejecting join request' });
    }
});




// ✅ PATCH /api/grouprequests/mark-seen-and-delete/:id
router.patch('/mark-seen-and-delete/:id', async (req, res) => {
    try {
        const requestId = req.params.id;

        // Step 1: Set members.seen = true
        await GroupRequest.updateOne(
            { _id: requestId },
            { $set: { 'members.0.seen': true } } // only updating first member
        );

        // Step 2: Delete the entire document
        await GroupRequest.deleteOne({ _id: requestId });

        res.status(200).json({ message: 'Seen updated and request deleted.' });
    } catch (err) {
        console.error('❌ Error marking seen & deleting request:', err);
        res.status(500).json({ message: 'Server error' });
    }
});


module.exports = router;
