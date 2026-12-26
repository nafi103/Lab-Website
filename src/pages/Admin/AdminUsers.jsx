import React, { useEffect, useState, useCallback } from 'react';
import { Shield, Plus, Trash2, KeyRound, Loader2, X, UserCheck, UserX } from 'lucide-react';
import { authApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Admin/ui/ToastProvider';
import ConfirmModal from '../../components/Admin/ui/ConfirmModal';

const AdminUsers = () => {
  const { user } = useAuth();
  const toast = useToast();
  const isSuperAdmin = user?.role === 'superadmin';

  // Password change state
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPw, setSavingPw] = useState(false);

  // Admin accounts management (superadmin only)
  const [admins, setAdmins] = useState([]);
  const [loadingAdmins, setLoadingAdmins] = useState(isSuperAdmin);
  const [createOpen, setCreateOpen] = useState(false);
  const [newAdmin, setNewAdmin] = useState({
    name: '',
    email: '',
    password: '',
    role: 'editor',
  });
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAdmins = useCallback(async () => {
    if (!isSuperAdmin) return;
    try {
      setLoadingAdmins(true);
      const list = await authApi.listUsers();
      setAdmins(list);
    } catch (err) {
      toast.error(err.message || 'Failed to load admin users');
    } finally {
      setLoadingAdmins(false);
    }
  }, [isSuperAdmin, toast]);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setSavingPw(true);
    try {
      await authApi.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      toast.success('Password updated successfully');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.message || 'Failed to update password');
    } finally {
      setSavingPw(false);
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await authApi.createUser(newAdmin);
      toast.success(`Created account for ${newAdmin.name}`);
      setCreateOpen(false);
      setNewAdmin({ name: '', email: '', password: '', role: 'editor' });
      loadAdmins();
    } catch (err) {
      toast.error(err.message || 'Failed to create admin user');
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (target) => {
    try {
      await authApi.updateUser(target._id, { isActive: !target.isActive });
      toast.success(target.isActive ? 'Account deactivated' : 'Account reactivated');
      loadAdmins();
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await authApi.deleteUser(deleteTarget._id);
      toast.success(`Deleted ${deleteTarget.email}`);
      setDeleteTarget(null);
      loadAdmins();
    } catch (err) {
      toast.error(err.message || 'Failed to delete admin user');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">
          {isSuperAdmin ? 'Admin Users & Security' : 'Account Security'}
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          {isSuperAdmin
            ? 'Manage editor accounts, roles, and update your password.'
            : 'Update your admin password.'}
        </p>
      </div>

      {/* Superadmin Users List */}
      {isSuperAdmin && (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
          <div className="p-5 border-b border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Shield className="w-5 h-5 text-violet-400" />
              <h2 className="text-base font-semibold text-white">Dashboard Accounts</h2>
            </div>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Admin / Editor
            </button>
          </div>

          {loadingAdmins ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-5">User</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Last Login</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {admins.map((a) => {
                    const isSelf = a._id === user?._id;
                    return (
                      <tr key={a._id} className="hover:bg-slate-800/30">
                        <td className="py-3 px-5">
                          <div className="font-medium text-white">
                            {a.name}{' '}
                            {isSelf && (
                              <span className="text-[10px] ml-1.5 px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400">{a.email}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-xs uppercase px-2 py-0.5 rounded-md bg-violet-500/15 text-violet-300 border border-violet-500/30">
                            {a.role}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full ${
                              a.isActive
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                            }`}
                          >
                            {a.isActive ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-400">
                          {a.lastLoginAt ? new Date(a.lastLoginAt).toLocaleString() : 'Never'}
                        </td>
                        <td className="py-3 px-5 text-right">
                          {!isSelf && (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => toggleActive(a)}
                                className="p-2 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-amber-500/10 cursor-pointer"
                                title={a.isActive ? 'Deactivate' : 'Reactivate'}
                              >
                                {a.isActive ? (
                                  <UserX className="w-4 h-4" />
                                ) : (
                                  <UserCheck className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(a)}
                                className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                                title="Delete account"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Change Password Card */}
      <form
        onSubmit={handlePasswordSubmit}
        className="rounded-2xl bg-slate-900 border border-slate-800 p-6 max-w-xl space-y-4"
      >
        <div className="flex items-center gap-2.5 mb-2">
          <KeyRound className="w-5 h-5 text-sky-400" />
          <h2 className="text-base font-semibold text-white">Change Your Password</h2>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Current Password</label>
          <input
            type="password"
            required
            value={pwForm.currentPassword}
            onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
            className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">
            New Password (min 8 characters)
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={pwForm.newPassword}
            onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
            className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Confirm New Password</label>
          <input
            type="password"
            required
            minLength={8}
            value={pwForm.confirmPassword}
            onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
            className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
          />
        </div>

        <button
          type="submit"
          disabled={savingPw}
          className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
        >
          {savingPw && <Loader2 className="w-4 h-4 animate-spin" />}
          Update Password
        </button>
      </form>

      {/* Create Admin Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Create Admin / Editor</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateAdmin} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Name *</label>
                <input
                  required
                  value={newAdmin.name}
                  onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={newAdmin.email}
                  onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Temporary Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newAdmin.password}
                  onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Role</label>
                <select
                  value={newAdmin.role}
                  onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                >
                  <option value="editor">Editor (Manage People, News, Publications, Settings)</option>
                  <option value="superadmin">Super Admin (Full Access + User Management)</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-700 text-sm text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
                >
                  {creating && <Loader2 className="w-4 h-4 animate-spin" />}
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Admin Account"
        message={`Permanently delete admin account "${deleteTarget?.email}"?`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default AdminUsers;
