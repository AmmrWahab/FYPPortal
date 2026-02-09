const express = require('express');
const router = express.Router();
const Supervisor = require('../models/supervisorModel');
const AcceptedGroup = require('../models/acceptedGroupModel');

/*
|--------------------------------------------------------------------------
| GET /api/hod/supervisors
| List all supervisors with group count
|--------------------------------------------------------------------------
*/
router.get('/hod/supervisors', async (req, res) => {
    try {
        const supervisors = await Supervisor.find({});

        const result = await Promise.all(
            supervisors.map(async (sup) => {
                const count = await AcceptedGroup.countDocuments({
                    supervisorId: sup.id   // ✅ CUSTOM ID like "01"
                });

                return {
                    supervisorId: sup.id,
                    name: sup.name,
                    groupCount: count
                };
            })
        );

        res.json(result);
    } catch (err) {
        console.error('❌ HOD supervisor fetch error:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

/*
|--------------------------------------------------------------------------
| GET /api/hod/supervisor-groups/:supervisorId
| Fetch groups under one supervisor
|--------------------------------------------------------------------------
*/
router.get('/hod/supervisor-groups/:supervisorId', async (req, res) => {
    try {
        const { supervisorId } = req.params;

        const groups = await AcceptedGroup.find({ supervisorId });

        res.json(
            groups.map(g => ({
                groupId: g.groupId,
                projectTitle: g.projectTitle,
                projectType: g.projectType
            }))
        );
    } catch (err) {
        console.error('❌ HOD supervisor groups error:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
