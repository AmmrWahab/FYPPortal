import React, { useState } from 'react';
import './AdminLogin.css';
import comsatsLogo from '../COMSATS.png';
import { FaUserShield, FaLock } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

function AdminLogin() {
    const [adminId, setAdminId] = useState('');
    const [password, setPassword] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const navigate = useNavigate();

    const handleAdminLogin = async () => {
        if (!adminId || !password) {
            setErrorMessage('Please enter both Admin ID and Password');
            return;
        }

        try {
            const res = await fetch('http://localhost:5000/api/admin-login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ adminId, password })
            });

            const data = await res.json();

            if (res.ok) {
                navigate('/admindashboard');
            } else {
                setErrorMessage(data.message || 'Invalid credentials');
            }
        } catch (err) {
            console.error('Login failed:', err);
            setErrorMessage('Network error');
        }
    };

    const handleInputChange = (setter) => (e) => {
        setter(e.target.value);
        if (errorMessage) setErrorMessage('');
    };

    return (
        <div className="admin-login-page">
            {/* Left decorative image panel */}
            <div className="admin-left-decor"></div>

            {/* Top-left logo + name */}
            <div className="top-bar">
                <div className="logo-container">
                    <img src={comsatsLogo} alt="COMSATS Logo" className="comsats-logo" />
                    <div className="logo-text">
                        <span className="uni-title">COMSATS University</span>
                        <span className="uni-subtitle">Sahiwal Campus</span>
                    </div>
                </div>
            </div>

            {/* Centered login form */}
            <div className="admin-login-container">
                <div className="admin-login-box">
                    <h2>Admin Login</h2>

                    {/* Error message */}
                    {errorMessage && <p className="error-text">{errorMessage}</p>}

                    <div className="input-group">
                        <FaUserShield className="icon" />
                        <input
                            type="text"
                            placeholder="Admin ID"
                            value={adminId}
                            onChange={handleInputChange(setAdminId)}
                        />
                    </div>

                    <div className="input-group">
                        <FaLock className="icon" />
                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={handleInputChange(setPassword)}
                        />
                    </div>

                    <div className="login-footer">
                        <a href="#">Forgot Password?</a>
                        <button onClick={handleAdminLogin}>Login</button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default AdminLogin;
