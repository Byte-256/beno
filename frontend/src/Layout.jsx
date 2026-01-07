import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, LogOut, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AnimatedBackground from '@/components/layout/AnimatedBackground';
import Sidebar from '@/components/layout/Sidebar';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom'; // Import useNavigate

export default function Layout({ children, currentPageName }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState(null);
  const navigate = useNavigate(); // Initialize useNavigate

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
      } catch (e) {
        // Not logged in or error fetching user
        setUser(null);
      }
    };
    loadUser();
  }, []);

  const handleLogout = () => {
    base44.auth.logout();
    navigate('/login'); // Redirect to login page after logout
  };

  // Don't show layout on Home page or Login page
  if (currentPageName === 'Home' || currentPageName === 'Login') {
    return (
      <div className="min-h-screen relative">
        <AnimatedBackground />
        <motion.main
          key={currentPageName}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="relative z-10"
        >
          {children}
        </motion.main>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative">
      <AnimatedBackground />
      
      <Sidebar 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)}
        currentPage={currentPageName}
      />

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-30 bg-black/20 backdrop-blur-xl border-b border-white/10">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(true)}
              className="text-gray-400 hover:text-white hover:bg-white/10"
            >
              <Menu className="w-5 h-5" />
            </Button>
            <motion.h1 
              className="text-lg font-semibold text-white"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
            >
              {currentPageName === 'CreateMeeting' && 'New Meeting'}
              {currentPageName === 'MeetingHistory' && 'Meeting History'}
              {currentPageName === 'Members' && 'Members'}
              {currentPageName === 'NegotiationProgress' && 'Negotiation Progress'}
              {currentPageName === 'MeetingDetails' && 'Meeting Details'}
            </motion.h1>
          </div>

          {user && (
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
                <User className="w-4 h-4 text-violet-400" />
                <span className="text-sm text-gray-300">{user.email || user.user_id}</span> {/* Changed to user.email */}
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                className="text-gray-400 hover:text-white hover:bg-white/10"
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <AnimatePresence mode="wait">
        <motion.main
          key={currentPageName}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="relative z-10 pt-16 min-h-screen"
        >
          {children}
        </motion.main>
      </AnimatePresence>
    </div>
  );
}