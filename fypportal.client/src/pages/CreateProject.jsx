import React, { useState, useEffect, useCallback } from 'react';
import './CreateProject.css';
import comsatsLogo from '../COMSATS.png';
import { FaBell } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

/**
 * LimitWarning Component: Displays a warning if a supervisor has reached their group limit.
 * @param {object} props - Component props.
 * @param {string} props.supervisorId - The ID of the supervisor to check the limit for.
 */
function LimitWarning({ supervisorId }) {
    const [limitReached, setLimitReached] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!supervisorId) {
            setLimitReached(false);
            return;
        }

        const checkLimit = async () => {
            setLoading(true);
            try {
                console.log("🔍 Checking limit for supervisorId:", supervisorId); // 🔥 Log this!

                const res = await fetch(
                    `http://localhost:5000/api/acceptedgroups/supervisor/${encodeURIComponent(supervisorId)}/limit-check`
                );

                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }

                const data = await res.json();
                console.log("📦 Limit check response:", data); // 🔥 See what you get

                setLimitReached(data.limitReached);
            } catch (err) {
                console.error("❌ Failed to check supervisor limit:", err);
                setLimitReached(false); // Assume OK on error
            } finally {
                setLoading(false);
            }
        };

        checkLimit();
    }, [supervisorId]);

    if (loading) {
        return (
            <p style={{ color: '#777', fontSize: '14px', margin: '5px 0' }}>
                🔎 Checking supervisor availability...
            </p>
        );
    }

    if (limitReached) {
        return (
            <p style={{
                color: '#d32f2f',
                fontSize: '14px',
                margin: '5px 0 0 0',
                padding: '8px',
                backgroundColor: '#ffebee',
                border: '1px solid #ef9a9a',
                borderRadius: '4px'
            }}>
                ⚠️ This supervisor has reached the maximum number of groups.
            </p>
        );
    }

    return null;
}

/**
 * CreateProject Component: Allows students to create a new project group or join an existing one.
 */
