/* eslint-env node */
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const StudentSubmission = require('../models/studentSubmissionModel');

// 📦 Multer config
const storage = multer.diskStorage({
    destination: 'uploads/',
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ storage });

/* =========================
   ✅ STUDENT UPLOAD
   ========================= */
router.post('/upload', upload.single('file'), async (req, res) => {
    try {
        const { groupId, supervisorId, studentRollNo } = req.body;

        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        const submission = await StudentSubmission.create({
            groupId,
            supervisorId,
            studentRollNo,
            filename: req.file.originalname,
            fileUrl: `/uploads/${req.file.filename}`
        });

        res.status(201).json(submission);
    } catch (err) {
        console.error('Upload error:', err);
        res.status(500).json({ message: 'Upload failed' });
    }
});

/* =========================
   ✅ SUPERVISOR FETCH
   ========================= */
router.get('/supervisor/:supervisorId', async (req, res) => {
    const submissions = await StudentSubmission.find({
        supervisorId: req.params.supervisorId
    }).sort({ createdAt: -1 });

    res.json(submissions);
});

/* =========================
   ✅ FORCE DOWNLOAD (FIXED)
   ========================= */
router.get('/download/:id', async (req, res) => {
    try {
        const submission = await StudentSubmission.findById(req.params.id);
        if (!submission) {
            return res.status(404).json({ message: 'File not found' });
        }

        const filePath = path.join(process.cwd(), submission.fileUrl);

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ message: 'File missing on server' });
        }

        // ✅ FORCE DOWNLOAD
        res.download(filePath, submission.filename);
    } catch (err) {
        console.error('Download error:', err);
        res.status(500).json({ message: 'Download failed' });
    }
});

/* =========================
   ✅ SUPERVISOR + GROUP FETCH
   ========================= */
router.get('/supervisor/:supervisorId/group/:groupId', async (req, res) => {
    try {
        const { supervisorId, groupId } = req.params;

        const submissions = await StudentSubmission.find({
            supervisorId,
            groupId
        }).sort({ createdAt: -1 });

        res.json(submissions);
    } catch (err) {
        console.error('Fetch submissions error:', err);
        res.status(500).json({ message: 'Failed to fetch submissions' });
    }
});


module.exports = router;
