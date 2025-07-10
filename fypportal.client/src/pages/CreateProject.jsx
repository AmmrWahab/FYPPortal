import React, { useState, useEffect } from 'react';
import './CreateProject.css';
import comsatsLogo from '../COMSATS.png';
import { FiBell } from 'react-icons/fi'; // Notification bell icon
import { useNavigate } from 'react-router-dom';

function CreateProject() {
    const navigate = useNavigate();
    const [activeForm, setActiveForm] = useState(null); // 'create' or 'join'
    const [supervisors, setSupervisors] = useState([]);
    const [groupId, setGroupId] = useState('');

    const [formData, setFormData] = useState({
        studentName: '',
        rollNo: '',
        email: '',
        phone: '',
        projectType: '',
        supervisorEmail: '',
        supervisorName: '',
        supervisorId: ''
    });

    const [showPopup, setShowPopup] = useState(false);
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);

    // Fetch supervisors from API
    useEffect(() => {
        fetch('http://localhost:5000/api/supervisors')
            .then((res) => res.json())
            .then((data) => setSupervisors(data))
            .catch((err) => console.error('Error loading supervisors:', err));
    }, []);

    // Load notifications when popup is opened
    useEffect(() => {
        const storedRollNo = localStorage.getItem('studentRollNo');
        if (!storedRollNo) return;

        // ✅ Format rollNo before sending to backend
        const cleanRollNo = storedRollNo.replace(/[^a-zA-Z0-9]/g, '');
        const formattedRollNo = `${cleanRollNo.slice(0, 4)}-${cleanRollNo.slice(4, 7)}-${cleanRollNo.slice(7, 10)}`;

        fetch(`http://localhost:5000/api/students/check-group?rollNo=${encodeURIComponent(formattedRollNo)}`)
            .then(res => res.json())
            .then(data => {
                if (data.isInGroup && ['accepted', 'rejected'].includes(data.status)) {
                    setRequests([data]);
                    setHasUnreadNotifications(true);
                } else {
                    setRequests([]);
                    setHasUnreadNotifications(false);
                }
            })
            .catch(err => {
                setError('Failed to load notifications');
                console.error('Notification fetch failed:', err);
            })
            .finally(() => setLoading(false));

    }, [showPopup]);

    const generateGroupId = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const digits = Math.floor(100 + Math.random() * 900);
        const letter = chars[Math.floor(Math.random() * chars.length)];
        const id = `#${digits}${letter}`;
        setGroupId(id);
    };

    const handleSupervisorChange = (e) => {
        const email = e.target.value;
        const selected = supervisors.find(sup => sup.email === email);
        if (selected) {
            setFormData(prev => ({
                ...prev,
                supervisorEmail: selected.email,
                supervisorName: selected.name,
                supervisorId: selected._id
            }));
        }
    };

    const handleCreateGroup = async () => {
        if (!groupId) return alert('? Please generate a Group ID first');

        const {
            studentName,
            rollNo,
            email,
            phone,
            projectType,
            supervisorName,
            supervisorEmail
        } = formData;

        if (!studentName || !rollNo || !email || !phone || !projectType) {
            return alert('? Please fill all student details');
        }

        if (!supervisorName || !supervisorEmail) {
            return alert('? Please select a supervisor');
        }

        const payload = {
            studentName,
            rollNo,
            email,
            phone,
            projectType,
            supervisorName,
            supervisorEmail,
            supervisorId: formData.supervisorId,
            groupId,
            status: 'pending'
        };

        try {
            const res = await fetch('http://localhost:5000/api/grouprequests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const result = await res.json();

            if (res.ok) {
                alert('? Request sent to supervisor.');
                setFormData({
                    studentName: '',
                    rollNo: '',
                    email: '',
                    phone: '',
                    projectType: '',
                    supervisorEmail: '',
                    supervisorName: '',
                    supervisorId: ''
                });
                setGroupId('');
            } else {
                alert(result.message || '? Failed to send request');
            }
        } catch (err) {
            alert('? Network error. Could not send request.');
            console.error(err);
        }
    };

    return (
        <div className="cp-wrapper">
            {/* Top Bar */}
            <div className="top-bar">
                <div className="logo-container">
                    <img src={comsatsLogo} alt="COMSATS Logo" className="comsats-logo" />
                    <span className="university-name">COMSATS University Sahiwal</span>
                </div>

                {/* Notification Bell Icon */}
                <div className="notifications">
                    <button onClick={() => setShowPopup(true)}>
                        <FiBell size={24} className="notification-icon" />
                        {hasUnreadNotifications && <span className="notification-dot"></span>}
                    </button>
                </div>
            </div>

            {/* Tab Buttons */}
            <div className="cp-buttons">
                <button
                    className={activeForm === 'create' ? 'active' : ''}
                    onClick={() => setActiveForm('create')}
                >
                    Create Group
                </button>
                <button
                    className={activeForm === 'join' ? 'active' : ''}
                    onClick={() => setActiveForm('join')}
                >
                    Join Group
                </button>
            </div>

            {/* Forms */}
            <div className="cp-forms">
                {/* Create Group Form */}
                <div className={`cp-form-section ${activeForm === 'create' ? 'highlight' : 'dim'}`}>
                    <h2>Create Group</h2>

                    <label>Group ID</label>
                    <input type="text" value={groupId} placeholder="Group ID" readOnly />
                    <button onClick={generateGroupId}>Generate Group ID</button>

                    <label>Your Name</label>
                    <input
                        type="text"
                        placeholder="Your Name"
                        value={formData.studentName}
                        onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                    />

                    <label>Roll No</label>
                    <input
                        type="text"
                        placeholder="Your Roll No"
                        value={formData.rollNo}
                        onChange={(e) => setFormData({ ...formData, rollNo: e.target.value })}
                    />

                    <label>Email</label>
                    <input
                        type="email"
                        placeholder="Your Email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />

                    <label>Phone No</label>
                    <input
                        type="text"
                        placeholder="Your Phone No"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />

                    <label>Project Type</label>
                    <input
                        type="text"
                        placeholder="e.g., Web, AI, Mobile App"
                        value={formData.projectType}
                        onChange={(e) => setFormData({ ...formData, projectType: e.target.value })}
                    />

                    <label>Select Supervisor</label>
                    <select
                        value={formData.supervisorEmail}
                        onChange={handleSupervisorChange}
                    >
                        <option value="">Select a Supervisor</option>
                        {supervisors.map((sup) => (
                            <option key={sup._id} value={sup.email}>
                                {sup.name}
                            </option>
                        ))}
                    </select>

                    <button onClick={handleCreateGroup}>Create Group</button>
                </div>

                {/* Join Group Form */}
                <div className={`cp-form-section ${activeForm === 'join' ? 'highlight' : 'dim'}`}>
                    <h2>Join Group</h2>

                    <label>Enter Group ID</label>
                    <input type="text" placeholder="Group ID" />

                    <label>Your Name</label>
                    <input type="text" placeholder="Your Name" />

                    <label>Roll No</label>
                    <input type="text" placeholder="Your Roll No" />

                    <label>Email</label>
                    <input type="email" placeholder="Your Email" />

                    <label>Phone No</label>
                    <input type="text" placeholder="Your Phone No" />

                    <button>Join Group</button>
                </div>
            </div>

            {/* ✅ Notification Popup - Now works with accepted/rejected */}
            {showPopup && (
                <div
                    className="notification-popup-overlay"
                    onClick={() => setShowPopup(false)}
                >
                    <div
                        className="notification-popup"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            className="close-btn"
                            onClick={(e) => {
                                e.stopPropagation();
                                setShowPopup(false);
                                setHasUnreadNotifications(false);
                            }}
                        >
                            ×
                        </button>

                        <h3>Notifications</h3>
                        {loading && <p>Loading...</p>}
                        {error && <p style={{ color: 'red' }}>{error}</p>}
                        {requests.length === 0 && !loading && <p>No new requests.</p>}

                        <div className="notification-list">
                            {requests.map((req) => (
                                <div key={req._id} className="request-card">
                                    <p><strong>Status:</strong> {req.status}</p>
                                    <p><strong>Group ID:</strong> {req.groupId}</p>
                                    <p><strong>Name:</strong> {req.name}</p>
                                    <p><strong>Roll No:</strong> {req.rollNo}</p>
                                    <p><strong>Email:</strong> {req.email}</p>
                                    <p><strong>Phone:</strong> {req.phone}</p>
                                    <p><strong>Project:</strong> {req.projectType}</p>
                                    <p><strong>Supervisor:</strong> {req.supervisor}</p>

                                    {req.status === 'accepted' && (
                                        <button
                                            className="ok-button"
                                            onClick={() => {
                                                setShowPopup(false);
                                                navigate('/student-dashboard');
                                            }}
                                        >
                                            OK
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default CreateProject;