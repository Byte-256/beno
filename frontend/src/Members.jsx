import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Search,
  UserPlus,
  Phone,
  Mail,
  Building,
  Calendar,
  Trash2,
  Edit2,
  X,
  Check,
  Sparkles
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import GlassCard from '@/components/ui/GlassCard';
import AnimatedButton from '@/components/ui/AnimatedButton';
import { base44 } from '@/api/base44Client';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Members() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    company: '',
    role: '',
    notes: ''
  });

  useEffect(() => {
    loadMembers();
  }, []);

  const loadMembers = async () => {
    const data = await base44.entities.Member.list('-created_date');
    setMembers(data);
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.phone) return;

    if (editingMember) {
      await base44.entities.Member.update(editingMember.id, formData);
    } else {
      await base44.entities.Member.create(formData);
    }

    setFormData({ name: '', phone: '', email: '', company: '', role: '', notes: '' });
    setShowAddForm(false);
    setEditingMember(null);
    loadMembers();
  };

  const handleEdit = (member) => {
    setFormData({
      name: member.name || '',
      phone: member.phone || '',
      email: member.email || '',
      company: member.company || '',
      role: member.role || '',
      notes: member.notes || ''
    });
    setEditingMember(member);
    setShowAddForm(true);
  };

  const handleDelete = async (member) => {
    await base44.entities.Member.delete(member.id);
    setDeleteConfirm(null);
    loadMembers();
  };

  const filteredMembers = members.filter(member =>
    member.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    member.phone?.includes(searchQuery) ||
    member.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    member.company?.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
              <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Members</h1>
              <p className="text-gray-400">Manage your contact list for meetings</p>
            </div>
            <AnimatedButton
              icon={UserPlus}
              onClick={() => {
                setFormData({ name: '', phone: '', email: '', company: '', role: '', notes: '' });
                setEditingMember(null);
                setShowAddForm(true);
              }}
            >
              Add Member
            </AnimatedButton>
          </div>
        </motion.div>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6"
        >
          <GlassCard className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search members..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50"
              />
            </div>
          </GlassCard>
        </motion.div>

        {/* Add/Edit Form */}
        <AnimatePresence>
          {showAddForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-6 overflow-hidden"
            >
              <GlassCard className="p-6" glow>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-white">
                    {editingMember ? 'Edit Member' : 'Add New Member'}
                  </h2>
                  <button
                    onClick={() => {
                      setShowAddForm(false);
                      setEditingMember(null);
                    }}
                    className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <Label className="text-gray-300">Name *</Label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="John Doe"
                        className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-gray-300">WhatsApp Number *</Label>
                      <Input
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+1 234 567 8900"
                        className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-gray-300">Email</Label>
                      <Input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="john@example.com"
                        className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-gray-300">Company</Label>
                      <Input
                        value={formData.company}
                        onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                        placeholder="Company Inc."
                        className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-gray-300">Role / Title</Label>
                      <Input
                        value={formData.role}
                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                        placeholder="CEO, Manager, etc."
                        className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-gray-300">Notes</Label>
                    <Textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Any notes about this contact..."
                      className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-violet-500/50 min-h-[80px]"
                    />
                  </div>

                  <div className="flex justify-end gap-3">
                    <AnimatedButton
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setShowAddForm(false);
                        setEditingMember(null);
                      }}
                    >
                      Cancel
                    </AnimatedButton>
                    <AnimatedButton type="submit" icon={editingMember ? Check : UserPlus}>
                      {editingMember ? 'Save Changes' : 'Add Member'}
                    </AnimatedButton>
                  </div>
                </form>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Members List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AnimatePresence mode="popLayout">
            {filteredMembers.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="col-span-full text-center py-16"
              >
                <Users className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Members Found</h3>
                <p className="text-gray-400 mb-6">
                  {searchQuery ? 'Try a different search term' : 'Add your first contact'}
                </p>
                <AnimatedButton
                  icon={UserPlus}
                  onClick={() => setShowAddForm(true)}
                >
                  Add Member
                </AnimatedButton>
              </motion.div>
            ) : (
              filteredMembers.map((member, index) => (
                <motion.div
                  key={member.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: index * 0.03 }}
                  layout
                >
                  <GlassCard className="p-5 h-full">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500/30 to-indigo-500/30 border border-violet-500/30 flex items-center justify-center shrink-0">
                          <span className="text-lg font-semibold text-violet-300">
                            {member.name?.charAt(0).toUpperCase() || '?'}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-white font-semibold truncate">{member.name}</h3>
                          {member.role && (
                            <p className="text-sm text-gray-400 truncate">{member.role}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <motion.button
                          onClick={() => handleEdit(member)}
                          className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <Edit2 className="w-4 h-4" />
                        </motion.button>
                        <motion.button
                          onClick={() => setDeleteConfirm(member)}
                          className="p-2 rounded-lg hover:bg-red-500/10 text-gray-400 hover:text-red-400 transition-colors"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </motion.button>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-gray-400">
                        <Phone className="w-4 h-4 text-violet-400" />
                        <span>{member.phone}</span>
                      </div>
                      {member.email && (
                        <div className="flex items-center gap-2 text-gray-400">
                          <Mail className="w-4 h-4 text-violet-400" />
                          <span className="truncate">{member.email}</span>
                        </div>
                      )}
                      {member.company && (
                        <div className="flex items-center gap-2 text-gray-400">
                          <Building className="w-4 h-4 text-violet-400" />
                          <span>{member.company}</span>
                        </div>
                      )}
                      {member.meetings_count > 0 && (
                        <div className="flex items-center gap-2 text-gray-400">
                          <Calendar className="w-4 h-4 text-violet-400" />
                          <span>{member.meetings_count} meetings</span>
                        </div>
                      )}
                    </div>

                    {member.notes && (
                      <p className="mt-3 pt-3 border-t border-white/10 text-sm text-gray-500 italic line-clamp-2">
                        {member.notes}
                      </p>
                    )}
                  </GlassCard>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent className="bg-gray-900 border-white/10">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Delete Member</AlertDialogTitle>
            <AlertDialogDescription className="text-gray-400">
              Are you sure you want to delete {deleteConfirm?.name}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/5 border-white/10 text-white hover:bg-white/10">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => handleDelete(deleteConfirm)}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}