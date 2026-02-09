/* eslint-env node */
const express = require('express');
const router = express.Router();
const StudentQuestion = require('../models/studentQuestionModel');

/* =========================
   ✅ STUDENT ASK QUESTION
   ========================= */
router.post('/ask', async (req, res) => {
    try {
        const {
            groupId,
            supervisorId,
            
            studentRollNo,
            question
        } = req.body;

        if (!question || !groupId || !supervisorId) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        const q = await StudentQuestion.create({
            groupId,
            supervisorId,
        
            studentRollNo,
            question
        });

        res.status(201).json(q);
    } catch (err) {
        console.error('Ask question error:', err);
        res.status(500).json({ message: 'Failed to submit question' });
    }
});

/* =========================
   ✅ SUPERVISOR FETCH (GROUP)
   ========================= */
router.get('/supervisor/:supervisorId/group/:groupId', async (req, res) => {
    try {
        const { supervisorId, groupId } = req.params;

        const questions = await StudentQuestion.find({
            supervisorId,
            groupId
        }).sort({ createdAt: -1 });

        res.json(questions);
    } catch (err) {
        console.error('Fetch questions error:', err);
        res.status(500).json({ message: 'Failed to fetch questions' });
    }
});

module.exports = router;
