import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
  X, 
  History, 
  Users, 
  CalendarPlus, 
  Home,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const menuItems = [
  { name: 'Home', icon: Home, page: 'Home' },
  { name: 'New Meeting', icon: CalendarPlus, page: 'CreateMeeting' },
  { name: 'Meeting History', icon: History, page: 'MeetingHistory' },
  { name: 'Members', icon: Users, page: 'Members' },
];

export default function Sidebar({ isOpen, onClose, currentPage }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: -320 }}
            animate={{ x: 0 }}
            exit={{ x: -320 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed left-0 top-0 h-full w-80 bg-gradient-to-b from-gray-900/95 via-gray-900/98 to-black/95 backdrop-blur-xl border-r border-white/10 z-50 overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-violet-600/5 via-transparent to-indigo-600/5" />
            
            <div className="relative h-full flex flex-col">
              {/* Header */}
              <div className="p-6 border-b border-white/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-white" />
                      </div>
                      <motion.div
                        className="absolute inset-0 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600"
                        animate={{ opacity: [0.5, 0, 0.5] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        style={{ filter: 'blur(8px)' }}
                      />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-white">SyncMeet</h2>
                      <p className="text-xs text-gray-400">AI Meeting Scheduler</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={onClose}
                    className="text-gray-400 hover:text-white hover:bg-white/10 lg:hidden"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>
              </div>

              {/* Navigation */}
              <nav className="flex-1 p-4 space-y-2">
                {menuItems.map((item, index) => {
                  const isActive = currentPage === item.page;
                  return (
                    <motion.div
                      key={item.name}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Link
                        to={createPageUrl(item.page)}
                        onClick={onClose}
                        className={`
                          group flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300
                          ${isActive 
                            ? 'bg-gradient-to-r from-violet-600/20 to-indigo-600/20 border border-violet-500/30 text-white' 
                            : 'text-gray-400 hover:text-white hover:bg-white/5'
                          }
                        `}
                      >
                        <div className={`
                          p-2 rounded-lg transition-all duration-300
                          ${isActive 
                            ? 'bg-gradient-to-br from-violet-500 to-indigo-600 text-white' 
                            : 'bg-white/5 group-hover:bg-white/10'
                          }
                        `}>
                          <item.icon className="w-4 h-4" />
                        </div>
                        <span className="font-medium">{item.name}</span>
                        {isActive && (
                          <ChevronRight className="w-4 h-4 ml-auto text-violet-400" />
                        )}
                      </Link>
                    </motion.div>
                  );
                })}
              </nav>

              {/* Footer */}
              <div className="p-4 border-t border-white/10">
                <motion.div
                  className="p-4 rounded-xl bg-gradient-to-r from-violet-600/10 to-indigo-600/10 border border-violet-500/20"
                  whileHover={{ scale: 1.02 }}
                  transition={{ type: "spring", stiffness: 300 }}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center">
                      <motion.div
                        className="w-2 h-2 rounded-full bg-white"
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                      />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">AI Active</p>
                      <p className="text-xs text-gray-400">Ready to negotiate</p>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}