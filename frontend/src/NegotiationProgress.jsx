import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import {
  MessageCircle,
  CheckCircle,
  XCircle,
  Clock,
  Sparkles,
  Calendar,
  MapPin,
  Users,
  RefreshCw,
  ExternalLink,
  Loader2
} from 'lucide-react';
import GlassCard from '@/components/ui/GlassCard';
import AnimatedButton from '@/components/ui/AnimatedButton';
import InviteeList from '@/components/meeting/InviteeList';
import { base44 } from '@/api/base44Client';

const statusConfig = {
  pending: { icon: Clock, color: 'text-yellow-400', bg: 'bg-yellow-500/20', label: 'Waiting to Contact' },
  negotiating: { icon: MessageCircle, color: 'text-blue-400', bg: 'bg-blue-500/20', label: 'In Conversation' },
  accepted: { icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/20', label: 'Confirmed' },
  declined: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/20', label: 'Declined' },
  rescheduling: { icon: RefreshCw, color: 'text-orange-400', bg: 'bg-orange-500/20', label: 'Rescheduling' },
};

export default function NegotiationProgress() {
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const urlParams = new URLSearchParams(window.location.search);
  const meetingId = urlParams.get('meetingId');

  useEffect(() => {
    if (meetingId) {
      loadMeeting();
    }
  }, [meetingId]);

  const loadMeeting = async () => {
    const meetings = await base44.entities.Meeting.filter({ id: meetingId });
    if (meetings.length > 0) {
      setMeeting(meetings[0]);
    }
    setLoading(false);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadMeeting();
    setTimeout(() => setRefreshing(false), 500);
  };

  const getProgress = () => {
    if (!meeting?.invitees) return 0;
    const responded = meeting.invitees.filter(i => i.status === 'accepted' || i.status === 'declined').length;
    return Math.round((responded / meeting.invitees.length) * 100);
  };

  const getStatusCounts = () => {
    if (!meeting?.invitees) return {};
    return meeting.invitees.reduce((acc, invitee) => {
      acc[invitee.status] = (acc[invitee.status] || 0) + 1;
      return acc;
    }, {});
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="relative mx-auto w-24 h-24 mb-6">
            <motion.div
              className="absolute inset-0 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600"
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              style={{ filter: 'blur(20px)', opacity: 0.5 }}
            />
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 flex items-center justify-center">
              <Sparkles className="w-10 h-10 text-white" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Initializing Negotiation</h2>
          <p className="text-gray-400">Please wait while we contact your invitees...</p>
        </motion.div>
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <GlassCard className="p-8 text-center max-w-md">
          <XCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Meeting Not Found</h2>
          <p className="text-gray-400 mb-6">The meeting you're looking for doesn't exist.</p>
          <Link to={createPageUrl('CreateMeeting')}>
            <AnimatedButton>Create New Meeting</AnimatedButton>
          </Link>
        </GlassCard>
      </div>
    );
  }

  const progress = getProgress();
  const statusCounts = getStatusCounts();

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">{meeting.title}</h1>
              <p className="text-gray-400">AI is negotiating with your invitees</p>
            </div>
            <AnimatedButton
              variant="secondary"
              onClick={handleRefresh}
              icon={refreshing ? Loader2 : RefreshCw}
              loading={refreshing}
            >
              Refresh Status
            </AnimatedButton>
          </div>
        </motion.div>

        {/* Progress Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6"
        >
          <GlassCard className="p-6" glow>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">Negotiation Progress</h2>
              <div className="flex items-center gap-2">
                <motion.div
                  className="w-3 h-3 rounded-full bg-green-500"
                  animate={{ scale: [1, 1.2, 1], opacity: [1, 0.7, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                <span className="text-sm text-green-400">Active</span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="relative h-4 bg-white/10 rounded-full overflow-hidden mb-4">
              <motion.div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-violet-600 to-indigo-600 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
              />
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                animate={{ x: ['-100%', '100%'] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              />
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">{progress}% Complete</span>
              <span className="text-gray-400">
                {meeting.invitees?.filter(i => i.status === 'accepted').length || 0} / {meeting.invitees?.length || 0} Confirmed
              </span>
            </div>

            {/* Status Breakdown */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
              {Object.entries(statusConfig).filter(([key]) => statusCounts[key]).map(([key, config]) => {
                const Icon = config.icon;
                return (
                  <motion.div
                    key={key}
                    className={`p-3 rounded-xl ${config.bg} border border-white/10`}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    whileHover={{ scale: 1.02 }}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Icon className={`w-4 h-4 ${config.color}`} />
                      <span className="text-2xl font-bold text-white">{statusCounts[key] || 0}</span>
                    </div>
                    <p className="text-xs text-gray-400">{config.label}</p>
                  </motion.div>
                );
              })}
            </div>
          </GlassCard>
        </motion.div>

        {/* Meeting Details */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-6"
        >
          <GlassCard className="p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Meeting Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-violet-500/20">
                  <Calendar className="w-4 h-4 text-violet-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-400">Proposed Date</p>
                  <p className="text-white">
                    {meeting.proposed_date ? new Date(meeting.proposed_date).toLocaleString() : 'Not set'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-indigo-500/20">
                  <MapPin className="w-4 h-4 text-indigo-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-400">Location</p>
                  <p className="text-white">{meeting.location}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-purple-500/20">
                  <Users className="w-4 h-4 text-purple-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-400">Invitees</p>
                  <p className="text-white">{meeting.invitees?.length || 0} people</p>
                </div>
              </div>
              {meeting.virtual_link && (
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-blue-500/20">
                    <ExternalLink className="w-4 h-4 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Meeting Link</p>
                    <a 
                      href={meeting.virtual_link} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 transition-colors"
                    >
                      Join Meeting
                    </a>
                  </div>
                </div>
              )}
            </div>
          </GlassCard>
        </motion.div>

        {/* Invitee Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <GlassCard className="p-6">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-violet-400" />
              Invitee Responses
            </h2>
            <InviteeList invitees={meeting.invitees} showStatus />
          </GlassCard>
        </motion.div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-6 flex flex-wrap gap-4"
        >
          <Link to={createPageUrl('MeetingHistory')}>
            <AnimatedButton variant="secondary">
              View All Meetings
            </AnimatedButton>
          </Link>
          <Link to={createPageUrl('CreateMeeting')}>
            <AnimatedButton variant="ghost">
              Create Another Meeting
            </AnimatedButton>
          </Link>
        </motion.div>
      </div>
    </div>
  );
}