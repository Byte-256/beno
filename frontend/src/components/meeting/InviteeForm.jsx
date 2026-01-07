import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, UserPlus, Phone, Mail, Building, User } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AnimatedButton from '@/components/ui/AnimatedButton';
import GlassCard from '@/components/ui/GlassCard';

export default function InviteeForm({ onAdd, existingMembers = [], onSelectMember }) {
  const [showForm, setShowForm] = useState(false);
  const [invitee, setInvitee] = useState({
    name: '',
    phone: '',
    email: '',
    company: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!invitee.name || !invitee.phone) return;
    onAdd({ ...invitee, status: 'pending' });
    setInvitee({ name: '', phone: '', email: '', company: '' });
    setShowForm(false);
  };

  return (
    <div className="space-y-4">
      {/* Existing Members Quick Select */}
      {existingMembers.length > 0 && (
        <div className="space-y-2">
          <Label className="text-gray-300 text-sm">Quick Add from Members</Label>
          <div className="flex flex-wrap gap-2">
            {existingMembers.slice(0, 5).map((member) => (
              <motion.button
                key={member.id}
                type="button"
                onClick={() => onSelectMember(member)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-gray-300 hover:bg-white/10 hover:border-violet-500/30 transition-all"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <User className="w-3 h-3 text-violet-400" />
                {member.name}
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* Add New Button */}
      <AnimatePresence mode="wait">
        {!showForm ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <AnimatedButton
              variant="secondary"
              onClick={() => setShowForm(true)}
              icon={UserPlus}
              className="w-full"
            >
              Add New Invitee
            </AnimatedButton>
          </motion.div>
        ) : (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleSubmit}
          >
            <GlassCard className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-white">New Invitee</h4>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-gray-300 text-sm flex items-center gap-2">
                    <User className="w-3 h-3" />
                    Name *
                  </Label>
                  <Input
                    value={invitee.name}
                    onChange={(e) => setInvitee({ ...invitee, name: e.target.value })}
                    placeholder="John Doe"
                    className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-gray-300 text-sm flex items-center gap-2">
                    <Phone className="w-3 h-3" />
                    WhatsApp Number *
                  </Label>
                  <Input
                    value={invitee.phone}
                    onChange={(e) => setInvitee({ ...invitee, phone: e.target.value })}
                    placeholder="+1 234 567 8900"
                    className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-gray-300 text-sm flex items-center gap-2">
                    <Mail className="w-3 h-3" />
                    Email
                  </Label>
                  <Input
                    type="email"
                    value={invitee.email}
                    onChange={(e) => setInvitee({ ...invitee, email: e.target.value })}
                    placeholder="john@example.com"
                    className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-gray-300 text-sm flex items-center gap-2">
                    <Building className="w-3 h-3" />
                    Company
                  </Label>
                  <Input
                    value={invitee.company}
                    onChange={(e) => setInvitee({ ...invitee, company: e.target.value })}
                    placeholder="Company Inc."
                    className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <AnimatedButton
                  type="button"
                  variant="ghost"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </AnimatedButton>
                <AnimatedButton
                  type="button"
                  onClick={handleSubmit}
                  icon={UserPlus}
                >
                  Add Invitee
                </AnimatedButton>
              </div>
            </GlassCard>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}