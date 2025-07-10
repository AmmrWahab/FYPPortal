import React from 'react';
import './HODConsole.css';
import logo from '../COMSATS.png';

function HODConsole() {
    return (
        <div className="hod-wrapper">
            {/* Left Side with Logo and Background */}
            <div className="hod-left">
                <img src={logo} alt="CUI Logo" className="hod-logo" />
            </div>

            {/* Right Side Form */}
            <div className="hod-right">
                <h2 className="hod-heading">HOD Console</h2>
                <p className="hod-subtext">Hey enter your details to sign in to your console</p>
                <form className="hod-form">
                    <label className="hod-label">Email</label>
                    <input type="email" className="hod-input" placeholder="Email" />
                    <label className="hod-label">Password</label>
                    <input type="password" className="hod-input" placeholder="Password" />
                    <div className="hod-forgot">Forgot password?</div>
                    <button type="submit" className="hod-button">Login</button>
                </form>
            </div>
        </div>
    );
}

export default HODConsole;
