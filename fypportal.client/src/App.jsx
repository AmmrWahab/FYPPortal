import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import './App.css';
import logo from './logo.jpg';
import sahiwal from './sahiwal.jpg';
import { FaUserGraduate, FaChalkboardTeacher, FaUniversity } from 'react-icons/fa';

import StudentConsole from './pages/StudentConsole';
import SupervisorConsole from './pages/SupervisorConsole';
import SupervisorDashboard from './pages/SupervisorDashboard'; // ? NEW
import HODConsole from './pages/HODConsole';
import CreateProject from './pages/CreateProject';
import StudentProgress from './pages/StudentProgress';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard'; // ✅
import StudentDashboard from './pages/StudentDashboard'; // ✅
import HODDashboard from './pages/HODDashboard';


function Home() {
    return (
        <div className="page-wrapper">
            <div className="header-strip">
                <div className="logo-title-wrapper">
                    <img src={logo} alt="CUI Logo" className="logo" />
                    <div className="university-info">
                        <h1 className="uni-name">COMSATS University Islamabad</h1>
                        <h3 className="campus-name">Sahiwal Campus</h3>
                    </div>
                </div>
                <div className="button-stack">
                    <a href="/FYPPortal.apk" download className="download-btn-top">Download App</a>
                    <Link to="/admin" className="admin-btn-top">Admin Console</Link>
                </div>


            </div>

            <div className="main-content">
                <div className="campus-image-wrapper">
                    <div className="campus-title">CUI - Sahiwal Campus</div>
                    <img src={sahiwal} alt="Sahiwal Campus" className="campus-img" />
                    <div className="campus-caption">A place of innovation, inspiration and impact.</div>
                </div>

                <div className="center-panel">
                    <div className="fyp-portal-title">
                        <h2>The FYP Portal</h2>
                    </div>

                    <div className="card-section-horizontal">
                        <div className="user-card">
                            <Link to="/student" className="card-link">
                                <FaUserGraduate className="card-icon" />
                                <div className="card-label">Student Console</div>
                            </Link>
                        </div>
                        <div className="user-card">
                            <Link to="/supervisor" className="card-link">
                                <FaChalkboardTeacher className="card-icon" />
                                <div className="card-label">Supervisor Console</div>
                            </Link>
                        </div>
                        <div className="user-card">
                            <Link to="/hod" className="card-link">
                                <FaUniversity className="card-icon" />
                                <div className="card-label">HOD Console</div>
                            </Link>
                        </div>
                    </div>

                    <div className="fyp-description">
                        <p>The FYP Portal is a centralized online platform that simplifies project collaboration and tracking for students, supervisors, and HODs. It provides real-time access to submission statuses, document uploads, and project progress.</p>
                        <p>Supervisors can monitor and guide their assigned students effortlessly, while HODs can get a comprehensive overview of all ongoing Final Year Projects.</p>
                        <p>This digital solution eliminates the need for manual coordination and ensures transparency in project evaluation. With streamlined features and intuitive design, the portal empowers academic productivity and accountability.</p>
                    </div>
                </div>

                <div className="right-panel">
                    <h3 className="intro-heading">CUI Introduction</h3>
                    <p className="intro-text">The COMSATS University Islamabad (CUI), which received its Charter from the Federal Government in August 2000, as a Degree Awarding Institute (DAI) in the public sector. The CU is upgraded as university by the name of "Comsats University" through an act of the Parliament in April 2018.</p>
                </div>
            </div>
        </div>
    );
}

function App() {
    return (
        <Router>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/student" element={<StudentConsole />} />
                <Route path="/supervisor" element={<SupervisorConsole />} />
                <Route path="/supervisor-dashboard" element={<SupervisorDashboard />} /> {/* ? NEW */}
                <Route path="/hod" element={<HODConsole />} />
                <Route path="/create-project" element={<CreateProject />} />
                <Route path="/student-progress/:studentName" element={<StudentProgress />} />
                <Route path="/admin" element={<AdminLogin />} />
                <Route path="/admindashboard" element={<AdminDashboard />} /> {/* ✅ Required */}
                <Route path="/student-dashboard" element={<StudentDashboard />} /> {/* ✅ Required */}
                <Route path="/hod-dashboard" element={<HODDashboard />} />

        



            </Routes>
        </Router>
    );
}

export default App;
