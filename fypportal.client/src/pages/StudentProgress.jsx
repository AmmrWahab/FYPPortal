import React from 'react';
import { useParams } from 'react-router-dom';

function StudentProgress() {
    const { studentName } = useParams();
    const displayName = studentName.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

    return (
        <div className="student-progress-page">
            <h2>{displayName} Progress</h2>
            {/* You can fetch and display detailed student progress data here */}
        </div>
    );
}

export default StudentProgress;
