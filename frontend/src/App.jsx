import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './Layout';
import Home from './Home';
import CreateMeeting from './pages/Create_Meeting';
import MeetingHistory from './MeetingHistory';
import Members from './Members';
import NegotiationProgress from './pages/NegotiationProgress';
import Login from './pages/Login'; // New import

// A helper to get the page name from the path
const getPageName = (path) => {
    if (path === '/') return 'Home';
    if (path.startsWith('/create-meeting')) return 'CreateMeeting';
    if (path.startsWith('/history')) return 'MeetingHistory';
    if (path.startsWith('/members')) return 'Members';
    if (path.startsWith('/negotiation')) return 'NegotiationProgress';
    if (path.startsWith('/login')) return 'Login'; // New
    return '';
};


function App() {
    const location = window.location;
    const pageName = getPageName(location.pathname);

    return (
        <Router>
            <Layout currentPageName={pageName}>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/create-meeting" element={<CreateMeeting />} />
                    <Route path="/history" element={<MeetingHistory />} />
                    <Route path="/members" element={<Members />} />
                    <Route path="/negotiation" element={<NegotiationProgress />} />
                    <Route path="/login" element={<Login />} /> {/* New route */}
                </Routes>
            </Layout>
        </Router>
    );
}

export default App;
