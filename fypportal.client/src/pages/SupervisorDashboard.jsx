import React, { useState, useEffect } from 'react';
import './SupervisorDashboard.css';
import { FiBell } from 'react-icons/fi';
import { IoClose } from 'react-icons/io5';
import { useNavigate } from 'react-router-dom';


function SupervisorDashboard() {
    const [showPopup, setShowPopup] = useState(false);
    const [requests, setRequests] = useState([]);
    const [supervisorId, setSupervisorId] = useState('');
    const [loading, _setLoading] = useState(false);
    const [error, setError] = useState('');
    const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState('group1');
    const [groups, setGroups] = useState({});
    const navigate = useNavigate();
    const [submissions, setSubmissions] = useState([]);
    const [questions, setQuestions] = useState([]);


    const handleSeenAndDelete = async (id) => {
        try {
            const response = await fetch(`http://localhost:5000/api/grouprequests/mark-seen-and-delete/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
            });

            if (response.ok) {
                setRequests((prev) => prev.filter((req) => req._id !== id));
                setHasUnreadNotifications(requests.filter(req => req._id !== id).length > 1);
            } else {
                alert('Failed to mark seen and delete request');
            }
        } catch (err) {
            console.error('❌ Error marking seen and deleting request:', err);
            alert('Network error');
        }
    };



    useEffect(() => {
        const storedId = localStorage.getItem('supervisorId');
        console.log('✅ Supervisor ID from localStorage:', storedId);
        if (storedId) {
            // ❌ remove this line: const cleanId = storedId.replace('#', '');
            setSupervisorId(storedId.trim()); // ✅ set with # intact
        } else {
            setError('Supervisor ID not found. Please log in again.');
        }
    }, []);



    useEffect(() => {
        const fetchGroupData = async () => {
            console.log("Groups loaded:", groups);

            try {
                const encodedId = encodeURIComponent(supervisorId);
                const response = await fetch(`http://localhost:5000/api/acceptedgroups/supervisor/${encodedId}`);
                const data = await response.json();
         
                console.log('📩 Requests fetched:', data); // 👈 Add this line

                if (!Array.isArray(data)) {
                    console.error('❌ Expected array, got:', data);
                    setError('Invalid group data');
                    return;
                }

                const newGroups = {};
                data.forEach(entry => {
                    const key = entry.groupId.toLowerCase();
                    newGroups[key] = {
                        groupId: entry.groupId,
                        members: entry.members,
                        submissions: [],
                        projectType: entry.projectType
                    };
                });

                setGroups(newGroups);

            } catch (err) {
                console.error('Error fetching group data:', err);
                setError('Failed to load group data');
            }
        };

        if (supervisorId) {
            fetchGroupData();
        }
    }, [supervisorId]);

    useEffect(() => {
        const fetchRequests = async () => {
            if (!supervisorId) return;
            console.log('📩 Fetching requests for:', supervisorId);


            try {
                const encodedId = encodeURIComponent(supervisorId);
                const res = await fetch(`http://localhost:5000/api/grouprequests/${encodedId}`);

                const data = await res.json();

                setRequests(data);
                setHasUnreadNotifications(data.length > 0);
            } catch (err) {
                console.error('Error fetching requests:', err);
                setRequests([]);
                setHasUnreadNotifications(false);
            }
        };

        if (showPopup) {
            fetchRequests();
        }
    }, [showPopup, supervisorId]);

    useEffect(() => {
        const checkInitialRequests = async () => {
            if (!supervisorId) return;

            try {
                const encodedId = encodeURIComponent(supervisorId);
                const res = await fetch(`http://localhost:5000/api/grouprequests/${encodedId}`);

                const data = await res.json();

                if (res.ok && data.length > 0) {
                    setHasUnreadNotifications(true);
                }
            } catch (err) {
                console.error('Initial notification check failed:', err);
            }
        };

        checkInitialRequests();
    }, [supervisorId]);

    useEffect(() => {
        const keys = Object.keys(groups);
        if (keys.length > 0 && !selectedGroup) {
            setSelectedGroup(keys[0]);
        }
    }, [groups]);

    useEffect(() => {
        if (!supervisorId || !groups[selectedGroup]) return;

        const groupId = groups[selectedGroup].groupId;

        fetch(
            `http://localhost:5000/api/student-submissions/supervisor/${encodeURIComponent(
                supervisorId
            )}/group/${encodeURIComponent(groupId)}`
        )
            .then(res => res.json())
            .then(data => setSubmissions(data))
            .catch(() => setSubmissions([]));
    }, [supervisorId, selectedGroup, groups]);

    useEffect(() => {
        if (!supervisorId || !groups[selectedGroup]) return;

        const groupId = groups[selectedGroup].groupId;

        fetch(
            `http://localhost:5000/api/student-questions/supervisor/${encodeURIComponent(
                supervisorId
            )}/group/${encodeURIComponent(groupId)}`
        )
            .then(res => res.json())
            .then(data => setQuestions(data))
            .catch(() => setQuestions([]));
    }, [supervisorId, selectedGroup, groups]);



    const handleAccept = async (id) => {
        try {
            const response = await fetch(`http://localhost:5000/api/grouprequests/${id}/accept`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' }
            });

            if (response.ok) {
                alert('Request accepted successfully');
                setRequests(prev => prev.filter(req => req._id !== id));
                setHasUnreadNotifications(requests.filter(req => req._id !== id).length > 0);
            } else {
                const errorText = await response.text();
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
                setHasUnreadNotifications(requests.filter(req => req._id !== id).length > 0);
            } else {
                const errorData = await response.json();
                alert(errorData.message || 'Failed to reject request');
            }
        } catch (err) {
            console.error('Reject error:', err);
            alert('Network error');
        }
    };

    // ✅ Fix: Proper render fallback during loading or error
    if (!supervisorId && !error) {
        return <div style={{ padding: '20px', textAlign: 'center' }}>Loading Supervisor ID...</div>;
    }

    if (error) {
        return <div style={{ padding: '20px', color: 'red', textAlign: 'center' }}>{error}</div>;
    }

    return (

        <div className="supervisor-dashboard-wrapper">
            <div className="top-bar">
                <div className="page-title">Supervisor Dashboard</div>
                <div className="notification-wrapper" onClick={() => setShowPopup(true)}>
                    <FiBell size={24} className="notification-icon" />
                    {hasUnreadNotifications && <span className="notification-dot"></span>}
                </div>
            </div>

            <div className="group-tabs">
                {Object.entries(groups).map(([key, group]) => (
                    <button
                        key={key}
                        className={`group-tab ${selectedGroup === key ? 'active' : ''}`}
                        onClick={() => setSelectedGroup(key)}
                    >
                        {group.groupId || 'Unnamed Group'}
                    </button>
                ))}
            </div>

            <div className="dashboard-content cards-grid">

                {/* CARD 1 – PROJECT INFO */}
                <div className="dashboard-card">
                    <h3>Project Information</h3>
                    <p><strong>Title:</strong> {groups[selectedGroup]?.projectTitle || 'N/A'}</p>
                    <p><strong>Type:</strong> {groups[selectedGroup]?.projectType || 'N/A'}</p>
                </div>

                {/* CARD 2 – MEMBERS */}
                <div className="dashboard-card">
                    <h3>Group Members</h3>
                    {groups[selectedGroup]?.members?.length > 0 ? (
                        groups[selectedGroup].members.map((m, i) => (
                            <div key={i} className="card-item">
                                {m.name} ({m.rollNo})
                            </div>
                        ))
                    ) : (
                        <p>No members yet.</p>
                    )}
                </div>

                {/* CARD 3 – PROGRESS */}
                <div className="dashboard-card">
                    <h3>Members Progress</h3>
                    {groups[selectedGroup]?.members?.length > 0 ? (
                        groups[selectedGroup].members.map((m, i) => (
                            <button
                                key={i}
                                className="progress-link"
                                onClick={() =>
                                    navigate(`/student-progress/${m.name.replace(/\s+/g, '-').toLowerCase()}`)
                                }
                            >
                                {m.name} ({m.rollNo})
                            </button>
                        ))
                    ) : (
                        <p>No progress available.</p>
                    )}
                </div>


                {/* CARD 4 – SUBMISSIONS */}
                <div className="dashboard-card">
                    <h3>Recent Submissions</h3>
                    {submissions.length > 0 ? (
                        submissions.map((file, i) => (
                            <div key={i} className="card-item">
                                <strong>{file.filename}</strong>

                                <div style={{ marginTop: '6px' }}>
                                    <a
                                        href={`http://localhost:5000${file.fileUrl}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="open-btn"
                                    >
                                        Open
                                    </a>

                                    <a
                                        href={`http://localhost:5000/api/student-submissions/download/${file._id}`}
                                        className="download-btn"
                                    >
                                        Download
                                    </a>

                                </div>
                            </div>
                        ))
                    ) : (
                        <p>No documents submitted.</p>
                    )}

                </div>

                {/* CARD 5 – FEEDBACK */}
                <div className="dashboard-card">
                    <h3>Feedback</h3>
                    <input
                        type="text"
                        placeholder="Title"
                        className="feedback-input"
                    />
                    <input
                        type="text"
                        placeholder="Type"
                        className="feedback-input"
                    />
                    <button className="submit-btn">Submit</button>
                </div>

                {/* CARD 6 – STUDENT QUESTIONS */}
                <div className="dashboard-card">
                    <h3>Student Questions</h3>

                    {questions.length > 0 ? (
                        questions.map((q, i) => (
                            <div key={i} className="card-item">
                                <p>
                                    <strong>Roll No:</strong> {q.studentRollNo}
                                </p>

                                <p style={{ marginTop: '4px' }}>{q.question}</p>

                                <p style={{ fontSize: '12px', color: '#666', marginTop: '6px' }}>
                                    {new Date(q.createdAt).toLocaleString()}
                                </p>
                            </div>
                        ))
                    ) : (
                        <p>No questions asked yet.</p>
                    )}
                </div>


            </div>


            {showPopup && (
                <div className="notification-popup-overlay" onClick={() => setShowPopup(false)}>
                    <div className="notification-popup" onClick={(e) => e.stopPropagation()}>
                        <button className="close-btn" onClick={() => setShowPopup(false)}>
                            <IoClose size={20} />
                        </button>
                        <h3>Notifications</h3>

                        {loading && <p>Loading requests...</p>}
                        {error && <p style={{ color: 'red' }}>{error}</p>}
                        {requests.length === 0 && !loading && <p>No new requests.</p>}

                        <div className="notification-list">
                            {requests.map((req) => {
                                const member = req.members?.[0];

                                const showAcceptReject =
                                    req.type === 'supervisor' && member?.status !== 'joined';

                                const showOkButton =
                                    req.type === 'join' &&
                                    member?.status === 'accepted' &&
                                    member?.seen === false;


                                {
                                    showOkButton && (
                                        <button
                                            className="ok-btn"
                                            style={{ backgroundColor: 'green', color: 'white', marginLeft: '8px' }}
                                            onClick={async () => {
                                                try {
                                                    const res = await fetch('http://localhost:5000/api/grouprequests/notifications/mark-seen', {
                                                        method: 'POST',
                                                        headers: { 'Content-Type': 'application/json' },
                                                        body: JSON.stringify({
                                                            groupId: req.groupId,
                                                            rollNo: member?.rollNo
                                                        })
                                                    });

                                                    if (res.ok) {
                                                        alert('Notification cleared');
                                                        setRequests(prev => prev.filter(r => r._id !== req._id));
                                                        setHasUnreadNotifications(prev => prev && requests.filter(r => r._id !== req._id).length > 0);
                                                    } else {
                                                        const data = await res.json();
                                                        alert(data.message || 'Error removing notification');
                                                    }
                                                } catch (err) {
                                                    console.error('❌ Failed to dismiss notification', err);
                                                }
                                            }}
                                        >
                                            OK
                                        </button>
                                    )
                                }


                                return (
                                    <div key={req._id} className="request-card">
                                        {req.type === 'join' && member?.status === 'accepted' ? (
                                            <p>
                                                ✅ Student with Roll No <strong>{member?.rollNo}</strong> has joined <strong>Group {req.groupId}</strong>
                                            </p>
                                        ) : (
                                            <>
                                                <p><strong>Group ID:</strong> {req.groupId}</p>
                                                <p><strong>Name:</strong> {member?.name}</p>
                                                <p><strong>Roll No:</strong> {member?.rollNo}</p>
                                                <p><strong>Email:</strong> {member?.email}</p>
                                                <p><strong>Phone:</strong> {member?.phone}</p>
                                                <p><strong>Project:</strong> {req.projectType}</p>
                                                <p><strong>Project Title:</strong> {req.projectTitle}</p>
                                            </>
                                        )}



                                        <div className="request-actions">
                                            {showAcceptReject && (
                                                <>
                                                    <button onClick={() => handleAccept(req._id)}>Accept</button>
                                                    <button className="reject-btn" onClick={() => handleReject(req._id)}>Reject</button>
                                                </>
                                            )}

                                            {showOkButton && (
                                                <button
                                                    className="ok-btn"
                                                    style={{ backgroundColor: 'green', color: 'white', marginLeft: '8px' }}
                                                    onClick={() => handleSeenAndDelete(req._id)}
                                                >
                                                    OK
                                                </button>
                                            )}
                                        </div>

                                    </div>
                                );
                            })}


                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default SupervisorDashboard;
