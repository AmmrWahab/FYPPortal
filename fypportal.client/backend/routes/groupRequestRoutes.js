// routes/groupRequestRoutes.js
const express = require('express');
const router = express.Router();
const GroupRequest = require('../models/groupRequestModel');

// GET group requests for a specific supervisor
router.get('/:supervisorName', async (req, res) => {
    try {
        const supervisorName = req.params.supervisorName;
        const requests = await GroupRequest.find({ supervisor: supervisorName, status: 'pending' });
        res.status(200).json(requests);
    } catch (error) {
        console.error('Error fetching group requests:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
