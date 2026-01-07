import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import {
  Calendar,
  MapPin,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  MessageCircle,
  Search,
  Filter,
  ChevronRight,
  Sparkles,
  CalendarPlus
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import GlassCard from '@/components/ui/GlassCard';
import AnimatedButton from '@/components/ui/AnimatedButton';
import { base44 } from '@/api/base44Client';

const statusConfig = {
  draft: { icon: Clock, color: 'text-gray-400', bg: 'bg-gray-500/20', label: 'Draft' },
  negotiating: { icon: MessageCircle, color: 'text-blue-400', bg: 'bg-blue-500/20', label: 'Negotiating' },
  confirmed: { icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/20', label: 'Confirmed' },
  cancelled: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/20', label: 'Cancelled' },
  completed: { icon: CheckCircle, color: 'text-violet-400', bg: 'bg-violet-500/20', label: 'Completed' },
};

export default function MeetingHistory() {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    loadMeetings();
  }, []);

  const loadMeetings = async () => {
    const data = await base44.entities.Meeting.list('-created_date');
    setMeetings(data);
    setLoading(false);
  };

  const filteredMeetings = meetings.filter(meeting => {
    const matchesSearch = meeting.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          meeting.location?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || meeting.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getAcceptedCount = (meeting) => {
    return meeting.invitees?.filter(i => i.status === 'accepted').length || 0;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        >
          <Sparkles className="w-8 h-8 text-violet-400" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Meeting History</h1>
              <p className="text-gray-400">Track all your scheduled meetings</p>
            </div>
            <Link to={createPageUrl('CreateMeeting')}>
              <AnimatedButton icon={CalendarPlus}>New Meeting</AnimatedButton>
            </Link>
          </div>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6"
        >
          <GlassCard className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search meetings..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-48 bg-white/5 border-white/10 text-white">
                  <Filter className="w-4 h-4 mr-2 text-gray-400" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent className="bg-gray-900 border-white/10">
                  <SelectItem value="all" className="text-white">All Status</SelectItem>
                  <SelectItem value="negotiating" className="text-white">Negotiating</SelectItem>
                  <SelectItem value="confirmed" className="text-white">Confirmed</SelectItem>
                  <SelectItem value="cancelled" className="text-white">Cancelled</SelectItem>
                  <SelectItem value="completed" className="text-white">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </GlassCard>
        </motion.div>

        {/* Meetings List */}
        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {filteredMeetings.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-16"
              >
                <Calendar className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Meetings Found</h3>
                <p className="text-gray-400 mb-6">
                  {searchQuery || statusFilter !== 'all' 
                    ? 'Try adjusting your filters' 
                    : 'Start by creating your first meeting'}
                </p>
                <Link to={createPageUrl('CreateMeeting')}>
                  <AnimatedButton icon={CalendarPlus}>Create Meeting</AnimatedButton>
                </Link>
              </motion.div>
            ) : (
              filteredMeetings.map((meeting, index) => {
                const status = statusConfig[meeting.status] || statusConfig.draft;
                const StatusIcon = status.icon;
                const acceptedCount = getAcceptedCount(meeting);
                const totalInvitees = meeting.invitees?.length || 0;

                return (
                  <motion.div
                    key={meeting.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ delay: index * 0.05 }}
                    layout
                  >
                    <Link to={createPageUrl('NegotiationProgress') + `?meetingId=${meeting.id}`}>
                      <GlassCard className="p-5 group cursor-pointer hover:border-violet-500/30 transition-all">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                          {/* Status Icon */}
                          <div className={`p-3 rounded-xl ${status.bg} shrink-0 self-start sm:self-center`}>
                            <StatusIcon className={`w-6 h-6 ${status.color}`} />
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <h3 className="text-lg font-semibold text-white truncate">
                                {meeting.title}
                              </h3>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${status.bg} ${status.color}`}>
                                {status.label}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-400">
                              <span className="flex items-center gap-1.5">
                                <Calendar className="w-4 h-4" />
                                {meeting.proposed_date 
                                  ? new Date(meeting.proposed_date).toLocaleDateString()
                                  : 'No date'}
                              </span>
                              <span className="flex items-center gap-1.5">
                                <MapPin className="w-4 h-4" />
                                {meeting.location || 'No location'}
                              </span>
                              <span className="flex items-center gap-1.5">
                                <Users className="w-4 h-4" />
                                {acceptedCount}/{totalInvitees} confirmed
                              </span>
                            </div>
                          </div>

                          {/* Arrow */}
                          <ChevronRight className="w-5 h-5 text-gray-500 group-hover:text-violet-400 transition-colors shrink-0 hidden sm:block" />
                        </div>

                        {/* Progress Bar for Negotiating */}
                        {meeting.status === 'negotiating' && totalInvitees > 0 && (
                          <div className="mt-4 pt-4 border-t border-white/10">
                            <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
                              <span>Negotiation Progress</span>
                              <span>{Math.round((acceptedCount / totalInvitees) * 100)}%</span>
                            </div>
                            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                              <motion.div
                                className="h-full bg-gradient-to-r from-violet-600 to-indigo-600 rounded-full"
                                initial={{ width: 0 }}
                                animate={{ width: `${(acceptedCount / totalInvitees) * 100}%` }}
                                transition={{ duration: 0.5 }}
                              />
                            </div>
                          </div>
                        )}
                      </GlassCard>
                    </Link>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}