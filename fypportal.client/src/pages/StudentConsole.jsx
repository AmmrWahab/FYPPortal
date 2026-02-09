import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './StudentConsole.css';
import comsatsLogo from '../COMSATS.png';

function StudentConsole() {
    const [rollNo, setRollNo] = useState('');
    const [password, setPassword] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const navigate = useNavigate();

    // Format roll number while typing (FA21-BSE-101)
    const handleRollChange = (e) => {
        let input = e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

        if (input.length > 4 && input.length <= 7) {
            input = input.slice(0, 4) + '-' + input.slice(4);
        } else if (input.length > 7) {
            input = input.slice(0, 4) + '-' + input.slice(4, 7) + '-' + input.slice(7, 10);
        }

        setRollNo(input);
    };

    // Handle login submission
    const handleLogin = async () => {
        if (!rollNo || !password) {
            setErrorMessage('Please enter both roll number and password.');
            return;
        }

        try {
            const response = await fetch('http://localhost:5000/api/students/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ rollNo, password })
            });

            const data = await response.json();

            if (!response.ok) {
                setErrorMessage(data.message || 'Invalid credentials');
                return;
            }

            // ✅ Save full student info
            localStorage.setItem('studentRollNo', data.student.rollNo);
            localStorage.setItem('studentEmail', data.student.email);
            localStorage.setItem('studentName', data.student.name);

            // ✅ Now check if student is in accepted group
            const checkGroupRes = await fetch(`http://localhost:5000/api/acceptedgroups/${encodeURIComponent(data.student.rollNo)}`);
            const groupData = await checkGroupRes.json();

            if (groupData && groupData.found && groupData.data) {
                // 🎯 In a group: go to dashboard
                navigate('/student-dashboard');
            } else {
                // 🆕 Not in group: go to create-project
                navigate('/create-project');
            }

        } catch (error) {
            console.error('Login error:', error);
            setErrorMessage('Network error. Could not log in.');
        }
    };


    return (
        <div className="sc-wrapper">
            {/* Left Side */}
            <div className="sc-left">
                <img src={comsatsLogo} alt="COMSATS Logo" className="sc-logo" />
            </div>

            {/* Right Side */}
            <div className="sc-right">
                <h1 className="sc-heading">Student Console</h1>
                <p className="sc-subtext">Hey, enter your details to sign in to your console</p>

                <div className="sc-form">
                    {errorMessage && (
                        <div style={{ color: 'red', marginBottom: '10px' }}>
                            {errorMessage}
                        </div>
                    )}

                    <label className="sc-label">CIIT/AA00-BBB-000/SWL</label>
                    <input
                        type="text"
                        placeholder="Your Roll No"
                        className="sc-input"
                        value={rollNo}
                        onChange={handleRollChange}
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        className="sc-input"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />

                    <div className="sc-forgot">Forgot password?</div>

                    <button className="sc-button" onClick={handleLogin}>
                        Login
                    </button>
                </div>
            </div>
        </div>
    );
}

export default StudentConsole;