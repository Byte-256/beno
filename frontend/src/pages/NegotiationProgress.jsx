import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
  CalendarDays, 
  Clock, 
  Users, 
  MessageSquare, 
  CheckCircle, 
  AlertCircle, 
  ArrowLeft,
  RefreshCw,
  MapPin,
  Video,
  Phone
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import AnimatedButton from '@/components/ui/AnimatedButton';
import GlassCard from '@/components/ui/GlassCard';

const NEGOTIATION_STATUS = {
  PENDING: 'pending',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  FAILED: 'failed'
};

export default function NegotiationProgress() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const meetingId = searchParams.get('meetingId');
  
  const [meeting, setMeeting] = useState(null);
  const [negotiationStatus, setNegotiationStatus] = useState(NEGOTIATION_STATUS.PENDING);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [responses, setResponses] = useState([]);
  const [negotiationDetails, setNegotiationDetails] = useState(null);

  useEffect(() => {
    if (!meetingId) {
      navigate(createPageUrl('Create_Meeting'));
      return;
    }

    loadNegotiationStatus();
    
    // Set up polling for real-time updates
    const interval = setInterval(loadNegotiationStatus, 5000); // Poll every 5 seconds
    
    return () => clearInterval(interval);
  }, [meetingId]);

  const loadNegotiationStatus = async () => {
    try {
      console.log('🔄 Loading negotiation status for meeting:', meetingId);
      const statusData = await base44.negotiation.getStatus(meetingId);
      
      console.log('📋 Status data received:', statusData);
      
      setMeeting(statusData.meeting);
      setNegotiationDetails(statusData.negotiation);
      
      if (statusData.negotiation) {
        console.log('🤝 Negotiation found with status:', statusData.negotiation.status);
        setNegotiationStatus(statusData.negotiation.status);
        setResponses(statusData.negotiation.responses || []);
      } else {
        console.log('📭 No negotiation found for this meeting');
        setNegotiationStatus(NEGOTIATION_STATUS.PENDING);
        setResponses([]);
      }
      
      setError(null);
    } catch (err) {
      console.error('❌ Error loading negotiation status:', err);
      setError('Failed to load negotiation status');
    } finally {
      setLoading(false);
    }
  };

  const handleStartNegotiation = async () => {
    try {
      setLoading(true);
      const result = await base44.negotiation.start(meetingId);
      if (result.success) {
        setNegotiationStatus(NEGOTIATION_STATUS.ACTIVE);
        setNegotiationDetails(result);
      }
    } catch (err) {
      console.error('Error starting negotiation:', err);
      setError('Failed to start negotiation');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = () => {
    switch (negotiationStatus) {
      case NEGOTIATION_STATUS.COMPLETED:
        return <CheckCircle className="w-8 h-8 text-green-500" />;
      case NEGOTIATION_STATUS.ACTIVE:
        return <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />;
      case NEGOTIATION_STATUS.FAILED:
        return <AlertCircle className="w-8 h-8 text-red-500" />;
      default:
        return <Clock className="w-8 h-8 text-yellow-500" />;
    }
  };

  const getStatusText = () => {
    switch (negotiationStatus) {
      case NEGOTIATION_STATUS.COMPLETED:
        return 'Negotiation Completed';
      case NEGOTIATION_STATUS.ACTIVE:
        return 'Negotiation in Progress';
      case NEGOTIATION_STATUS.FAILED:
        return 'Negotiation Failed';
      default:
        return 'Waiting to Start';
    }
  };

  const getStatusColor = () => {
    switch (negotiationStatus) {
      case NEGOTIATION_STATUS.COMPLETED:
        return 'text-green-400';
      case NEGOTIATION_STATUS.ACTIVE:
        return 'text-blue-400';
      case NEGOTIATION_STATUS.FAILED:
        return 'text-red-400';
      default:
        return 'text-yellow-400';
    }
  };

  if (loading && !meeting) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <RefreshCw className="w-12 h-12 text-violet-500" />
        </motion.div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <GlassCard className="p-8 max-w-md text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">Error</h2>
          <p className="text-gray-400 mb-6">{error}</p>
          <AnimatedButton onClick={() => navigate(createPageUrl('Create_Meeting'))}>
            Go Back
          </AnimatedButton>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-4 mb-4">
            <AnimatedButton
              variant="secondary"
              size="icon"
              onClick={() => navigate(createPageUrl('Create_Meeting'))}
            >
              <ArrowLeft className="w-5 h-5" />
            </AnimatedButton>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Negotiation Progress</h1>
          </div>
          
          {meeting && (
            <div className="flex items-center gap-2">
              {getStatusIcon()}
              <span className={`text-lg font-semibold ${getStatusColor()}`}>
                {getStatusText()}
              </span>
            </div>
          )}
        </motion.div>

        {/* Meeting Details */}
        {meeting && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-6"
          >
            <GlassCard className="p-6">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-violet-400" />
                {meeting.title}
              </h2>
              
              <div className="grid md:grid-cols-2 gap-4 text-gray-300">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  <span>{meeting.invitees?.length || 0} invitees</span>
                </div>
                
                {meeting.location && (
                  <div className="flex items-center gap-2">
                    {meeting.virtual_meeting_url ? <Video className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
                    <span>{meeting.location}</span>
                  </div>
                )}
                
                {meeting.selected_time && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    <span>{new Date(meeting.selected_time).toLocaleString()}</span>
                  </div>
                )}
              </div>
            </GlassCard>
          </motion.div>
        )}

        {/* Negotiation Actions */}
        {negotiationStatus === NEGOTIATION_STATUS.PENDING && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-6"
          >
            <GlassCard className="p-6 text-center">
              <MessageSquare className="w-16 h-16 text-violet-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Ready to Start Negotiation</h3>
              <p className="text-gray-400 mb-6">
                The AI will help find the best time and location for all participants.
              </p>
              
              <AnimatedButton
                onClick={handleStartNegotiation}
                loading={loading}
                icon={MessageSquare}
              >
                Start AI Negotiation
              </AnimatedButton>
            </GlassCard>
          </motion.div>
        )}

        {/* Active Negotiation */}
        {negotiationStatus === NEGOTIATION_STATUS.ACTIVE && negotiationDetails && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-6"
          >
            <GlassCard className="p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-violet-400" />
                Negotiation Round {negotiationDetails.round_number}
              </h3>
              
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-medium text-gray-400 mb-2">Proposed Times:</h4>
                  <div className="space-y-2">
                    {negotiationDetails.proposed_times?.map((time, index) => (
                      <div key={index} className="flex items-center gap-2 text-gray-300">
                        <Clock className="w-4 h-4" />
                        {new Date(time).toLocaleString()}
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <h4 className="text-sm font-medium text-gray-400 mb-2">Proposed Locations:</h4>
                  <div className="space-y-2">
                    {negotiationDetails.proposed_locations?.map((location, index) => (
                      <div key={index} className="flex items-center gap-2 text-gray-300">
                        <MapPin className="w-4 h-4" />
                        {location}
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <h4 className="text-sm font-medium text-gray-400 mb-2">
                    Responses: {responses.length} / {meeting?.invitees?.length || 0}
                  </h4>
                  <div className="w-full bg-gray-700 rounded-full h-2">
                    <div 
                      className="bg-violet-500 h-2 rounded-full transition-all duration-300"
                      style={{ 
                        width: `${(responses.length / Math.max(1, meeting?.invitees?.length || 1)) * 100}%` 
                      }}
                    />
                  </div>
                </div>
                
                {negotiationDetails.deadline && (
                  <p className="text-sm text-gray-400">
                    Deadline: {new Date(negotiationDetails.deadline).toLocaleString()}
                  </p>
                )}
              </div>
            </GlassCard>
          </motion.div>
        )}

        {/* Completed */}
        {negotiationStatus === NEGOTIATION_STATUS.COMPLETED && meeting?.selected_time && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <GlassCard className="p-6 text-center">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-white mb-2">Meeting Scheduled!</h3>
              <p className="text-gray-400 mb-6">
                All parties agreed on the final time and location.
              </p>
              
              <div className="space-y-3 text-left bg-green-500/10 border border-green-500/30 rounded-lg p-4 mb-6">
                <div className="flex items-center gap-2 text-green-300">
                  <Clock className="w-4 h-4" />
                  <span>{new Date(meeting.selected_time).toLocaleString()}</span>
                </div>
                {meeting.location && (
                  <div className="flex items-center gap-2 text-green-300">
                    {meeting.virtual_meeting_url ? <Video className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
                    <span>{meeting.location}</span>
                  </div>
                )}
              </div>
              
              <div className="flex gap-4 justify-center">
                <AnimatedButton onClick={() => navigate(createPageUrl('Create_Meeting'))}>
                  Create Another Meeting
                </AnimatedButton>
              </div>
            </GlassCard>
          </motion.div>
        )}

        {/* Refresh Button */}
        <div className="fixed bottom-6 right-6">
          <AnimatedButton
            variant="secondary"
            size="icon"
            onClick={loadNegotiationStatus}
            className="rounded-full shadow-lg"
          >
            <RefreshCw className="w-5 h-5" />
          </AnimatedButton>
        </div>
      </div>
    </div>
  );
}