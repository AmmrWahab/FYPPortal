import React, { useState, useEffect } from 'react';
import './SupervisorDashboard.css';
import { FiBell } from 'react-icons/fi';
import { IoClose } from 'react-icons/io5';

function SupervisorDashboard() {
    const [showPopup, setShowPopup] = useState(false);
    const [requests, setRequests] = useState([]);
    const [supervisorId, setSupervisorId] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [hasUnreadNotifications, setHasUnreadNotifications] = useState(true); // 🔴 Notification dot control
    const [selectedGroup, setSelectedGroup] = useState('group1');
    const [groups, setGroups] = useState({
        group1: { members: [], submissions: [] },
        group2: { members: [], submissions: [] },
        group3: { members: [], submissions: [] }
    });

    // Fetch supervisorId from localStorage after login
    useEffect(() => {
        const storedId = localStorage.getItem('supervisorId');
        if (storedId) {
            setSupervisorId(storedId);
        } else {
            setError('Supervisor ID not found. Please log in again.');
        }

        fetchGroupData();
    }, []);

    const fetchGroupData = async () => {
        try {
            const response = await fetch(`http://localhost:5000/api/grouprequests/${supervisorId}`);
            const data = await response.json();

            const newGroups = {
                group1: { members: [], submissions: [] },
                group2: { members: [], submissions: [] },
                group3: { members: [], submissions: [] }
            };

            data.forEach(req => {
                const groupName = req.groupId.toLowerCase(); // assuming groupId is like "GROUP1"
                if (!newGroups[groupName]) return;
                newGroups[groupName].members.push(req.name);
            });

            setGroups(newGroups);
        } catch (err) {
            console.error('Failed to load group data:', err);
        }
    };

    // Load notifications when popup opens
    useEffect(() => {
        if (showPopup && supervisorId) {
            setLoading(true);
            fetch(`http://localhost:5000/api/grouprequests/${supervisorId}`)
                .then(res => res.json())
                .then(data => {
                    setRequests(data);
                    setHasUnreadNotifications(data.length > 0);
                    setLoading(false);
                })
                .catch(err => {
                    console.error('Error loading requests:', err);
                    setError('Failed to load notifications');
                    setLoading(false);
                });
        }
    }, [showPopup, supervisorId]);

    const handleAccept = async (id) => {
        try {
            const response = await fetch(`http://localhost:5000/api/grouprequests/${id}/accept`, {
                method: 'PATCH', // ✅ Changed from PUT
                headers: { 'Content-Type': 'application/json' }
            });

            if (response.ok) {
                alert('Request accepted successfully');
                setRequests(prev => prev.filter(req => req._id !== id));
            } else {
                const errorText = await response.text(); // fallback
                let errorMessage = 'Failed to accept request';
                try {
                    const errorJson = JSON.parse(errorText);
                    errorMessage = errorJson.message || errorMessage;
                } catch { }
                alert(errorMessage);
            }
        } catch (err) {
            console.error('Accept error:', err);
            alert('Network error. Could not accept.');
        }
    };

    const handleReject = async (id) => {
        try {
            const response = await fetch(`http://localhost:5000/api/grouprequests/${id}/reject`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
            });

            if (response.ok) {
                alert(`Rejected group with ID: ${id}`);
                setRequests((prev) => prev.filter((req) => req._id !== id));
            } else {
                const errorData = await response.json();
                alert(errorData.message || 'Failed to reject request');
            }
        } catch (err) {
            console.error('Reject error:', err);
            alert('Network error');
        }
    };

    return (
        <div className="supervisor-dashboard-wrapper">
            {/* Top Bar */}
            <div className="top-bar">
                <div className="page-title">Supervisor Dashboard</div>
                <div
                    className="notification-wrapper"
                    onClick={() => setShowPopup(true)}
                >
                    <FiBell size={24} className="notification-icon" />
                    {hasUnreadNotifications && <span className="notification-dot"></span>}
                </div>
            </div>

            {/* Group Tabs */}
            <div className="group-tabs">
                <button
                    className={`group-tab ${selectedGroup === 'group1' ? 'active' : ''}`}
                    onClick={() => setSelectedGroup('group1')}
                >
                    Group 1
                </button>
                <button
                    className={`group-tab ${selectedGroup === 'group2' ? 'active' : ''}`}
                    onClick={() => setSelectedGroup('group2')}
                >
                    Group 2
                </button>
                <button
                    className={`group-tab ${selectedGroup === 'group3' ? 'active' : ''}`}
                    onClick={() => setSelectedGroup('group3')}
                >
                    Group 3
                </button>
            </div>

            {/* Main Content */}
            <div className="dashboard-content">
                {/* Members Section */}
                <div className="section">
                    <h3>Members Name</h3>
                    <div className="members-box">
                        {groups[selectedGroup].members.map((member, index) => (
                            <div key={index} className="member-item">
                                {member}
                            </div>
                        ))}
                        {groups[selectedGroup].members.length === 0 && <p>No members yet.</p>}
                    </div>
                </div>

                {/* Members Progress Section */}
                <div className="section">
                    <h3>Members Progress</h3>
                    <div className="progress-box">
                        {groups[selectedGroup].members.map((member, index) => (
                            <div key={index} className="progress-item">
                                <span>{member}</span>
                                <button className="details-btn">Details</button>
                            </div>
                        ))}
                        {groups[selectedGroup].members.length === 0 && <p>No progress to show.</p>}
                    </div>
                </div>

                {/* Recent Submissions Section */}
                <div className="section">
                    <h3>Recent Submissions</h3>
                    <div className="submission-box">
                        {groups[selectedGroup].submissions.length > 0 ? (
                            groups[selectedGroup].submissions.map((file, index) => (
                                <div key={index} className="submission-item">
                                    <a href="#" download>{file}</a>
                                </div>
                            ))
                        ) : (
                            <p>No documents submitted yet.</p>
                        )}
                    </div>
                </div>

                {/* Feedback Section */}
                <div className="section">
                    <h3>Feedback</h3>
                    <textarea
                        className="feedback-textarea"
                        placeholder="Write your feedback here..."
                    ></textarea>
                    <button className="submit-btn">Submit Feedback</button>
                </div>
            </div>

            {/* Notification Popup */}
            {showPopup && (
                <div
                    className="notification-popup-overlay"
                    onClick={() => {
                        setShowPopup(false);
                        setHasUnreadNotifications(false); // ✅ Remove dot after closing popup
                    }}
                >
                    <div
                        className="notification-popup"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            className="close-btn"
                            onClick={() => {
                                setShowPopup(false);
                                setHasUnreadNotifications(false); // ✅ Remove dot on close
                            }}
                        >
                            <IoClose size={20} />
                        </button>
                        <h3>Notifications</h3>

                        {loading && <p>Loading requests...</p>}
                        {error && <p style={{ color: 'red' }}>{error}</p>}
                        {requests.length === 0 && !loading && <p>No new requests.</p>}

                        <div className="notification-list">
                            {requests.map((req) => (
                                <div key={req._id} className="request-card">
                                    <p><strong>Group ID:</strong> {req.groupId}</p>
                                    <p><strong>Name:</strong> {req.name}</p>
                                    <p><strong>Roll No:</strong> {req.rollNo}</p>
                                    <p><strong>Email:</strong> {req.email}</p>
                                    <p><strong>Phone:</strong> {req.phone}</p>
                                    <p><strong>Project:</strong> {req.projectType}</p>
                                    <div className="request-actions">
                                        <button onClick={() => handleAccept(req._id)}>Accept</button>
                                        <button
                                            className="reject-btn"
                                            onClick={() => handleReject(req._id)}
                                        >
                                            Reject
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default SupervisorDashboard;