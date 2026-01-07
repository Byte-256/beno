import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { createPageUrl, combineDateTime } from '@/utils';
import {
  CalendarDays,
  MapPin,
  Users,
  FileText,
  Clock,
  Video,
  Building,
  Sparkles,
  Plus,
  X,
  Link as LinkIcon
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AnimatedButton from '@/components/ui/AnimatedButton';
import GlassCard from '@/components/ui/GlassCard';
import InviteeForm from '@/components/meeting/InviteeForm';
import InviteeList from '@/components/meeting/InviteeList';
import { base44 } from '@/api/base44Client';

export default function CreateMeeting() {
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [meeting, setMeeting] = useState({
    title: '',
    description: '',
    proposed_date: '',
    alternative_dates: [],
    location: '',
    location_type: 'in_person',
    virtual_link: '',
    invitees: [],
    notes: ''
  });
  const [newAltDate, setNewAltDate] = useState('');

  // Helper to ensure date and time are always combined correctly
  // This needs to be defined here or imported from utils
  // For now, it's defined in utils and imported above.

  useEffect(() => {
    // Test backend connection first
    testBackendConnection();
    loadMembers();
  }, []);

  const testBackendConnection = async () => {
    console.log('🔌 Testing backend connection...');
    const connectionTest = await base44.testConnection();

    if (!connectionTest.success) {
      console.error('❌ Backend connection failed:', connectionTest.message);
      alert(`Backend connection failed: ${connectionTest.message}\n\nPlease ensure the backend server is running on http://localhost:8000`);
      return;
    }

    console.log('✅ Backend connection established');
  };

  const loadMembers = async () => {
    const data = await base44.entities.Member.list();
    setMembers(data);
  };

  const handleAddInvitee = (invitee) => {
    setMeeting(prev => ({
      ...prev,
      invitees: [...prev.invitees, invitee]
    }));
  };

  const handleSelectMember = (member) => {
    const exists = meeting.invitees.some(i => i.phone === member.phone);
    if (!exists) {
      handleAddInvitee({
        name: member.name,
        phone: member.phone,
        email: member.email,
        company: member.company,
        status: 'pending'
      });
    }
  };

  const handleRemoveInvitee = (index) => {
    setMeeting(prev => ({
      ...prev,
      invitees: prev.invitees.filter((_, i) => i !== index)
    }));
  };

  const handleAddAltDate = () => {
    if (newAltDate && !meeting.alternative_dates.includes(newAltDate)) {
      setMeeting(prev => ({
        ...prev,
        alternative_dates: [...prev.alternative_dates, newAltDate]
      }));
      setNewAltDate('');
    }
  };

  const handleRemoveAltDate = (index) => {
    setMeeting(prev => ({
      ...prev,
      alternative_dates: prev.alternative_dates.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // 🔍 DETAILED LOGGING: Form Validation
    console.log('🔍 FORM VALIDATION CHECK:');
    console.log('  - Title:', meeting.title);
    console.log('  - Proposed Date:', meeting.proposed_date);
    console.log('  - Location:', meeting.location);
    console.log('  - Location Type:', meeting.location_type);
    console.log('  - Invitees Count:', meeting.invitees.length);
    console.log('  - Invitees:', meeting.invitees);

    if (!meeting.title || !meeting.proposed_date || !meeting.location || meeting.invitees.length === 0) {
      console.error('❌ FORM VALIDATION FAILED - Missing required fields');
      alert('Please fill in all required fields (Title, Date, Location, and at least one invitee)');
      return;
    }

    setLoading(true);
    console.log('🚀 STARTING CREATE MEETING FLOW...');

    try {
      // STEP 1: CREATE MEETING IN BACKEND
      console.log('📝 STEP 1: PREPARING MEETING PAYLOAD');
      const meetingPayload = {
        title: meeting.title,
        description: meeting.description,
        invitee_emails: meeting.invitees.map(inv => inv.email),
        duration: meeting.duration || 60,
        meeting_type: meeting.meeting_type || 'general',
        privacy_level: meeting.privacy_level || 'PRIVATE',
        location: meeting.location,
        virtual_meeting_url: meeting.virtual_link,
        proposed_times: [meeting.proposed_date, ...meeting.alternative_dates],
        status: 'PENDING'
      };

      console.log('📤 Meeting Payload:', JSON.stringify(meetingPayload, null, 2));

      console.log('🌐 CALLING API: base44.entities.Meeting.create()');
      const createdMeeting = await base44.entities.Meeting.create(meetingPayload);
      console.log('✅ STEP 1 SUCCESS - Meeting created:', JSON.stringify(createdMeeting, null, 2));

      // STEP 2: SAVE/UPDATE MEMBERS DATABASE
      console.log('👥 STEP 2: UPDATING MEMBERS DATABASE');
      console.log('Current members in system:', members);

      for (const invitee of meeting.invitees) {
        console.log(`🔍 Processing invitee: ${invitee.name} (${invitee.email})`);
        const existingMember = members.find(m => m.phone === invitee.phone);

        if (!existingMember) {
          console.log(`➕ Creating new member for ${invitee.name}`);
          const newMember = {
            name: invitee.name,
            phone: invitee.phone,
            email: invitee.email,
            company: invitee.company,
            meetings_count: 1
          };
          console.log('📤 New member payload:', JSON.stringify(newMember, null, 2));

          const createResult = await base44.entities.Member.create(newMember);
          console.log(`✅ Created new member: ${invitee.name}`, createResult);
        } else {
          console.log(`🔄 Updating existing member: ${invitee.name}`);
          console.log('Current member data:', JSON.stringify(existingMember, null, 2));

          const updatePayload = {
            meetings_count: (existingMember.meetings_count || 0) + 1
          };
          console.log('📤 Update payload:', JSON.stringify(updatePayload, null, 2));

          const updateResult = await base44.entities.Member.update(existingMember.id, updatePayload);
          console.log(`✅ Updated member: ${invitee.name}`, updateResult);
        }
      }

      // STEP 3: START NEGOTIATION PROCESS
      console.log('🤝 STEP 3: STARTING AI NEGOTIATION');
      console.log('📤 Meeting ID for negotiation:', createdMeeting.id);

      const negotiationResult = await base44.negotiation.start(createdMeeting.id);
      console.log('🔄 Negotiation API Response:', JSON.stringify(negotiationResult, null, 2));

      if (negotiationResult && negotiationResult.success) {
        console.log('✅ STEP 3 SUCCESS - Negotiation started:', negotiationResult.negotiation_id);

        // STEP 4: NAVIGATE TO TRACKING PAGE
        console.log('📍 STEP 4: NAVIGATING TO NEGOTIATION TRACKING');
        const trackingUrl = createPageUrl('NegotiationProgress') + `?meetingId=${createdMeeting.id}`;
        console.log('🌐 Navigation URL:', trackingUrl);

        navigate(trackingUrl);
        console.log('✅ STEP 4 SUCCESS - Navigation completed');
      } else {
        console.error('❌ STEP 3 FAILED - Negotiation failed to start:', negotiationResult);
        const errorMsg = negotiationResult?.reason || 'Unknown error occurred while starting negotiation';
        console.error('Detailed error:', JSON.stringify(negotiationResult, null, 2));
        alert(`Failed to start negotiation: ${errorMsg}`);
      }

    } catch (error) {
      console.error('💥 CRITICAL ERROR IN MEETING CREATION FLOW');
      console.error('Error object:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);

      // Try to get more specific error details
      if (error.response) {
        console.error('API Response Error:', {
          status: error.response.status,
          statusText: error.response.statusText,
          data: error.response.data
        });
      }

      alert(`Failed to create meeting: ${error.message || 'Unknown error. Check console for details.'}`);
    } finally {
      console.log('🏁 CREATE MEETING FLOW COMPLETED');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Create New Meeting</h1>
          <p className="text-gray-400">Fill in the details and let AI handle the scheduling</p>
        </motion.div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <GlassCard className="p-6">
              <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                <FileText className="w-5 h-5 text-violet-400" />
                Meeting Details
              </h2>

              <div className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-gray-300">Meeting Title *</Label>
                  <Input
                    value={meeting.title}
                    onChange={(e) => setMeeting({ ...meeting, title: e.target.value })}
                    placeholder="e.g., Project Kickoff Meeting"
                    className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50 h-12"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-gray-300">Description / Agenda</Label>
                  <Textarea
                    value={meeting.description}
                    onChange={(e) => setMeeting({ ...meeting, description: e.target.value })}
                    placeholder="Describe the purpose and agenda of the meeting..."
                    className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50 min-h-[100px]"
                  />
                </div>
              </div>
            </GlassCard>
          </motion.div>

          {/* Date & Time */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <GlassCard className="p-6">
              <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-violet-400" />
                Date & Time
              </h2>

              <div className="space-y-5">
                <div className="flex gap-4 ">
                  <div className="w-full">
                    <Label className="text-gray-300">Proposed Date *</Label>
                    <Input
                      type="date"
                      value={meeting.proposed_date ? meeting.proposed_date.split("T")[0] : ""}
                      onChange={(e) => {
                        const datePart = e.target.value;
                        const timePart = meeting.proposed_date ? meeting.proposed_date.split("T")[1] ?? "" : "";
                        setMeeting({ ...meeting, proposed_date: combineDateTime(datePart, timePart) });
                      }}
                      className="bg-white/5 border-white/10 text-white h-12"
                      required
                    />
                  </div>
                  <div className="w-full">
                    <Label className="text-gray-300">Proposed Time *</Label>
                    <Input
                      type="time"
                      value={meeting.proposed_date ? meeting.proposed_date.split("T")[1] ?? "" : ""}
                      onChange={(e) => {
                        const timePart = e.target.value;
                        const datePart = meeting.proposed_date ? meeting.proposed_date.split("T")[0] ?? "" : "";
                        setMeeting({ ...meeting, proposed_date: combineDateTime(datePart, timePart) });
                      }}
                      className="bg-white/5 border-white/10 text-white h-12"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <Label className="text-gray-300">Alternative Dates (Optional)</Label>
                  <div className="flex gap-2">
                    <Input
                      type="datetime-local"
                      value={newAltDate}
                      onChange={(e) => setNewAltDate(e.target.value)}
                      className="bg-white/5 border-white/10 text-white focus:border-violet-500/50 h-12"
                    />
                    <AnimatedButton
                      type="button"
                      variant="secondary"
                      size="icon"
                      onClick={handleAddAltDate}
                    >
                      <Plus className="w-5 h-5" />
                    </AnimatedButton>
                  </div>

                  {meeting.alternative_dates.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {meeting.alternative_dates.map((date, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-violet-500/10 border border-violet-500/30 text-sm text-violet-300"
                        >
                          <Clock className="w-3 h-3" />
                          {new Date(date).toLocaleString()}
                          <button
                            type="button"
                            onClick={() => handleRemoveAltDate(index)}
                            className="hover:text-white transition-colors"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </GlassCard>
          </motion.div>

          {/* Location */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <GlassCard className="p-6">
              <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-violet-400" />
                Location
              </h2>

              <div className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-gray-300">Meeting Type *</Label>
                  <Select
                    value={meeting.location_type}
                    onValueChange={(value) => setMeeting({ ...meeting, location_type: value })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/10 text-white h-12">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-900 border-white/10">
                      <SelectItem value="in_person" className="text-white hover:bg-white/10">
                        <span className="flex items-center gap-2">
                          <Building className="w-4 h-4" /> In Person
                        </span>
                      </SelectItem>
                      <SelectItem value="virtual" className="text-white hover:bg-white/10">
                        <span className="flex items-center gap-2">
                          <Video className="w-4 h-4" /> Virtual
                        </span>
                      </SelectItem>
                      <SelectItem value="hybrid" className="text-white hover:bg-white/10">
                        <span className="flex items-center gap-2">
                          <MapPin className="w-4 h-4" /> Hybrid
                        </span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-gray-300">
                    {meeting.location_type === 'virtual' ? 'Virtual Platform' : 'Venue / Address'} *
                  </Label>
                  <Input
                    value={meeting.location}
                    onChange={(e) => setMeeting({ ...meeting, location: e.target.value })}
                    placeholder={meeting.location_type === 'virtual' ? 'e.g., Zoom, Google Meet' : 'e.g., 123 Business Ave, NYC'}
                    className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50 h-12"
                    required
                  />
                </div>

                {(meeting.location_type === 'virtual' || meeting.location_type === 'hybrid') && (
                  <div className="space-y-2">
                    <Label className="text-gray-300 flex items-center gap-2">
                      <LinkIcon className="w-4 h-4" />
                      Meeting Link
                    </Label>
                    <Input
                      value={meeting.virtual_link}
                      onChange={(e) => setMeeting({ ...meeting, virtual_link: e.target.value })}
                      placeholder="https://zoom.us/j/..."
                      className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50 h-12"
                    />
                  </div>
                )}
              </div>
            </GlassCard>
          </motion.div>

          {/* Invitees */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <GlassCard className="p-6">
              <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                <Users className="w-5 h-5 text-violet-400" />
                Invitees
                {meeting.invitees.length > 0 && (
                  <span className="ml-auto text-sm font-normal text-gray-400">
                    {meeting.invitees.length} added
                  </span>
                )}
              </h2>

              <InviteeList
                invitees={meeting.invitees}
                onRemove={handleRemoveInvitee}
              />

              <div className="mt-4">
                <InviteeForm
                  onAdd={handleAddInvitee}
                  existingMembers={members.filter(m => !meeting.invitees.some(i => i.phone === m.phone))}
                  onSelectMember={handleSelectMember}
                />
              </div>
            </GlassCard>
          </motion.div>

          {/* Notes */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <GlassCard className="p-6">
              <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                <FileText className="w-5 h-5 text-violet-400" />
                Additional Notes
              </h2>

              <Textarea
                value={meeting.notes}
                onChange={(e) => setMeeting({ ...meeting, notes: e.target.value })}
                placeholder="Any additional information for the AI negotiator..."
                className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50 min-h-[100px]"
              />
            </GlassCard>
          </motion.div>

          {/* Submit */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="flex justify-end gap-4"
          >
            <AnimatedButton
              type="submit"
              size="lg"
              icon={Sparkles}
              loading={loading}
              disabled={!meeting.title || !meeting.proposed_date || !meeting.location || meeting.invitees.length === 0}
            >
              Create Meeting & Start Negotiation
            </AnimatedButton>
          </motion.div>
        </form>
      </div>
    </div>
  );
}