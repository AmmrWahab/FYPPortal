import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './SupervisorConsole.css';
import comsatsLogo from '../COMSATS.png';

function SupervisorConsole() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleLogin = async () => {
        try {
            const response = await fetch('http://localhost:5000/api/supervisorlogin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.message || 'Login failed');
                return;
            }

            // ✅ Fetch full supervisor data including _id
            const supervisorResponse = await fetch(`http://localhost:5000/api/supervisors?email=${encodeURIComponent(email)}`);
            const supervisors = await supervisorResponse.json();
            const selectedSupervisor = supervisors.find(s => s.email === email);

            if (!selectedSupervisor) {
                setError('Supervisor not found');
                return;
            }

            // ✅ Save supervisor details to localStorage
            localStorage.setItem('supervisorId', selectedSupervisor._id);
            localStorage.setItem('supervisorName', selectedSupervisor.name);
            localStorage.setItem('supervisorEmail', selectedSupervisor.email);

            // ✅ Navigate to dashboard
            navigate('/supervisor-dashboard');

        } catch (err) {
            console.error(err);
            setError('Network error. Please try again.');
        }
    };

    return (
        <div className="sv-wrapper">
            {/* Left Purple Side */}
            <div className="sv-left">
                <img src={comsatsLogo} alt="COMSATS Logo" className="sv-logo" />
            </div>

            {/* Right White Side */}
            <div className="sv-right">
                <h1 className="sv-heading">Supervisor Console</h1>
                <p className="sv-subtext">Hey enter your details to sign in to your console</p>

                <div className="sv-form">
                    {error && <p style={{ color: 'red', marginBottom: '10px' }}>{error}</p>}

                    <label className="sv-label">Email</label>
                    <input
                        type="email"
                        placeholder="Your Email Address"
                        className="sv-input"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        className="sv-input"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />

                    <div className="sv-forgot">Forgot password?</div>

                    <button className="sv-button" onClick={handleLogin}>Login</button>
                </div>
            </div>
        </div>
    );
}

export default SupervisorConsole;