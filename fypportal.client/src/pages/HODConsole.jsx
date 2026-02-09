import React, { useState } from 'react';
import './HODConsole.css';
import logo from '../COMSATS.png';
import { useNavigate } from 'react-router-dom';

function HODConsole() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault(); // ✅ prevents page refresh

        try {
            const res = await fetch('http://localhost:5000/api/hodlogin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.message || 'Login failed');
                return;
            }

            // ✅ Store HOD info (same pattern as supervisor)
            localStorage.setItem('hodId', data.hodId);
            localStorage.setItem('hodName', data.name);
            localStorage.setItem('hodEmail', data.email);
            localStorage.setItem('hodDepartment', data.department);

            navigate('/hod-dashboard');

        } catch (err) {
            console.error(err);
            setError('Network error. Please try again.');
        }
    };

    return (
        <div className="hod-wrapper">
            {/* Left Side with Logo and Background */}
            <div className="hod-left">
                <img src={logo} alt="CUI Logo" className="hod-logo" />
            </div>

            {/* Right Side Form (UNCHANGED STRUCTURE) */}
            <div className="hod-right">
                <h2 className="hod-heading">HOD Console</h2>
                <p className="hod-subtext">Hey enter your details to sign in to your console</p>

                <form className="hod-form" onSubmit={handleLogin}>
                    {error && <p style={{ color: 'red' }}>{error}</p>}

                    <label className="hod-label">Email</label>
                    <input
                        type="email"
                        className="hod-input"
                        placeholder="Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />

                    <label className="hod-label">Password</label>
                    <input
                        type="password"
                        className="hod-input"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <div className="hod-forgot">Forgot password?</div>

                    <button type="submit" className="hod-button">
                        Login
                    </button>
                </form>
            </div>
        </div>
    );
}

export default HODConsole;
