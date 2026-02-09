// routes/hodDocumentRoutes.js

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const HODDocument = require('../models/hodDocumentModel');

// 📦 Multer config
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + '-' + file.originalname;
        cb(null, uniqueName);
    }
});

const upload = multer({ storage });

/* =========================
   ✅ POST – Upload document
   ========================= */
router.post('/upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        const doc = await HODDocument.create({
            filename: req.file.originalname,
            fileUrl: `/uploads/${req.file.filename}`
        });

        res.status(201).json(doc);
    } catch (err) {
        console.error('Upload error:', err);
        res.status(500).json({ message: 'Upload failed' });
    }
});

/* =========================
   ✅ GET – Fetch documents
   ========================= */
router.get('/all', async (req, res) => {
    try {
        const docs = await HODDocument.find().sort({ createdAt: -1 });
        res.json(docs);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch documents' });
    }
});

/* =========================
   ✅ FORCE DOWNLOAD
   ========================= */
router.get('/download/:id', async (req, res) => {
    try {
        const doc = await HODDocument.findById(req.params.id);
        if (!doc) {
            return res.status(404).json({ message: 'Document not found' });
        }

        const filePath = path.join(process.cwd(), doc.fileUrl);

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ message: 'File missing on server' });
        }

        // ✅ FORCE DOWNLOAD (not open in browser)
        res.download(filePath, doc.filename);
    } catch (err) {
        console.error('Download error:', err);
        res.status(500).json({ message: 'Download failed' });
    }
});

module.exports = router;
