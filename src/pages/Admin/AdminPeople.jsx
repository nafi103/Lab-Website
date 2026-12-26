import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Loader2,
  Mail,
  Award,
  Users,
} from 'lucide-react';
import { peopleApi } from '../../services/api';
import { useToast } from '../../components/Admin/ui/ToastProvider';
import ConfirmModal from '../../components/Admin/ui/ConfirmModal';
import MediaUploadField from '../../components/Admin/ui/MediaUploadField';
import TagInput from '../../components/Admin/ui/TagInput';

const EMPTY_PERSON = {
  name: '',
  position: '',
  department: '',
  email: '',
  phone: '',
  office: '',
  bio: '',
  image: '',
  expertise: [],
  education: '',
  joinDate: new Date().toISOString().slice(0, 10),
  status: 'active',
  displayOrder: 0,
  socialLinks: {
    googleScholar: '',
    github: '',
    linkedin: '',
    orcid: '',
    website: '',
  },
  awards: [],
  publications: [],
};

const AdminPeople = () => {
  const toast = useToast();
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PERSON);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadPeople = useCallback(async () => {
    try {
      setLoading(true);
      const data = await peopleApi.list({ status: statusFilter, search });
      setPeople(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load team members');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, toast]);

  useEffect(() => {
    const timer = setTimeout(loadPeople, 200);
    return () => clearTimeout(timer);
  }, [loadPeople]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_PERSON, joinDate: new Date().toISOString().slice(0, 10) });
    setModalOpen(true);
  };

  const openEdit = (person) => {
    setEditingId(person._id);
    setForm({
      ...EMPTY_PERSON,
      ...person,
      joinDate: person.joinDate ? new Date(person.joinDate).toISOString().slice(0, 10) : '',
      status: person.status || 'active',
      displayOrder: person.displayOrder ?? 0,
      expertise: person.expertise || [],
      awards: person.awards || [],
      publications: person.publications || [],
      socialLinks: {
        ...EMPTY_PERSON.socialLinks,
        ...(person.socialLinks || {}),
      },
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        displayOrder: Number(form.displayOrder) || 0,
        awards: (form.awards || []).filter((a) => a.title?.trim()),
        publications: (form.publications || []).filter((p) => p.title?.trim()),
      };
      if (editingId) {
        await peopleApi.update(editingId, payload);
        toast.success('Team member updated');
      } else {
        await peopleApi.create(payload);
        toast.success('Team member added');
      }
      setModalOpen(false);
      loadPeople();
    } catch (err) {
      toast.error(err.message || 'Failed to save team member');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await peopleApi.remove(deleteTarget._id);
      toast.success(`Removed ${deleteTarget.name}`);
      setDeleteTarget(null);
      loadPeople();
    } catch (err) {
      toast.error(err.message || 'Failed to delete team member');
    } finally {
      setDeleting(false);
    }
  };

  const updateAward = (idx, field, val) => {
    setForm((prev) => ({
      ...prev,
      awards: prev.awards.map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">People Management</h1>
          <p className="text-sm text-slate-400 mt-1">
            Add, edit, reorder, or archive lab researchers and alumni.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-sm font-semibold transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Team Member
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, role, department, or skill..."
            className="w-full rounded-xl bg-slate-900 border border-slate-800 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
        </div>

        <div className="inline-flex rounded-xl bg-slate-900 border border-slate-800 p-1">
          {['all', 'active', 'alumni'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize transition cursor-pointer ${
                statusFilter === status
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-sky-400" />
          </div>
        ) : people.length === 0 ? (
          <div className="py-16 text-center px-4">
            <Users className="w-10 h-10 text-slate-700 mx-auto mb-3" />
            <p className="text-sm text-slate-300 font-medium">No team members found</p>
            <p className="text-xs text-slate-500 mt-1">
              Add your first lab member using the button above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-5">Member</th>
                  <th className="py-3.5 px-4">Role / Dept</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Order</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {people.map((person) => (
                  <tr key={person._id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <img
                          src={person.image || '/default-avatar.svg'}
                          alt={person.name}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/default-avatar.svg';
                          }}
                          className="w-10 h-10 rounded-full object-cover border border-slate-700 bg-slate-800 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-medium text-white truncate">{person.name}</div>
                          <div className="text-xs text-slate-400 flex items-center gap-1 truncate">
                            <Mail className="w-3 h-3 shrink-0" />
                            {person.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-200">{person.position}</div>
                      {person.department && (
                        <div className="text-xs text-slate-500">{person.department}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                          person.status === 'alumni'
                            ? 'bg-slate-700/60 text-slate-300 border border-slate-600'
                            : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        {person.status || 'active'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 text-xs">
                      {person.displayOrder ?? 0}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(person)}
                          className="p-2 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-sky-500/10 transition cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(person)}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                {editingId ? 'Edit Team Member' : 'Add Team Member'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Full Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Position / Role *</label>
                  <input
                    required
                    placeholder="e.g. Principal Investigator, PhD Student"
                    value={form.position}
                    onChange={(e) => setForm({ ...form, position: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Department</label>
                  <input
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder="e.g. Computer Science"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Phone</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Office Location</label>
                  <input
                    value={form.office}
                    onChange={(e) => setForm({ ...form, office: e.target.value })}
                    placeholder="e.g. Research Building, Room 304"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="active">Active Member</option>
                    <option value="alumni">Alumni</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Join Date</label>
                    <input
                      type="date"
                      value={form.joinDate}
                      onChange={(e) => setForm({ ...form, joinDate: e.target.value })}
                      className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Sort Order</label>
                    <input
                      type="number"
                      min="0"
                      value={form.displayOrder}
                      onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
                      title="Lower numbers appear first (e.g. 0 for PI)"
                      className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              </div>

              <MediaUploadField
                label="Profile Photo"
                value={form.image}
                onChange={(url) => setForm({ ...form, image: url })}
                folder="people"
                helperText="Paste an image URL or upload directly (requires Cloudinary env vars)."
              />

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Education</label>
                <textarea
                  rows={2}
                  value={form.education}
                  onChange={(e) => setForm({ ...form, education: e.target.value })}
                  placeholder="Ph.D. in Computational Biology, MIT (2022)"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Biography</label>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <TagInput
                label="Areas of Expertise"
                values={form.expertise}
                onChange={(expertise) => setForm({ ...form, expertise })}
                placeholder="e.g. Machine Learning, Genomics..."
              />

              {/* Social Links */}
              <div className="pt-2 border-t border-slate-800 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Academic & Social Profiles
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    ['googleScholar', 'Google Scholar URL'],
                    ['orcid', 'ORCID URL'],
                    ['github', 'GitHub URL'],
                    ['linkedin', 'LinkedIn URL'],
                    ['website', 'Personal Website'],
                  ].map(([key, label]) => (
                    <input
                      key={key}
                      type="text"
                      value={form.socialLinks?.[key] || ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          socialLinks: { ...form.socialLinks, [key]: e.target.value },
                        })
                      }
                      placeholder={label}
                      className="rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                    />
                  ))}
                </div>
              </div>

              {/* Awards */}
              <div className="pt-2 border-t border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" /> Awards & Recognition
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, awards: [...(form.awards || []), { title: '', year: '' }] })
                    }
                    className="text-xs text-sky-400 hover:underline cursor-pointer"
                  >
                    + Add Award
                  </button>
                </div>
                {(form.awards || []).map((award, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      placeholder="Award title"
                      value={award.title}
                      onChange={(e) => updateAward(idx, 'title', e.target.value)}
                      className="flex-1 rounded-xl bg-slate-950 border border-slate-700/80 px-3 py-1.5 text-xs text-white"
                    />
                    <input
                      placeholder="Year"
                      value={award.year}
                      onChange={(e) => updateAward(idx, 'year', e.target.value)}
                      className="w-24 rounded-xl bg-slate-950 border border-slate-700/80 px-3 py-1.5 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm({ ...form, awards: form.awards.filter((_, i) => i !== idx) })
                      }
                      className="text-slate-500 hover:text-rose-400 px-1 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-700 text-sm text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? 'Save Changes' : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Team Member"
        message={`Are you sure you want to remove "${deleteTarget?.name}"? This cannot be undone.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default AdminPeople;