function CreateProject() {
    const navigate = useNavigate();

    // State for form visibility and data
    const [activeForm, setActiveForm] = useState(null); // 'create' or 'join'
    const [groupId, setGroupId] = useState('');
    const [formData, setFormData] = useState({
        studentName: '',
        rollNo: '',
        email: '',
        phone: '',
        projectTitle: '',
        projectType: '',
        supervisorEmail: '',
        supervisorName: '',
        supervisorId: ''
    });




    const [joinData, setJoinData] = useState({
        groupId: '',
        name: '',
        email: '',
        phone: '',
        rollNo: ''
    });


    // 🔍 Real-time group validation state
    const [groupStatus, setGroupStatus] = useState('');
    const [groupError, setGroupError] = useState('');
    const [groupLimit, setGroupLimit] = useState(null);
    const [currentCount, setCurrentCount] = useState(0);

    // State for supervisors and notifications
    const [supervisors, setSupervisors] = useState([]);
    const [requests, setRequests] = useState([]);
    const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);

    // State for UI feedback
    const [createError, setCreateError] = useState('');
    const [createSuccess, setCreateSuccess] = useState('');
    const [joinError, setJoinError] = useState('');
    const [joinSuccess, setJoinSuccess] = useState('');
    const [showPopup, setShowPopup] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [limitMessages, setLimitMessages] = useState({});
    const [loadingStates, setLoadingStates] = useState({});
    const [supervisorLimitReached, setSupervisorLimitReached] = useState(false);

    // Get the current student's roll number from local storage
    const currentStudentRollNo = localStorage.getItem('studentRollNo');



    // Effect to redirect if roll number is not found
    useEffect(() => {
        if (!currentStudentRollNo) {
            navigate('/student');
        }
    }, [currentStudentRollNo, navigate]);

    // Effect to load supervisors
    useEffect(() => {
        const fetchSupervisors = async () => {
            try {
                const res = await fetch('http://localhost:5000/api/supervisors');
                if (!res.ok) {
                    throw new Error(`HTTP error! status: ${res.status}`);
                }
                const data = await res.json();
                setSupervisors(data);
            } catch (err) {
                console.error('Error loading supervisors:', err);
            }
        };
        fetchSupervisors();
    }, []);


    // 🔍 Real-time check: Is supervisor at max group limit?
    useEffect(() => {
        const checkLimit = async () => {
            if (!formData.supervisorId) {
                setSupervisorLimitReached(false);
                return;
            }

            try {
                const res = await fetch(
                    `http://localhost:5000/api/acceptedgroups/supervisor/${formData.supervisorId}/limit-check`
                );
                const data = await res.json();
                setSupervisorLimitReached(data.limitReached || false);
            } catch (err) {
                console.error("Failed to check supervisor limit:", err);
                setSupervisorLimitReached(false); // Assume OK if error
            }
        };

        checkLimit();
    }, [formData.supervisorId]);

    // Function to fetch notifications
    const fetchNotifications = useCallback(async () => {
        if (!currentStudentRollNo) {
            setLoading(false);
            return;
        }

        setLoading(true);
        setError('');
        try {
            const res = await fetch(`http://localhost:5000/api/students/check-group?rollNo=${encodeURIComponent(currentStudentRollNo)}`);
            if (!res.ok) {
                throw new Error(`HTTP error! status: ${res.status}`);
            }
            const data = await res.json();

            if (!Array.isArray(data)) {
                setRequests([]);
                setHasUnreadNotifications(false);
                setError('Unexpected response format from server');
                return;
            }

            // Filter relevant notifications: accepted/rejected, not expired, not seen
            const relevantRequests = data.flatMap(req => {
                const matchingMembers = req.members.filter(m =>
                    m.rollNo === currentStudentRollNo &&
                    ['accepted', 'rejected'].includes(m.status) &&
                    !m.expired  // ✅ Keep showing until EXPIRED
                    // ❌ Removed: !m.seen
                );
                return matchingMembers.map(member => ({
                    ...req,
                    student: {
                        name: member.name,
                        rollNo: member.rollNo,
                        status: member.status
                    },
                    _id: req._id.toString() + '-' + member.rollNo // Unique key for rendering
                }));
            });

            setRequests(relevantRequests);
            setHasUnreadNotifications(relevantRequests.length > 0);
        } catch (err) {
            setError('Failed to load notifications.');
            console.error('Notification fetch failed:', err);
        } finally {
            setLoading(false);
        }
    }, [currentStudentRollNo]);

    // Effect to load notifications on component mount and when popup state changes
    useEffect(() => {
        fetchNotifications();
        // Mark notifications as seen when the popup is opened
        if (showPopup && currentStudentRollNo) {
            fetch(`http://localhost:5000/api/grouprequests/mark-seen/${currentStudentRollNo}`, {
                method: 'PATCH'
            })
                .then(res => res.json())
                .then(data => console.log('👁️ Marked notifications as seen:', data))
                .catch(err => console.error('❌ Failed to mark notifications as seen:', err));
        }
    }, [showPopup, fetchNotifications, currentStudentRollNo]);

    // 🔍 Real-time group validator
    useEffect(() => {
        const { groupId } = joinData;
        if (!groupId) {
            setGroupStatus('');
            setGroupError('');
            setGroupLimit(null);
            setCurrentCount(0);
            return;
        }

        const validateGroup = async () => {
            setGroupStatus('Checking...');
            setGroupError('');

            try {
                // 🔎 Fetch group by groupId
                const response = await fetch(
                    `http://localhost:5000/api/acceptedgroups/group/${encodeURIComponent(groupId.trim())}`
                );

                if (!response.ok) {
                    if (response.status === 404) {
                        setGroupError('⚠️ Group not found');
                    } else {
                        setGroupError(`⚠️ Error ${response.status}: Could not load group`);
                    }
                    setGroupStatus('');
                    return;
                }

                const group = await response.json();

                // Extract member count and project type
                const members = Array.isArray(group.members) ? group.members : [];
                const count = members.length;
                const projectType = group.projectType?.trim().toUpperCase();
                const defaultLimit = projectType === 'SD' ? 3 : 2;

                // Fetch settings for system-wide limit
                const settingsRes = await fetch('http://localhost:5000/api/settings');
                const settingsData = await settingsRes.json();
                const maxMembers = settingsData.students_per_group_limit || defaultLimit;

                // Update UI
                setCurrentCount(count);
                setGroupLimit(maxMembers);

                if (count >= maxMembers) {
                    setGroupError(`❌ This group is full (${count}/${maxMembers} members)`);
                    setGroupStatus('full');
                } else {
                    setGroupStatus('open');
                    setGroupError('');
                }

            } catch (err) {
                console.error("Network error checking group:", err);
                setGroupError('⚠️ Network error while checking group');
                setGroupStatus('');
            }
        };

        // Debounce API calls
        const delayDebounce = setTimeout(validateGroup, 800);
        return () => clearTimeout(delayDebounce);

    }, [joinData.groupId]);

    /**
     * Generates a unique group ID.
     */
    const generateGroupId = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const digits = Math.floor(100 + Math.random() * 900);
        const letter = chars[Math.floor(Math.random() * chars.length)];
        const id = `#${digits}${letter}`;
        setGroupId(id);
    };

    /**
     * Handles changes in the supervisor select input, updating form data with supervisor details.
     * @param {object} e - The event object.
     */
    const handleSupervisorChange = (e) => {
        const selectedEmail = e.target.value;
        const selectedSupervisor = supervisors.find(sup => sup.email === selectedEmail);

        if (selectedSupervisor) {
            setFormData({
                ...formData,
                supervisorEmail: selectedEmail,
                supervisorName: selectedSupervisor.name,        // ✅ Add this line
                supervisorId: selectedSupervisor.supervisorId || selectedSupervisor.id || selectedSupervisor._id
            });
        } else {
            setFormData({
                ...formData,
                supervisorEmail: '',
                supervisorId: ''
            });
        }
    };

    /**
     * Handles the creation of a new group request.
     */
    const handleCreateGroup = async () => {
        setCreateError('');
        setCreateSuccess('');

        if (!groupId) {
            setCreateError('❌ Please generate a Group ID first.');
            return;
        }
        if (!formData.supervisorId) {
            setCreateError('❌ Please select a supervisor before submitting.');
            return;
        }

        const { studentName, email, phone, projectTitle, projectType, supervisorName, supervisorEmail } = formData;
        if (!studentName || !email || !phone || !projectTitle || !projectType || !supervisorName || !supervisorEmail) {
            setCreateError('❌ Please fill all fields before creating the group.');
            return;
        }

        try {
            // Check if a pending request already exists for this student and supervisor
            const checkRes = await fetch(`http://localhost:5000/api/grouprequests/check-duplicate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    rollNo: currentStudentRollNo,
                    supervisorEmail
                })
            });
            const checkData = await checkRes.json();

            if (checkRes.ok && checkData.exists) {
                setCreateError('❌ You already sent a request to this supervisor. Please wait for a response.');
                return;
            }

            // Proceed to create the group request
            const payload = {
                groupId,
                projectTitle,
                projectType,
                supervisor: supervisorName,
                supervisorEmail,
                supervisorId: formData.supervisorId,
                members: [{
                    name: studentName,
                    rollNo: currentStudentRollNo,
                    email: email,
                    phone: phone
                }],
                status: 'pending'
            };

            const res = await fetch('http://localhost:5000/api/grouprequests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const result = await res.json();

            if (res.ok) {
                setCreateSuccess('✅ Group request sent to supervisor.');
                // Clear form data after successful submission
                setFormData({
                    studentName: '',
                    rollNo: '',
                    email: '',
                    phone: '',
                    projectTitle: '',
                    projectType: '',
                    supervisorEmail: '',
                    supervisorName: '',
                    supervisorId: ''
                });
                setGroupId('');
                // Refresh notifications after sending a request
                fetchNotifications();
            } else {
                setCreateError(result.message || '❌ Failed to send request.');
            }
        } catch (err) {
            setCreateError('❌ Network error. Could not send request.');
            console.error('Request error:', err);
        }
    };

    /**
     * Handles the "OK" action for an accepted notification.
     * This moves the student to an accepted group and clears other requests.
     * @param {object} req - The request object from the notification.
     */
    const handleOkClick = useCallback(async (req) => {
        const notificationKey = `${req.supervisorId}-${req.student.rollNo}`;
        setLimitMessages(prev => ({ ...prev, [notificationKey]: '' }));
        setLoadingStates(prev => ({ ...prev, [notificationKey]: true }));

        try {
            if (!currentStudentRollNo) {
                setLimitMessages(prev => ({
                    ...prev,
                    [notificationKey]: '❌ Student roll number not found.'
                }));
                return;
            }

            // Save student to accepted groups
            const saveRes = await fetch(`http://localhost:5000/api/acceptedgroups/save-on-ok/${currentStudentRollNo}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    studentName: req.student.name,
                    studentRollNo: req.student.rollNo,
                    supervisorName: req.supervisor,
                    supervisorId: req.supervisorId,
                    groupId: req.groupId,
                    projectType: req.projectType,
                    projectTitle: req.projectTitle
                })
            });

            const saveData = await saveRes.json();

            if (!saveRes.ok) {
                setLimitMessages(prev => ({
                    ...prev,
                    [notificationKey]: saveData.message || '❌ Cannot join group.'
                }));
                return;
            }

            // Clear all pending group requests for this student
            await fetch(`http://localhost:5000/api/grouprequests/clear-by-rollno/${currentStudentRollNo}`, {
                method: 'DELETE'
            });

            setLimitMessages(prev => ({ ...prev, [notificationKey]: '' }));
            // ✅ Refetch to sync with server-side cleanup
            await fetchNotifications();
            setShowPopup(false); // Close notification popup
            navigate('/student-dashboard'); // Navigate to dashboard
        } catch (err) {
            console.error('❌ OK button error:', err);
            setLimitMessages(prev => ({
                ...prev,
                [notificationKey]: '❌ Network error. Could not join group.'
            }));
        } finally {
            setLoadingStates(prev => ({ ...prev, [notificationKey]: false }));
            // Re-fetch notifications to update the list after an action
            fetchNotifications();
        }
    }, [currentStudentRollNo, navigate, fetchNotifications]);

    /**
     * Placeholder for handling "Join Group" action.
     * You need to implement the actual logic for joining a group here.
     */
    const handleJoinGroup = async () => {
        const loginRollNo = localStorage.getItem('studentRollNo');

        if (!loginRollNo || !joinData.groupId || !joinData.name || !joinData.rollNo) {
            setJoinError("❌ Please fill all required fields.");
            return;
        }

        try {
            const res = await fetch('http://localhost:5000/api/grouprequests/join', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    groupId: joinData.groupId,
                    name: joinData.name,
                    email: joinData.email,
                    phone: joinData.phone,
                    requestedRollNo: loginRollNo, // ✅ Always use login roll no
                    loginRollNo: loginRollNo
                })
            });

            const data = await res.json();
            if (res.ok) {
                setJoinSuccess("✅ Join request sent successfully.");

                // ✅ Clear the join form
                setJoinData({
                    groupId: '',
                    name: '',
                    email: '',
                    phone: '',
                    rollNo: ''
                });
            } else {
                setJoinError(data.message || "❌ Failed to send join request.");
            }

        } catch (err) {
            console.error("Join group error:", err);
            setJoinError("❌ Network error while sending join request.");

        }
    };


    // Prevent rendering if rollNo is not available
    if (!currentStudentRollNo && !loading) {
        return (
            <div className="cp-wrapper">
                <p>⚠️ Student roll number not found. Please log in again.</p>
            </div>
        );
    }

    return (
        <div className="cp-wrapper">
            {/* Top Bar */}
            <div className="top-bar">
                <div className="logo-container">
                    <img src={comsatsLogo} alt="COMSATS Logo" className="comsats-logo" />
                    <span className="university-name">COMSATS University Sahiwal</span>
                </div>
                {/* Notification Bell Icon */}
                <div className="notification-wrapper" onClick={() => setShowPopup(true)}>
                    <FaBell size={24} />
                    {hasUnreadNotifications && <span className="notification-dot"></span>}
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
                    <h2>Create New Project Group</h2>

                    {/* Group ID Field */}
                    <div style={{ marginBottom: '15px' }}>
                        <label htmlFor="groupId">Group ID</label>
                        <input
                            id="groupId"
                            type="text"
                            value={groupId}
                            placeholder="Click 'Generate' to create a unique ID"
                            readOnly
                            style={{
                                width: '100%',
                                padding: '10px',
                                border: '1px solid #ccc',
                                borderRadius: '4px',
                                backgroundColor: '#f5f5f5',
                                cursor: 'not-allowed'
                            }}
                        />
                        <button
                            onClick={generateGroupId}
                            style={{
                                marginTop: '8px',
                                padding: '8px 12px',
                                backgroundColor: '#1976d2',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '14px'
                            }}
                        >
                            🔁 Generate Group ID
                        </button>
                    </div>

                    {/* Your Name */}
                    <div style={{ marginBottom: '15px' }}>
                        <label htmlFor="studentName">Your Name</label>
                        <input
                            id="studentName"
                            type="text"
                            placeholder="Enter your full name"
                            value={formData.studentName}
                            onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                            style={{
                                width: '100%',
                                padding: '10px',
                                border: '1px solid #ccc',
                                borderRadius: '4px'
                            }}
                        />
                    </div>

                    {/* Roll No */}
                    <div style={{ marginBottom: '15px' }}>
                        <label htmlFor="rollNo">Roll No</label>
                        <input
                            id="rollNo"
                            type="text"
                            placeholder="e.g., FA21-BSE-101"
                            value={formData.rollNo}
                            onChange={(e) => setFormData({ ...formData, rollNo: e.target.value })}
                            style={{
                                width: '100%',
                                padding: '10px',
                                border: '1px solid #ccc',
                                borderRadius: '4px'
                            }}
                        />
                    </div>

                    {/* Email */}
                    <div style={{ marginBottom: '15px' }}>
                        <label htmlFor="email">Email</label>
                        <input
                            id="email"
                            type="email"
                            placeholder="your.email@comsats.edu.pk"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            style={{
                                width: '100%',
                                padding: '10px',
                                border: '1px solid #ccc',
                                borderRadius: '4px'
                            }}
                        />
                    </div>

                    {/* Phone */}
                    <div style={{ marginBottom: '15px' }}>
                        <label htmlFor="phone">Phone No</label>
                        <input
                            id="phone"
                            type="text"
                            placeholder="e.g., 0300-1234567"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            style={{
                                width: '100%',
                                padding: '10px',
                                border: '1px solid #ccc',
                                borderRadius: '4px'
                            }}
                        />
                    </div>

                    {/* Project Title */}
                    <div style={{ marginBottom: '15px' }}>
                        <label htmlFor="projectTitle">Project Title</label>
                        <input
                            id="projectTitle"
                            type="text"
                            placeholder="e.g., Smart Health Tracker"
                            value={formData.projectTitle}
                            onChange={(e) => setFormData({ ...formData, projectTitle: e.target.value })}
                            style={{
                                width: '100%',
                                padding: '10px',
                                border: '1px solid #ccc',
                                borderRadius: '4px'
                            }}
                        />
                    </div>

                    {/* Project Type */}
                    <div style={{ marginBottom: '15px' }}>
                        <label htmlFor="projectType">Project Type</label>
                        <input
                            id="projectType"
                            type="text"
                            placeholder="e.g., Web App, AI, Mobile, IoT"
                            value={formData.projectType}
                            onChange={(e) => setFormData({ ...formData, projectType: e.target.value })}
                            style={{
                                width: '100%',
                                padding: '10px',
                                border: '1px solid #ccc',
                                borderRadius: '4px'
                            }}
                        />
                    </div>

                    {/* Supervisor Selection */}
                    <div style={{ marginBottom: '15px' }}>
                        <label htmlFor="supervisorSelect">Select Supervisor</label>
                        <select
                            id="supervisorSelect"
                            value={formData.supervisorEmail}
                            onChange={handleSupervisorChange}
                            style={{
                                width: '100%',
                                padding: '10px',
                                border: '1px solid #ccc',
                                borderRadius: '4px',
                                fontSize: '16px'
                            }}
                        >
                            <option value="">Choose a Supervisor</option>
                            {supervisors.map((sup) => (
                                <option key={sup._id} value={sup.email}>
                                    [{sup.supervisorId || sup.id || '#N/A'}] {sup.name}
                                </option>
                            ))}
                        </select>

                        {/* Real-time warning shown immediately */}
                        {supervisorLimitReached && (
                            <p style={{
                                color: '#d32f2f',
                                fontSize: '14px',
                                margin: '5px 0 0 0',
                                padding: '8px',
                                backgroundColor: '#ffebee',
                                border: '1px solid #ef9a9a',
                                borderRadius: '4px'
                            }}>
                                ⚠️ This supervisor has reached the maximum number of groups.
                            </p>
                        )}
                    </div>

                    {/* Submit Button */}
                    <button
                        type="button"
                        onClick={handleCreateGroup}
                        disabled={!groupId || !formData.supervisorId || supervisorLimitReached}
                        style={{
                            width: '100%',
                            padding: '12px',
                            backgroundColor: !groupId || !formData.supervisorId || supervisorLimitReached ? '#cccccc' : '#4caf50',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: !groupId || !formData.supervisorId || supervisorLimitReached ? 'not-allowed' : 'pointer',
                            fontSize: '16px',
                            fontWeight: 'bold'
                        }}
                    >
                            Create Group
                    </button>

                    {/* Error & Success Messages - BELOW BUTTON */}
                    {createError && (
                        <p style={{
                            color: '#c62828',
                            fontSize: '14px',
                            margin: '10px 0 0 0',
                            padding: '10px',
                            backgroundColor: '#ffebee',
                            border: '1px solid #ef9a9a',
                            borderRadius: '4px'
                        }}>
                            {createError}
                        </p>
                    )}
                    {createSuccess && (
                        <p style={{
                            color: '#2e7d32',
                            fontSize: '14px',
                            margin: '10px 0 0 0',
                            padding: '10px',
                            backgroundColor: '#e8f5e8',
                            border: '1px solid #a5d6a7',
                            borderRadius: '4px'
                        }}>
                            {createSuccess}
                        </p>
                    )}
                </div>

                {/* Join Group Form */}
                <div className={`cp-form-section ${activeForm === 'join' ? 'highlight' : 'dim'}`}>
                    <h2>Join Existing Group</h2>

                    {/* Group ID Field */}
                    <div style={{ marginBottom: '15px' }}>
                        <label htmlFor="join-groupId">Group ID</label>
                        <input
                            id="join-groupId"
                            type="text"
                            placeholder="Enter Group ID (e.g., #111A)"
                            value={joinData.groupId}
                            onChange={(e) => setJoinData({ ...joinData, groupId: e.target.value })}
                            style={{
                                width: '100%',
                                padding: '10px',
                                border: groupError ? '1px solid #f44336' : '1px solid #ccc',
                                borderRadius: '4px'
                            }}
                        />

                        {/* Real-time Feedback */}
                        {groupStatus && !groupError && (
                            <p style={{ color: '#4caf50', fontSize: '14px', margin: '5px 0' }}>
                                ✅ Open: {currentCount}/{groupLimit} members
                            </p>
                        )}
                        {groupError && (
                            <p style={{ color: '#f44336', fontSize: '14px', margin: '5px 0' }}>
                                {groupError}
                            </p>
                        )}
                    </div>

                    {/* Other Fields */}
                    <div style={{ marginBottom: '15px' }}>
                        <label htmlFor="join-name">Your Name</label>
                        <input
                            id="join-name"
                            type="text"
                            placeholder="Your Name"
                            value={joinData.name}
                            onChange={(e) => setJoinData({ ...joinData, name: e.target.value })}
                            style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '4px' }}
                        />
                    </div>

                    <div style={{ marginBottom: '15px' }}>
                        <label htmlFor="join-rollNo">Roll No</label>
                        <input
                            id="join-rollNo"
                            type="text"
                            placeholder="Your Roll No"
                            value={joinData.rollNo}
                            onChange={(e) => setJoinData({ ...joinData, rollNo: e.target.value })}
                            style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '4px' }}
                        />
                    </div>

                    <div style={{ marginBottom: '15px' }}>
                        <label htmlFor="join-email">Email</label>
                        <input
                            id="join-email"
                            type="email"
                            placeholder="Your Email"
                            value={joinData.email}
                            onChange={(e) => setJoinData({ ...joinData, email: e.target.value })}
                            style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '4px' }}
                        />
                    </div>

                    <div style={{ marginBottom: '15px' }}>
                        <label htmlFor="join-phone">Phone</label>
                        <input
                            id="join-phone"
                            type="text"
                            placeholder="Your Phone No"
                            value={joinData.phone}
                            onChange={(e) => setJoinData({ ...joinData, phone: e.target.value })}
                            style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '4px' }}
                        />
                    </div>

                    {/* Submit Button */}
                    <button
                        onClick={handleJoinGroup}
                        disabled={!!groupError || !joinData.groupId || !joinData.name || !joinData.rollNo}
                        style={{
                            backgroundColor: !!groupError || !joinData.groupId ? '#cccccc' : '#4caf50',
                            color: 'white',
                            padding: '12px 20px',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: !!groupError || !joinData.groupId ? 'not-allowed' : 'pointer'
                        }}
                    >
                        Send Join Request
                    </button>

                    {/* Final Result Messages */}
                    {joinError && (
                        <p style={{
                            marginTop: '10px',
                            padding: '10px',
                            backgroundColor: '#ffebee',
                            color: '#c62828',
                            border: '1px solid #ef9a9a',
                            borderRadius: '4px'
                        }}>
                            {joinError}
                        </p>
                    )}
                    {joinSuccess && (
                        <p style={{
                            marginTop: '10px',
                            padding: '10px',
                            backgroundColor: '#e8f5e8',
                            color: '#2e7d32',
                            border: '1px solid #a5d6a7',
                            borderRadius: '4px'
                        }}>
                            {joinSuccess}
                        </p>
                    )}
                </div>
            </div>

            {/* Notification Popup */}
            {showPopup && (
                <div className="notification-popup-overlay" onClick={() => setShowPopup(false)}>
                    <div className="notification-popup" onClick={(e) => e.stopPropagation()}>
                        <button className="close-btn" onClick={() => setShowPopup(false)}>
                            ×
                        </button>
                        <h3>Notifications</h3>
                        {loading && <p>Loading...</p>}
                        {error && <p style={{ color: 'red' }}>{error}</p>}
                        {!loading && requests.length === 0 && <p>No new notifications.</p>}
                        <div className="notification-list">
                            {requests.map((req) => {
                                const student = req.student;
                                if (!student) {
                                    console.warn("🚫 Student data missing for request:", req);
                                    return null; // Don't render if student data is incomplete
                                }
                                const notificationKey = `${req.supervisorId}-${student.rollNo}`;
                                const isLoading = loadingStates[notificationKey] || false;

                                return (
                                    <div key={req._id} className="request-card">
                                        <p><strong>Status:</strong> {student.status === 'accepted' ? 'Accepted' : 'Rejected'}</p>
                                        <p><strong>Supervisor:</strong> {req.supervisor}</p>
                                        <p><strong>Group ID:</strong> {req.groupId}</p>
                                        <p><strong>Project Title:</strong> {req.projectTitle}</p>
                                        <p><strong>Project Type:</strong> {req.projectType}</p>
                                        {student.status === 'accepted' && (
                                            <div>
                                                <button
                                                    className="ok-button"
                                                    onClick={() => handleOkClick(req)}
                                                    disabled={isLoading}
                                                >
                                                    {isLoading ? 'Please wait...' : 'OK'}
                                                </button>
                                                {limitMessages[notificationKey] && (
                                                    <p style={{ color: 'red', fontSize: '14px', marginTop: '10px' }}>
                                                        {limitMessages[notificationKey]}
                                                    </p>
                                                )}
                                            </div>
                                        )}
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

export default CreateProject;