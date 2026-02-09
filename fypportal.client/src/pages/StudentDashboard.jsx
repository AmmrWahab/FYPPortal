import React, { useEffect, useState } from 'react';
import './StudentDashboard.css';
import comsatsLogo from '../COMSATS.png';
import { useNavigate } from 'react-router-dom';
import { FaBell, FaBars, FaArrowLeft } from 'react-icons/fa';



function StudentDashboard() {
    const [groupData, setGroupData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [notInGroup, setNotInGroup] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const [notificationLoading, setNotificationLoading] = useState(false);
    const navigate = useNavigate();
    const [hasNotifications, setHasNotifications] = useState(false);
    const [actionMessage, setActionMessage] = useState('');
    const [showMenu, setShowMenu] = useState(false);
    const [menuView, setMenuView] = useState('main'); 
    const [hodNotifications, setHodNotifications] = useState([]);
    const [selectedHodNote, setSelectedHodNote] = useState(null);
    const [showHodPopup, setShowHodPopup] = useState(false);
    const [hodDocuments, setHodDocuments] = useState([]);
    const [selectedFile, setSelectedFile] = useState(null);
    const [questionText, setQuestionText] = useState('');





    const handleAccept = async (request) => {
        const member = request.members[0];
        const groupId = request.groupId;
        const leaderRollNo = localStorage.getItem('studentRollNo');

        console.group("✅ [handleAccept] Starting to accept student join request");
        console.log("📥 Request:", request);
        console.log("👤 Leader Roll No:", leaderRollNo);
        console.log("👥 Member to add:", member);
        console.log("🆔 Group ID:", groupId);

        try {
            // 🔍 Step 1: Fetch current group info
            console.log("🔍 Fetching group data from API...");
            const groupRes = await fetch(`http://localhost:5000/api/acceptedgroups/group/${encodeURIComponent(groupId)}`);

            if (!groupRes.ok) {
                const errText = await groupRes.text();
                let errorMessage = `HTTP ${groupRes.status}: Failed to load group`;
                let parsedError = {};

                try {
                    parsedError = JSON.parse(errText);
                    console.warn("⚠️ Server returned error response:", parsedError);
                    errorMessage = parsedError.message || errorMessage;
                } catch (parseError) {
                    console.error("💥 Raw server error (not JSON):", parseError);
                }

                throw new Error(errorMessage);
            }

            const groupData = await groupRes.json();
            console.log("📦 Fetched group data:", groupData);

            if (!groupData || !groupData.members || !Array.isArray(groupData.members)) {
                console.error("❌ Invalid or missing members in group data");
                throw new Error("Invalid group data received — missing members list");
            }

            const currentCount = groupData.members.length;
            console.log(`👥 Current member count: ${currentCount}`);

            // 🔍 Step 2: Fetch settings
            const settingsRes = await fetch('http://localhost:5000/api/settings');
            if (!settingsRes.ok) throw new Error("Failed to load settings");

            const settingsData = await settingsRes.json();
            console.log("📋 Settings received:", settingsData);

            const defaultLimit = groupData.projectType?.trim().toUpperCase() === 'SD' ? 3 : 2;
            const studentLimit = settingsData.students_per_group_limit || defaultLimit;

            if (currentCount >= studentLimit) {
                const errorMsg = `❌ Cannot accept: Group is full (max ${studentLimit} members).`;
                console.warn(errorMsg);
                setActionMessage(errorMsg);
                return;
            }

            // ✅ Step 3: Send accept request
            const acceptRes = await fetch('http://localhost:5000/api/grouprequests/accept-join', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ groupId, member, leaderRollNo })
            });

            const result = await acceptRes.json();

            if (acceptRes.ok) {
                console.log("✅ Success:", result.message);
                setActionMessage(result.message); // Show success
                setJoinRequests(prev => prev.filter(r => r._id !== request._id));
                setHasNotifications(joinRequests.filter(r => r._id !== request._id).length > 0);

                // Optional: Clear message after 5 seconds
                setTimeout(() => setActionMessage(''), 5000);
            } else {
                const errorMsg = result.message || `Server error (${acceptRes.status})`;
                console.error("❌ Backend rejection:", errorMsg);
                setActionMessage(errorMsg);
            }

        } catch (err) {
            console.error("🔥 Critical error in handleAccept:", err);
            setActionMessage(`🚨 ${err.message}`);
        } finally {
            console.groupEnd();
        }
    };




    const handleReject = async (request) => {
        const member = request.members[0];
        try {
            const res = await fetch('http://localhost:5000/api/grouprequests/reject-join', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    groupId: request.groupId,
                    rollNo: member.rollNo,
                    leaderRollNo: request.leaderRollNo // ✅ ADD THIS
                })
            });

            let data;
            try {
                data = await res.json();
            } catch (jsonErr) {
                console.warn("⚠️ Could not parse JSON response:", jsonErr);
            }

            if (res.status === 200 || res.status === 201) {
                setActionMessage("🗙 Join request rejected.");
                setTimeout(() => setActionMessage(''), 3000);
                const updated = joinRequests.filter((r) => r._id !== request._id);
                setJoinRequests(updated);
                setHasNotifications(updated.length > 0);
            } else {
                alert("❌ " + (data?.message || 'Server error while rejecting.'));
            }
        } catch (err) {
            console.error('❌ Reject error:', err);
            setActionMessage("🚨 Failed to reject request.");
        }
    };



    useEffect(() => {
        const fetchHODNotifications = async () => {
            try {
                const res = await fetch('http://localhost:5000/api/hod-notifications/all');
                const data = await res.json();
                setHodNotifications(data || []);
            } catch (err) {
                console.error('Failed to load HOD notifications');
            }
        };

        fetchHODNotifications();
    }, []);


    useEffect(() => {
        const fetchHodDocs = async () => {
            try {
                const res = await fetch('http://localhost:5000/api/hod-documents/all');
                const data = await res.json();
                setHodDocuments(data || []);
            } catch (err) {
                console.error('Failed to load HOD documents');
            }
        };
        fetchHodDocs();
    }, []);


    useEffect(() => {
        const storedRollNo = localStorage.getItem('studentRollNo');
        if (!storedRollNo) return navigate('/student');

        const fetchGroupData = async () => {
            try {
                const res = await fetch(`http://localhost:5000/api/acceptedgroups/${encodeURIComponent(storedRollNo)}`);
                const data = await res.json();

                if (!data || !data.found || !data.data) {
                    setNotInGroup(true);
                } else {
                    setGroupData(data.data);
                }
            } catch (err) {
                console.error('Failed to fetch group data:', err);
                setNotInGroup(true);
            } finally {
                setLoading(false);
            }
        };

        fetchGroupData();
    }, [navigate]);

    const [joinRequests, setJoinRequests] = useState([]);

    useEffect(() => {
        if (!groupData?.groupId) return;

        const fetchJoinRequests = async () => {
            try {
                setNotificationLoading(true);
                const res = await fetch(`http://localhost:5000/api/grouprequests/notifications/${encodeURIComponent(groupData.groupId)}`);
                const data = await res.json();
                console.log("📥 Join requests:", data);
                console.log("Sending groupId for notification:", groupData.groupId);
                setJoinRequests(data || []);
                setHasNotifications((data && data.length > 0)); // ✅ set red dot status
            } catch (err) {
                console.error('Failed to load join requests:', err);
            } finally {
                setNotificationLoading(false);
            }
        };

        fetchJoinRequests();
    }, [groupData]);



    // Prevent back button from navigating to /create-project
    useEffect(() => {
        const handlePopState = () => {
            // Push user forward again
            window.history.go(1);
        };

        window.history.pushState(null, null, window.location.href);
        window.addEventListener('popstate', handlePopState);

        return () => {
            window.removeEventListener('popstate', handlePopState);
        };
    }, []);


    const handleStudentClick = (rollNo) => {
        if (rollNo) navigate(`/student-progress/${rollNo}`);
    };

    if (loading) return <div className="student-dashboard-wrapper"><h2>Loading group info...</h2></div>;

    if (notInGroup) {
        return (
            <div className="student-dashboard-wrapper">
                <h2>Welcome, {localStorage.getItem('studentName')}</h2>
                <p>You are not currently in any accepted group.</p>
                <button onClick={() => navigate('/create-project')}>Create New Group</button>
            </div>
        );
    }

    return (
        <div className="student-dashboard">
            {/* Top Strip */}
            <div className="top-strip">
                <div className="strip-content">
                    <img src={comsatsLogo} alt="COMSATS Logo" className="comsats-logo" />
                    <span className="comsats-text">COMSATS University Sahiwal</span>
                </div>
                <div className="top-icons">
                    {/* Bell */}
                    <div
                        className="notification-icon"
                        onClick={() => setShowNotifications(!showNotifications)}
                        style={{ position: 'relative' }}
                    >
                        <FaBell color="white" size={24} />
                        {hasNotifications && (
                            <span className="red-dot"></span>
                        )}
                    </div>

                    {/* ☰ Menu */}
                    <div
                        className="menu-icon"
                        onClick={() => {
                            setShowMenu(!showMenu);
                            setMenuView('main');
                        }}
                    >
                        <FaBars color="white" size={22} />
                    </div>
                </div>

                {showMenu && (
                    <div className="menu-dropdown">
                        {menuView !== 'main' && (
                            <button className="back-btn" onClick={() => setMenuView('main')}>
                                <FaArrowLeft /> Back
                            </button>
                        )}

                        {menuView === 'main' && (
                            <>
                                <button onClick={() => setMenuView('supervisorNotifications')}>
                                    Notifications from Supervisor
                                </button>
                                <button onClick={() => setMenuView('hodNotifications')}>
                                    Notifications from HOD
                                </button>
                                <button onClick={() => setMenuView('hodDocs')}>
                                    Documents from HOD
                                </button>
                                <button onClick={() => setMenuView('supervisorDocs')}>
                                    Documents from Supervisor
                                </button>
                            </>
                        )}

                        {menuView === 'supervisorNotifications' && (
                            <div className="menu-content">
                                <h4>Supervisor Notifications</h4>
                                <p>• Group approved</p>
                                <p>• Supervisor added remarks</p>
                                <p>• Meeting scheduled</p>
                            </div>
                        )}

                        {menuView === 'hodNotifications' && (
                            <div className="menu-content">
                                <h4>📢 Notifications from HOD</h4>

                                {hodNotifications.length === 0 ? (
                                    <p>No notifications from HOD</p>
                                ) : (
                                    hodNotifications.map((n, i) => (
                                        <div
                                            key={i}
                                            className="menu-notification-title"
                                            onClick={() => {
                                                setSelectedHodNote(n);
                                                setShowHodPopup(true);
                                            }}
                                        >
                                            {n.title}
                                        </div>
                                    ))
                                )}
                            </div>
                        )}



                        {menuView === 'hodDocs' && (
                            <div className="menu-content">
                                <h4>📄 Documents from HOD</h4>

                                {hodDocuments.length === 0 ? (
                                    <p>No documents uploaded</p>
                                ) : (
                                    hodDocuments.map((doc, i) => (
                                        <div key={i} className="menu-doc-card">
                                            <span className="doc-name">{doc.filename}</span>

                                            <div className="doc-actions">
                                                <a
                                                    href={`http://localhost:5000${doc.fileUrl}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="open-btn"
                                                >
                                                    Open
                                                </a>

                                                <a
                                                    href={`http://localhost:5000/api/hod-documents/download/${doc._id}`}
                                                    className="download-btn"
                                                >
                                                    Download
                                                </a>


                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}


                        {menuView === 'supervisorDocs' && (
                            <div className="menu-content">
                                <h4>Documents from Supervisor</h4>
                                <p>• Proposal Feedback.pdf</p>
                            </div>
                        )}
                    </div>
                )}

            </div>

            {showHodPopup && selectedHodNote && (
                <div className="notification-popup-overlay" onClick={() => setShowHodPopup(false)}>
                    <div className="notification-popup" onClick={(e) => e.stopPropagation()}>
                        <button className="close-btn" onClick={() => setShowHodPopup(false)}>✖</button>
                        <h3>{selectedHodNote.title}</h3>
                        <p style={{ marginTop: '10px' }}>
                            {selectedHodNote.message}
                        </p>
                    </div>
                </div>
            )}


            {/* Notifications */}
            {showNotifications && (
                <div className="notification-popup-overlay" onClick={() => setShowNotifications(false)}>
                    <div className="notification-popup" onClick={(e) => e.stopPropagation()}>
                        <button className="close-btn" onClick={() => setShowNotifications(false)}>✖</button>
                        <h3>Notifications</h3>
                        

                        {/* 🔔 Supervisor / Join Requests */}
                        {notificationLoading ? (
                            <p>🔄 Loading notifications...</p>
                        ) : joinRequests.length === 0 ? (
                            <p>📬 No new notifications</p>
                        ) : (
                                    joinRequests.map((req, idx) => (
                                        <div key={idx} className="request-card">
                                            <p><strong>🔔 Join Request:</strong></p>
                                            {req.members && req.members.length > 0 ? (
                                                <>
                                                    <p><strong>Name:</strong> {req.members[0].name}</p>
                                                    <p><strong>Roll No:</strong> {req.members[0].rollNo}</p>
                                                    <p><strong>Email:</strong> {req.members[0].email}</p>
                                                    <p><strong>Phone:</strong> {req.members[0].phone}</p>

                                                    {localStorage.getItem('studentRollNo') === req.leaderRollNo ? (
                                                        <div style={{ marginTop: '10px' }}>
                                                            <button className="accept-btn" onClick={() => handleAccept(req)}>Accept</button>
                                                            <button className="reject-btn" onClick={() => handleReject(req)}>Reject</button>

                                                            
                                                            {actionMessage && (
                                                                <p style={{
                                                                    margin: '8px 0 0 0',
                                                                    padding: '8px',
                                                                    fontSize: '14px',
                                                                    color: actionMessage.includes('❌') || actionMessage.includes('🚨') || actionMessage.includes('Cannot')
                                                                        ? '#d32f2f'
                                                                        : actionMessage.includes('✓') || actionMessage.includes('success')
                                                                            ? '#2e7d32'
                                                                            : '#000',
                                                                    backgroundColor: actionMessage.includes('❌') || actionMessage.includes('🚨')
                                                                        ? '#ffebee'
                                                                        : actionMessage.includes('✅') || actionMessage.includes('success')
                                                                            ? '#e8f5e8'
                                                                            : 'transparent',
                                                                    border: actionMessage.includes('❌') || actionMessage.includes('🚨')
                                                                        ? '1px solid #ffcdd2'
                                                                        : actionMessage.includes('✅')
                                                                            ? '1px solid #c8e6c9'
                                                                            : 'none',
                                                                    borderRadius: '4px'
                                                                }}>
                                                                    {actionMessage}
                                                                </p>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <p><em>Only group leader can respond</em></p>
                                                    )}

                                                </>
                                            ) : (
                                                <p>⚠️ Invalid request data</p>
                                            )}
                                        </div>
                                    ))

                        )}

                    </div>
                </div>
            )}

            {/* Heading */}
            <div className="sub-heading">
                <h2>Student Dashboard</h2>
            </div>

            <div className="student-dashboard-wrapper">
                {/* Group Details */}
                <div className="card">
                    <h3>Group Details</h3>
                    <p><strong>Group ID:</strong> {groupData.groupId || 'N/A'}</p>
                    <p><strong>Project Title:</strong> {groupData.projectTitle || 'N/A'}</p>
                    <p><strong>Project Type:</strong> {groupData.projectType || 'N/A'}</p>
                </div>

                {/* Members */}
                <div className="card">
                    <h3>Members</h3>
                    <div style={{ display: 'flex', gap: '50px' }}>
                        {/* Name Column */}
                        <div>
                            <strong>Name</strong>
                            <ul>
                                {groupData.members.map((member, idx) => (
                                    <li key={idx}>{member.name}</li>
                                ))}
                            </ul>
                        </div>

                        {/* Roll No Column */}
                        <div>
                            <strong>Roll No</strong>
                            <ul>
                                {groupData.members.map((member, idx) => (
                                    <li key={idx}>{member.rollNo}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                   

                </div>

                {/* Supervisor */}
                <div className="card">
                    <h3>Supervisor</h3>
                    <p><strong>ID:</strong> {groupData.supervisorId || '---'}</p>
                    <p><strong>Name:</strong> {groupData.supervisor || '---'}</p>
                    <p><strong>Email:</strong> {groupData.supervisorEmail || '---'}</p>
                </div>

                {/* Members Progress */}
                <div className="card">
                    <h3>Members Progress</h3>
                    <ul>
                        {groupData.members.map((member, idx) => (
                            <li
                                key={idx}
                                className="clickable-roll"
                                onClick={() => handleStudentClick(member.rollNo)}
                            >
                                {member.rollNo}
                            </li>
                        ))}
                    </ul>

                </div>

                {/* Upload Document */}
                <div className="card">
                    <h3>Upload Document</h3>

                    <input
                        type="file"
                        onChange={(e) => setSelectedFile(e.target.files[0])}
                    />

                    <button
                        onClick={async () => {
                            if (!selectedFile) return alert('Select file first');

                            const formData = new FormData();
                            formData.append('file', selectedFile);
                            formData.append('groupId', groupData.groupId);
                            formData.append('supervisorId', groupData.supervisorId);
                            formData.append('studentRollNo', localStorage.getItem('studentRollNo'));

                            await fetch('http://localhost:5000/api/student-submissions/upload', {
                                method: 'POST',
                                body: formData
                            });

                            alert('Uploaded successfully');
                        }}
                    >
                        Submit
                    </button>
                </div>


                {/* Ask Question */}
                <div className="card">
                    <h3>Ask a Question</h3>

                    <textarea
                        rows={4}
                        placeholder="Write your question here..."
                        value={questionText}
                        onChange={(e) => setQuestionText(e.target.value)}
                    />

                    <button
                        onClick={async () => {
                            if (!questionText.trim()) {
                                return alert('Question cannot be empty');
                            }

                            await fetch('http://localhost:5000/api/student-questions/ask', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    groupId: groupData.groupId,
                                    supervisorId: groupData.supervisorId,
                                   
                                    studentRollNo: localStorage.getItem('studentRollNo'),
                                    question: questionText
                                })
                            });

                            setQuestionText('');
                            alert('Question sent to supervisor');
                        }}
                    >
                        Submit
                    </button>
                </div>


               
            </div>
        </div>
    );
}

export default StudentDashboard;
