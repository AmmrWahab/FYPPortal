import React, { useEffect, useState } from 'react';
import './HODDashboard.css';
import comsatsLogo from '../COMSATS.png';

function HODDashboard() {
    const [supervisors, setSupervisors] = useState([]);
    const [selectedSupervisor, setSelectedSupervisor] = useState(null);
    const [groups, setGroups] = useState([]);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [noteTitle, setNoteTitle] = useState('');
    const [noteText, setNoteText] = useState('');
    const [noteError, setNoteError] = useState('');
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploading, setUploading] = useState(false);
    const [uploadMessage, setUploadMessage] = useState('');



    // 🔹 Load supervisors
    useEffect(() => {
        fetch('http://localhost:5000/api/hod/supervisors')
            .then(res => res.json())
            .then(data => setSupervisors(data))
            .catch(err => console.error(err));
    }, []);


    const handleDocumentUpload = () => {
        if (!selectedFile) {
            setUploadMessage('Please select a file first');
            return;
        }

        const formData = new FormData();
        formData.append('file', selectedFile);

        const xhr = new XMLHttpRequest();
        xhr.open('POST', 'http://localhost:5000/api/hod-documents/upload');

        setUploading(true);
        setUploadProgress(0);
        setUploadMessage('');

        // 🔥 PROGRESS TRACKING
        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
                const percent = Math.round((event.loaded / event.total) * 100);
                setUploadProgress(percent);
            }
        };

        xhr.onload = () => {
            setUploading(false);

            if (xhr.status === 200 || xhr.status === 201) {
                setUploadMessage('✅ Upload completed successfully');
                setSelectedFile(null);
            } else {
                setUploadMessage('❌ Upload failed');
            }
        };

        xhr.onerror = () => {
            setUploading(false);
            setUploadMessage('❌ Upload error');
        };

        xhr.send(formData);
    };


    const handleNoteSubmit = async () => {
        if (!noteTitle.trim() || !noteText.trim()) {
            setNoteError('Please fill all fields');
            return;
        }

        try {
            await fetch('http://localhost:5000/api/hod-notifications/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: noteTitle,
                    message: noteText
                })
            });

            setNoteError('');
            setNoteTitle('');
            setNoteText('');
            alert('Notification sent to all students');

        } catch (err) {
            setNoteError('Failed to send notification');
        }
    };



    // 🔹 Load groups of supervisor
    const openSupervisor = async (sup) => {
        setSelectedSupervisor(sup);
        const res = await fetch(`http://localhost:5000/api/hod/supervisor-groups/${sup.supervisorId}`);
        const data = await res.json();
        setGroups(data);
    };

    // 🔹 Load group details
    const openGroup = async (groupId) => {
        console.log('🟢 Clicked groupId:', groupId);

        try {
            const res = await fetch(
                `http://localhost:5000/api/acceptedgroups/group/${encodeURIComponent(groupId)}`
            );


            if (!res.ok) {
                console.error('❌ Group fetch failed for:', groupId);
                setSelectedGroup(null);
                return;
            }

            const data = await res.json();

            // ✅ SAFETY CHECK (THIS FIXES EMPTY POPUP)
            if (!data || !data.groupId) {
                console.warn('⚠️ Invalid group data received:', data);
                setSelectedGroup(null);
                return;
            }

            console.log('✅ Full group loaded:', data);
            setSelectedGroup(data);

        } catch (err) {
            console.error('❌ Error loading group:', err);
            setSelectedGroup(null);
        }
    };


    return (
        <div className="hod-dashboard">
            {/* Header */}
            <div className="top-strip">
                <div className="strip-content">
                    <img src={comsatsLogo} className="comsats-logo" />
                    <span className="comsats-text">COMSATS University Sahiwal</span>
                </div>
            </div>

            <div className="sub-heading">
                <h2>HOD Dashboard</h2>
            </div>

            {/* Cards */}
            <div className="hod-dashboard-wrapper">

                {/* CARD 1 – SUPERVISORS */}
                <div className="card">
                    <h3>Supervisors Overview</h3>

                    {supervisors.map(sup => (
                        <div
                            key={sup.supervisorId}
                            className="supervisor-row"
                            onClick={() => openSupervisor(sup)}
                        >
                            <span className="sup-id">{sup.supervisorId}</span>
                            <span className="sup-name">{sup.name}</span>
                            <span className="sup-count">
                                {String(sup.groupCount).padStart(2, '0')}
                            </span>
                        </div>
                    ))}
                </div>

                {/* CARD 2 – TEXT (UI ONLY) */}
                <div className="card">
                    <h3>HOD Notes</h3>

                    <input
                        type="text"
                        placeholder="Title"
                        value={noteTitle}
                        onChange={(e) => setNoteTitle(e.target.value)}
                        className="hod-input"
                    />

                    <textarea
                        placeholder="Type your message..."
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                    />

                    {noteError && (
                        <p className="error-text">{noteError}</p>
                    )}

                    <button onClick={handleNoteSubmit}>Submit</button>
                </div>


                {/* CARD 3 – DOCUMENT (UI ONLY) */}
                <div className="card">
                    <h3>Send Document</h3>
                    <input
                        type="file"
                        onChange={(e) => setSelectedFile(e.target.files[0])}
                    />

                    <button onClick={handleDocumentUpload} disabled={uploading}>
                        {uploading ? 'Uploading...' : 'Upload'}
                    </button>

                    {/* Progress Bar */}
                    {uploading && (
                        <div className="progress-container">
                            <div
                                className="progress-bar"
                                style={{ width: `${uploadProgress}%` }}
                            ></div>
                            <span className="progress-text">{uploadProgress}%</span>
                        </div>
                    )}

                    {uploadMessage && <p className="upload-msg">{uploadMessage}</p>}

                </div>
            </div>

            {/* SUPERVISOR POPUP */}
            {selectedSupervisor && (
                <div className="popup-overlay" onClick={() => setSelectedSupervisor(null)}>
                    <div className="popup" onClick={e => e.stopPropagation()}>
                        <h3>{selectedSupervisor.name} – Groups</h3>

                        {groups.map(g => (
                            <div
                                key={g.groupId}
                                className="group-row"
                                onClick={() => openGroup(g.groupId)}
                            >
                                {g.groupId} – {g.projectTitle}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* GROUP POPUP */}
            {selectedGroup && selectedGroup.groupId && (
                <div className="popup-overlay" onClick={() => setSelectedGroup(null)}>
                    <div className="popup" onClick={e => e.stopPropagation()}>
                        <h3>Group Details</h3>

                        <p><strong>Group ID:</strong> {selectedGroup.groupId}</p>
                        <p><strong>Project Title:</strong> {selectedGroup.projectTitle}</p>
                        <p><strong>Project Type:</strong> {selectedGroup.projectType}</p>

                        <h4>Students</h4>

                        {Array.isArray(selectedGroup.members) && selectedGroup.members.length > 0 ? (
                            <ul>
                                {selectedGroup.members.map((m, i) => (
                                    <li key={i}>{m.rollNo}</li>
                                ))}
                            </ul>
                        ) : (
                            <p><em>No students found in this group</em></p>
                        )}
                    </div>
                </div>
            )}



        </div>
    );
}

export default HODDashboard;
