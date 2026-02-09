import React, { useState } from 'react';
import './AdminDashboard.css';
import comsatsLogo from '../COMSATS.png';
import { useEffect } from 'react'; // Make sure this import is at the top

function AdminDashboard() {
    // State for Students
    const [rollNo, setRollNo] = useState('');
    const [password, setPassword] = useState('');
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [isAddMode, setIsAddMode] = useState(true);

    // State for Supervisors
    const [supervisorId, setSupervisorId] = useState('');
    const [supervisorName, setSupervisorName] = useState('');
    const [supervisorEmail, setSupervisorEmail] = useState('');
    const [supervisorPassword, setSupervisorPassword] = useState('');
    const [supervisorMessage, setSupervisorMessage] = useState('');
    const [isSupervisorAddMode, setIsSupervisorAddMode] = useState(true);

    // State for limit
    const [supervisorLimit, setSupervisorLimit] = useState('');
    const [limitMessage, setLimitMessage] = useState('');
    const [savedLimit, setSavedLimit] = useState(null);
    const [studentLimit, setStudentLimit] = useState('');
    const [studentLimitMessage, setStudentLimitMessage] = useState('');
    const [savedStudentLimit, setSavedStudentLimit] = useState(null);


    // Fetch saved supervisor limit on component load
    useEffect(() => {
        const fetchLimits = async () => {
            try {
                const res1 = await fetch('http://localhost:5000/api/admin-login/get-supervisor-limit');
                const data1 = await res1.json();
                if (data1.limit !== undefined) setSavedLimit(data1.limit);

                // ✅ GET /api/settings - Load both limits at once
                const settingsRes = await fetch('http://localhost:5000/api/settings');
                if (settingsRes.ok) {
                    const settingsData = await settingsRes.json();

                    // ✅ Extract student limit safely
                    if (settingsData.students_per_group_limit !== undefined) {
                        setSavedStudentLimit(settingsData.students_per_group_limit);
                    }
                } else {
                    console.error("Failed to load settings");
                }
            } catch (err) {
                console.error('❌ Failed to load limits:', err);
            }
        };
        fetchLimits();
    }, []);



    // Add Student
    const handleAddStudent = async () => {
        if (!rollNo || !password || !email) {
            setMessage('Please fill all fields');
            return;
        }

        try {
            const res = await fetch('http://localhost:5000/api/students/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ rollNo, password, email })
            });

            const data = await res.json();

            if (res.ok) {
                setMessage('✅ Student added successfully');
                setRollNo('');
                setPassword('');
                setEmail('');
            } else {
                setMessage(data.message || '❌ Error adding student');
            }
        } catch (err) {
            console.error(err);
            setMessage('❌ Network error');
        }
    };

    // Delete Student
    const handleDeleteStudent = async () => {
        if (!rollNo) {
            setMessage('Please enter Roll No to delete');
            return;
        }

        try {
            const res = await fetch(`http://localhost:5000/api/students/delete/${rollNo}`, {
                method: 'DELETE'
            });

            const data = await res.json();

            if (res.ok) {
                await fetch(`http://localhost:5000/api/grouprequests/clear-by-rollno/${rollNo}`, {
                    method: 'DELETE'
                });

                setMessage('✅ Student deleted successfully');
                setRollNo('');
            } else {
                setMessage(data.message || '❌ Error deleting student');
            }
        } catch (err) {
            console.error(err);
            setMessage('❌ Network error while deleting');
        }
    };

    // Add Supervisor
    const handleAddSupervisor = async () => {
        if (!supervisorId || !supervisorName || !supervisorEmail || !supervisorPassword) {
            setSupervisorMessage('Please fill all fields');
            return;
        }

        try {
            const res = await fetch('http://localhost:5000/api/supervisorlogin/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: supervisorId,
                    name: supervisorName,
                    email: supervisorEmail,
                    password: supervisorPassword
                })
            });

            const data = await res.json();

            if (res.ok) {
                setSupervisorMessage('✅ Supervisor added successfully');
                setSupervisorId('');
                setSupervisorName('');
                setSupervisorEmail('');
                setSupervisorPassword('');
            } else {
                setSupervisorMessage(data.message || '❌ Error adding supervisor');
            }
        } catch (err) {
            console.error(err);
            setSupervisorMessage('❌ Network error');
        }
    };

    // Delete Supervisor
    const handleDeleteSupervisor = async () => {
        const id = supervisorId.trim();
        if (!id) {
            setSupervisorMessage('Please enter Supervisor ID to delete');
            return;
        }

        try {
            const encodedId = encodeURIComponent(id);
            const res = await fetch(`http://localhost:5000/api/supervisorlogin/delete/${encodedId}`, {
                method: 'DELETE'
            });

            const data = await res.json();

            if (res.ok) {
                setSupervisorMessage('✅ Supervisor deleted successfully');
                setSupervisorId('');
            } else {
                setSupervisorMessage(data.message || '❌ Error deleting supervisor');
            }
        } catch (err) {
            console.error(err);
            setSupervisorMessage('❌ Network error while deleting');
        }

    };

    // limit supervisor
    const handleSetSupervisorLimit = async () => {
        if (!supervisorLimit || isNaN(supervisorLimit) || supervisorLimit <= 0) {
            setLimitMessage('Please enter a valid number');
            return;
        }

        try {
            const res = await fetch('http://localhost:5000/api/admin-login/set-supervisor-limit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ maxGroups: supervisorLimit })

            });

            const data = await res.json();
            if (res.ok) {
                setLimitMessage('✅ Limit set successfully');
                setSupervisorLimit('');
            } else {
                setLimitMessage(data.message || '❌ Failed to set limit');
            }
        } catch (err) {
            console.error(err);
            setLimitMessage('❌ Network error');
        }
    };

    const handleSetStudentLimit = async () => {
        if (!studentLimit || isNaN(studentLimit) || studentLimit <= 0) {
            setStudentLimitMessage('Please enter a valid number');
            return;
        }

        try {
            const res = await fetch('http://localhost:5000/api/settings/set-students-limit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ key: 'students_per_group_limit', value: studentLimit })
            });

            const data = await res.json();
            if (res.ok) {
                setStudentLimitMessage('✅ Student limit set successfully');
                setSavedStudentLimit(studentLimit);
                setStudentLimit('');
            } else {
                setStudentLimitMessage(data.message || '❌ Failed to set student limit');
            }
        } catch (err) {
            console.error('❌ Error setting student limit:', err);
            setStudentLimitMessage('❌ Network error');
        }
    };


    return (
        <div className="admin-dashboard">
            <div className="top-strip">
                <div className="strip-content">
                    <img src={comsatsLogo} alt="COMSATS Logo" className="comsats-logo" />
                    <span className="comsats-text">COMSATS University Sahiwal</span>
                </div>
            </div>

            <div className="dashboard-body">
                {/* Student Card */}
                <div className="left-panel">
                    <div className={`left-card ${isAddMode ? 'slide-in' : 'slide-out'}`}>
                        <div className="card-header">
                            <h3 className="card-heading">ADD AND DELETE STUDENT</h3>
                            <button className="mini-toggle" onClick={() => setIsAddMode(!isAddMode)}>
                                {isAddMode ? 'Delete Mode' : 'Add Mode'}
                            </button>
                        </div>

                        <h4>{isAddMode ? 'Add Student' : 'Delete Student'}</h4>

                        <input
                            type="text"
                            placeholder="Roll No"
                            value={rollNo}
                            onChange={(e) => setRollNo(e.target.value)}
                        />

                        {isAddMode && (
                            <>
                                <input
                                    type="password"
                                    placeholder="Password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                                <input
                                    type="email"
                                    placeholder="Email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </>
                        )}

                        <button onClick={isAddMode ? handleAddStudent : handleDeleteStudent}>
                            {isAddMode ? 'Add Student' : 'Delete Student'}
                        </button>

                        {message && <p className="form-message">{message}</p>}
                    </div>
                </div>

                {/* Supervisor Card */}
                <div className="left-panel">
                    <div className={`left-card ${isSupervisorAddMode ? 'slide-in' : 'slide-out'}`}>
                        <div className="card-header">
                            <h3 className="card-heading">ADD AND DELETE SUPERVISOR LOGIN</h3>
                            <button className="mini-toggle" onClick={() => setIsSupervisorAddMode(!isSupervisorAddMode)}>
                                {isSupervisorAddMode ? 'Delete Mode' : 'Add Mode'}
                            </button>
                        </div>

                        <h4>{isSupervisorAddMode ? 'Add Supervisor' : 'Delete Supervisor'}</h4>

                        <input
                            type="text"
                            placeholder="Supervisor ID (e.g. 03)"
                            value={supervisorId}
                            onChange={(e) => setSupervisorId(e.target.value)}
                        />

                        {isSupervisorAddMode && (
                            <>
                                <input
                                    type="text"
                                    placeholder="Supervisor Name"
                                    value={supervisorName}
                                    onChange={(e) => setSupervisorName(e.target.value)}
                                />
                                <input
                                    type="email"
                                    placeholder="Supervisor Email"
                                    value={supervisorEmail}
                                    onChange={(e) => setSupervisorEmail(e.target.value)}
                                />
                                <input
                                    type="password"
                                    placeholder="Password"
                                    value={supervisorPassword}
                                    onChange={(e) => setSupervisorPassword(e.target.value)}
                                />
                            </>
                        )}

                        <button onClick={isSupervisorAddMode ? handleAddSupervisor : handleDeleteSupervisor}>
                            {isSupervisorAddMode ? 'Add Supervisor' : 'Delete Supervisor'}
                        </button>

                        {supervisorMessage && <p className="form-message">{supervisorMessage}</p>}
                    </div>
                </div>
                {/* Supervisor Limit Card */}
                <div className="left-panel">
                    <div className="left-card slide-in">
                        <div className="card-header">
                            <h3 className="card-heading">GROUP & STUDENT LIMIT SETTINGS</h3>
                        </div>

                        <h4>Maximum groups allowed per supervisor</h4>

                        {savedLimit !== null && (
                            <p style={{ color: '#555', fontWeight: 'bold', marginTop: '-10px' }}>
                                Current saved group limit: <span style={{ color: 'green' }}>{savedLimit}</span>
                            </p>
                        )}

                        <input
                            type="number"
                            placeholder="Enter number of groups"
                            value={supervisorLimit}
                            onChange={(e) => setSupervisorLimit(e.target.value)}
                        />
                        <button onClick={handleSetSupervisorLimit}>Submit Group Limit</button>
                        {limitMessage && <p className="form-message">{limitMessage}</p>}

                        {/* ✅ NEW STUDENT LIMIT FIELD */}
                        <h4 style={{ marginTop: '20px' }}>Maximum students allowed per group</h4>
                        {savedStudentLimit !== null && (
                            <p style={{ color: '#555', fontWeight: 'bold', marginTop: '-10px' }}>
                                Current saved student limit: <span style={{ color: 'green' }}>{savedStudentLimit}</span>
                            </p>
                        )}

                        <input
                            type="number"
                            placeholder="Enter number of students"
                            value={studentLimit}
                            onChange={(e) => setStudentLimit(e.target.value)}
                        />
                        <button onClick={handleSetStudentLimit}>Submit Student Limit</button>
                        {studentLimitMessage && <p className="form-message">{studentLimitMessage}</p>}

                    </div>
                </div>

            </div>
        </div>
    );
}

export default AdminDashboard;
