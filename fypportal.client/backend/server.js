const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');

// Models
const Student = require('./models/studentModel');
const Supervisor = require('./models/supervisorModel');
const GroupRequest = require('./models/groupRequestModel');

// Routes
const studentRoutes = require('./routes/studentRoutes');
const supervisorRoutes = require('./routes/supervisorRoutes');
const supervisorLoginRoutes = require('./routes/supervisorLoginRoutes');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB connection
mongoose.connect('mongodb://localhost:27017/fypportal')
    .then(() => {
        console.log('MongoDB connected');

        // Default Student
        Student.findOne({ rollNo: 'FA21-BSE-101' }).then(existingStudent => {
            if (!existingStudent) {
                const hashedPassword = bcrypt.hashSync('test123', 10);
                Student.create({
                    rollNo: 'FA21-BSE-101',
                    password: hashedPassword,
                    email: 'fa21bse101@comsats.edu.pk'
                });
            }
        });

        // Default Supervisors
        Supervisor.countDocuments().then(count => {
            if (count === 0) {
                Supervisor.insertMany([
                    { name: 'Dr. Ali Raza', email: 'ali.raza@comsats.edu.pk' },
                    { name: 'Prof. Sara Khan', email: 'sara.khan@comsats.edu.pk' }
                ]);
            }
        });

    })
    .catch(err => {
        console.error('MongoDB connection error:', err);
    });

// Use routes
app.use('/api/students', studentRoutes);
app.use('/api/supervisors', supervisorRoutes);
app.use('/api/supervisorlogin', supervisorLoginRoutes);

// ✅ POST /api/grouprequests - Send group request
app.post('/api/grouprequests', async (req, res) => {
    try {
        const {
            studentName,
            rollNo,
            email,
            phone,
            projectType,
            supervisorName,
            supervisorEmail,
            supervisorId,
            groupId
        } = req.body;

        if (!supervisorName || !supervisorEmail || !groupId) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        const newRequest = new GroupRequest({
            name: studentName,
            rollNo,
            email,
            phone,
            projectType,
            supervisor: supervisorName,
            supervisorEmail,
            supervisorId,
            groupId,
            status: 'pending'
        });

        await newRequest.save();
        res.status(201).json(newRequest);

    } catch (error) {
        console.error('Group request error:', error);
        res.status(500).json({ message: 'Failed to send group request' });
    }
});

// ✅ GET /api/grouprequests/:supervisorId - Get pending requests
app.get('/api/grouprequests/:supervisorId', async (req, res) => {
    const { supervisorId } = req.params;
    try {
        const requests = await GroupRequest.find({
            supervisorId,
            status: 'pending'
        });
        res.status(200).json(requests);
    } catch (err) {
        console.error('Error fetching requests:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ✅ PATCH /api/grouprequests/:id/accept
app.patch('/api/grouprequests/:id/accept', async (req, res) => {
    try {
        const { id } = req.params;
        const updated = await GroupRequest.findByIdAndUpdate(
            id,
            { status: 'accepted' },
            { new: true }
        );
        if (!updated) return res.status(404).json({ message: 'Request not found' });
        res.json(updated);
    } catch (err) {
        console.error('Accept error:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ✅ PATCH /api/grouprequests/:id/reject
app.patch('/api/grouprequests/:id/reject', async (req, res) => {
    try {
        const { id } = req.params;
        const updated = await GroupRequest.findByIdAndUpdate(
            id,
            { status: 'rejected' },
            { new: true }
        );
        if (!updated) return res.status(404).json({ message: 'Request not found' });
        res.json(updated);
    } catch (err) {
        console.error('Reject error:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

// ✅ GET /api/students/check-group?rollNo=...
app.get('/api/students/check-group', async (req, res) => {
    const rollNo = req.query.rollNo;

    if (!rollNo) {
        return res.status(400).json({ message: 'Roll No required' });
    }

    try {
        const formattedRollNo = rollNo.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
        const cleanRollNo = `${formattedRollNo.slice(0, 4)}-${formattedRollNo.slice(4, 7)}-${formattedRollNo.slice(7, 10)}`;

        const request = await GroupRequest.findOne({ rollNo: cleanRollNo }).sort({ createdAt: -1 });

        if (request && ['accepted', 'rejected'].includes(request.status)) {
            return res.json({
                isInGroup: true,
                status: request.status,
                groupId: request.groupId,
                projectName: request.projectType,
                supervisor: request.supervisor,
                name: request.name,
                rollNo: request.rollNo,
                email: request.email,
                phone: request.phone,
                _id: request._id
            });
        }

        return res.json({ isInGroup: false });

    } catch (err) {
        console.error('Check group error:', err);
        return res.status(500).json({ message: 'Server error' });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
});