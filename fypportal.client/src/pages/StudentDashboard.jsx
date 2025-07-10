import React, { useEffect, useState } from 'react';
import './StudentDashboard.css';
import { useNavigate } from 'react-router-dom';

function StudentDashboard() {
    const [groupId, setGroupId] = useState('');
    const [projectType, setProjectType] = useState('');
    const [supervisorName, setSupervisorName] = useState('');
    const [loading, setLoading] = useState(true);
    const [notInGroup, setNotInGroup] = useState(false);

    const navigate = useNavigate();

    // Fetch group info including supervisor name
    useEffect(() => {
        const fetchGroupInfo = async () => {
            const storedRollNo = localStorage.getItem('studentRollNo');
            const storedName = localStorage.getItem('studentName');

            if (!storedRollNo || !storedName) {
                console.log('Missing student details');
                navigate('/student');
                return;
            }

            try {
                const res = await fetch(`http://localhost:5000/api/students/check-group?rollNo=${encodeURIComponent(storedRollNo)}`);
                const data = await res.json();

                if (data.isInGroup && data.status === 'accepted') {
                    setGroupId(data.groupId || 'N/A');
                    setProjectType(data.projectType || 'Not specified');
                    setSupervisorName(data.supervisor || 'Unknown');
                } else {
                    setNotInGroup(true);
                }
            } catch (err) {
                console.error('Fetch error:', err);
                setNotInGroup(true);
            } finally {
                setLoading(false);
            }
        };

        fetchGroupInfo();
    }, [navigate]);

    if (loading) {
        return (
            <div className="student-dashboard-wrapper">
                <h2>Welcome to Your Dashboard</h2>
                <p>Loading group info...</p>
            </div>
        );
    }

    if (notInGroup) {
        return (
            <div className="student-dashboard-wrapper">
                <h2>Welcome to Your Dashboard</h2>
                <p>You are not currently in any accepted group.</p>
                <button onClick={() => navigate('/create-project')}>
                    Create New Group
                </button>
            </div>
        );
    }

    return (
        <div className="student-dashboard-wrapper">
            <h2>Welcome, {localStorage.getItem('studentName')}</h2>

            <p><strong>Your Roll No:</strong> {localStorage.getItem('studentRollNo')}</p>

            <div className="group-info">
                <p><strong>Group ID:</strong> {groupId}</p>
                <p><strong>Project Type:</strong> {projectType}</p>
                <p><strong>Supervisor:</strong> {supervisorName}</p>
            </div>

            <div className="dashboard-actions">
                <button onClick={() => alert('Upload document coming soon!')}>
                    Upload Document
                </button>
                <button onClick={() => alert('Progress details coming soon!')}>
                    View Progress
                </button>
            </div>
        </div>
    );
}

export default StudentDashboard;