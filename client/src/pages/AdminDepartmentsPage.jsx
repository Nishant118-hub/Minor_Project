import { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { getDepartments } from '../services/dashboardService';

const initialForm = { name: '', description: '', manager: '', managerEmail: '' };

export default function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const activeManagerOptions = useMemo(
    () => users.filter((user) => user.role === 'MANAGER' && user.isActive),
    [users]
  );

  // Live verification status against active users
  const managerCheck = useMemo(() => {
    const emailInput = form.managerEmail.trim().toLowerCase();
    if (emailInput) {
      const matched = users.find((u) => u.email.toLowerCase() === emailInput);
      if (!matched) return { valid: false, status: 'error', text: 'No user found with this email in the system.' };
      if (!matched.isActive) return { valid: false, status: 'error', text: `User "${matched.name}" exists, but is INACTIVE.` };
      if (matched.role !== 'MANAGER') return { valid: false, status: 'error', text: `User "${matched.name}" is active, but has role ${matched.role} (requires MANAGER).` };
      return { valid: true, status: 'ok', text: `Verified active manager: ${matched.name} (${matched.email})`, user: matched };
    }
    if (form.manager) {
      const matched = users.find((u) => u._id === form.manager);
      if (!matched) return { valid: false, status: 'error', text: 'Selected manager not found.' };
      if (!matched.isActive) return { valid: false, status: 'error', text: `User "${matched.name}" is INACTIVE.` };
      if (matched.role !== 'MANAGER') return { valid: false, status: 'error', text: `User "${matched.name}" does not have MANAGER role.` };
      return { valid: true, status: 'ok', text: `Verified active manager: ${matched.name} (${matched.email})`, user: matched };
    }
    return null;
  }, [form.manager, form.managerEmail, users]);

  async function loadData() {
    try {
      const [departmentList, userList] = await Promise.all([
        getDepartments(),
        api.get('/users')
      ]);
      setDepartments(departmentList);
      setUsers(userList.data.users || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load department data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function resetForm() {
    setEditingId('');
    setForm(initialForm);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => {
      const next = { ...current, [name]: value };
      if (name === 'manager' && value) next.managerEmail = '';
      if (name === 'managerEmail' && value) next.manager = '';
      return next;
    });
  }

  function startEdit(department) {
    setEditingId(department._id);
    setError('');
    setNotice('');
    setForm({
      name: department.name,
      description: department.description || '',
      manager: department.manager?._id || department.manager || '',
      managerEmail: ''
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    const assignedManagerValue = form.managerEmail.trim() || form.manager;
    if (!editingId && !assignedManagerValue) {
      setError('You must assign an active manager when creating a department.');
      setSaving(false);
      return;
    }

    if (managerCheck && !managerCheck.valid) {
      setError(managerCheck.text);
      setSaving(false);
      return;
    }

    try {
      const payload = {
        name: form.name,
        description: form.description,
        manager: assignedManagerValue || undefined
      };

      if (editingId) {
        await api.put(`/departments/${editingId}`, payload);
        setNotice(`Department "${form.name}" updated.`);
      } else {
        await api.post('/departments', payload);
        setNotice(`Department "${form.name}" created with verified active manager.`);
      }

      resetForm();
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save department.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(department) {
    if (!window.confirm(`Delete ${department.name}?`)) return;

    try {
      await api.delete(`/departments/${department._id}`);
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to delete department.');
    }
  }

  if (loading) return <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-slate-300">Loading departments…</div>;

  return (
    <div className="space-y-6">
      <section>
        <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">Structure</p>
        <h1 className="mt-2 text-3xl font-bold">Department management</h1>
        <p className="mt-1 text-sm text-slate-400">Assign an active manager to each department. The system verifies the manager exists in active users.</p>
      </section>

      {error && <div role="alert" className="rounded-xl border border-rose-800 bg-rose-950/30 p-4 text-rose-200">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-800 bg-emerald-950/30 p-4 text-emerald-200">{notice}</div>}

      <form onSubmit={handleSubmit} className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">{editingId ? 'Update department' : 'Create department'}</h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="rounded-lg border border-slate-700 px-3 py-2 text-sm hover:bg-slate-800">Cancel edit</button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <label className="space-y-2 text-sm">
            <span className="text-slate-300">Department name *</span>
            <input name="name" value={form.name} onChange={handleChange} required className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-cyan-500" />
          </label>
          <label className="space-y-2 text-sm">
            <span className="text-slate-300">Select active manager {!editingId ? '*' : ''}</span>
            <select
              name="manager"
              value={form.manager}
              onChange={handleChange}
              required={!editingId && !form.managerEmail.trim()}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-cyan-500"
            >
              <option value="">Select active manager…</option>
              {activeManagerOptions.map((user) => (
                <option key={user._id} value={user._id}>
                  {user.name} ({user.email})
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2 text-sm">
            <span className="text-slate-300">Or verify manager by email</span>
            <input
              name="managerEmail"
              type="email"
              value={form.managerEmail}
              onChange={handleChange}
              placeholder="manager@cyber.local"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-cyan-500"
            />
          </label>
        </div>

        {managerCheck && (
          <div className={`mt-3 rounded-lg border px-3 py-2 text-xs font-medium ${
            managerCheck.valid
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}>
            {managerCheck.valid ? '✓ ' : '✗ '}
            {managerCheck.text}
          </div>
        )}

        <label className="mt-4 block space-y-2 text-sm">
          <span className="text-slate-300">Description</span>
          <textarea name="description" rows={3} value={form.description} onChange={handleChange} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-cyan-500" />
        </label>

        <div className="mt-5 flex justify-end">
          <button type="submit" disabled={saving} className="rounded-lg bg-cyan-500 px-4 py-2.5 font-semibold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60">
            {saving ? 'Saving…' : editingId ? 'Update department' : 'Create department'}
          </button>
        </div>
      </form>

      <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm text-slate-200">
            <thead className="bg-slate-950/80 text-slate-300">
              <tr>
                <th className="px-4 py-3 font-semibold">Department</th>
                <th className="px-4 py-3 font-semibold">Manager</th>
                <th className="px-4 py-3 font-semibold">Employees</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((department) => (
                <tr key={department._id} className="border-t border-slate-800">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-100">{department.name}</div>
                    <div className="text-xs text-slate-400">{department.description || 'No description provided.'}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-300">
                    {department.manager ? (
                      <span>
                        {department.manager.name}{' '}
                        <span className="text-xs text-slate-400">({department.manager.email})</span>
                      </span>
                    ) : (
                      'Unassigned'
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-300">{department.employeeCount || 0}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => startEdit(department)} className="rounded-lg border border-slate-700 px-2 py-1 text-xs hover:bg-slate-800">Edit</button>
                      <button type="button" onClick={() => handleDelete(department)} className="rounded-lg border border-rose-700/40 px-2 py-1 text-xs text-rose-200 hover:bg-rose-950/40">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
