import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Phone, Mail, Building, User, Clock, CheckCircle, XCircle, MessageCircle } from 'lucide-react';
import GlassCard from '@/components/ui/GlassCard';

const statusConfig = {
  pending: { icon: Clock, color: 'text-yellow-400', bg: 'bg-yellow-500/10', label: 'Pending' },
  negotiating: { icon: MessageCircle, color: 'text-blue-400', bg: 'bg-blue-500/10', label: 'Negotiating' },
  accepted: { icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/10', label: 'Accepted' },
  declined: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', label: 'Declined' },
  rescheduling: { icon: Clock, color: 'text-orange-400', bg: 'bg-orange-500/10', label: 'Rescheduling' },
};

export default function InviteeList({ invitees, onRemove, showStatus = false }) {
  if (!invitees || invitees.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <User className="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p>No invitees added yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <AnimatePresence mode="popLayout">
        {invitees.map((invitee, index) => {
          const status = statusConfig[invitee.status] || statusConfig.pending;
          const StatusIcon = status.icon;

          return (
            <motion.div
              key={invitee.phone || index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20, height: 0 }}
              transition={{ duration: 0.2 }}
              layout
            >
              <GlassCard className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500/20 to-indigo-500/20 border border-violet-500/30 flex items-center justify-center shrink-0">
                      <span className="text-violet-400 font-semibold">
                        {invitee.name?.charAt(0).toUpperCase() || '?'}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-white font-medium truncate">{invitee.name}</h4>
                      <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-gray-400">
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {invitee.phone}
                        </span>
                        {invitee.email && (
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {invitee.email}
                          </span>
                        )}
                        {invitee.company && (
                          <span className="flex items-center gap-1">
                            <Building className="w-3 h-3" />
                            {invitee.company}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {showStatus && (
                      <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${status.bg}`}>
                        <StatusIcon className={`w-3.5 h-3.5 ${status.color}`} />
                        <span className={`text-xs font-medium ${status.color}`}>
                          {status.label}
                        </span>
                      </div>
                    )}
                    {onRemove && (
                      <motion.button
                        onClick={() => onRemove(index)}
                        className="p-2 rounded-lg hover:bg-red-500/10 text-gray-400 hover:text-red-400 transition-colors"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        <X className="w-4 h-4" />
                      </motion.button>
                    )}
                  </div>
                </div>

                {invitee.response_notes && showStatus && (
                  <div className="mt-3 pt-3 border-t border-white/10">
                    <p className="text-sm text-gray-400 italic">"{invitee.response_notes}"</p>
                  </div>
                )}
              </GlassCard>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}