import { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { ShieldCheck, Users, FileText, Ban, CheckCircle2 } from 'lucide-react';

function formatSize(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export default function AdminPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadUsers = async () => {
    const res = await adminAPI.getUsers();
    setUsers(res.data.data);
  };
  const loadDocs = async () => {
    const res = await adminAPI.getDocuments({ page: 0, size: 50 });
    setDocs(res.data.data.content);
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([loadUsers(), loadDocs()])
      .catch(() => toast.error('Failed to load admin data'))
      .finally(() => setLoading(false));
  }, []);

  const toggleUser = async (u) => {
    if (u.email === user?.email) {
      toast.error("You can't disable your own account");
      return;
    }
    try {
      await adminAPI.setUserEnabled(u.id, !u.enabled);
      toast.success(u.enabled ? 'User disabled' : 'User enabled');
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user');
    }
  };

  if (loading) {
    return <div className="flex justify-center pt-24"><div className="h-8 w-8 animate-spin rounded-full border-2 border-ink-600 border-t-brass-400" /></div>;
  }

  return (
    <div>
      <div className="mb-6 flex items-center gap-2.5">
        <ShieldCheck size={22} className="text-brass-300" />
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">Admin</h1>
          <p className="mt-0.5 text-sm text-mist">Manage users and view all documents across the vault.</p>
        </div>
      </div>

      <div className="mb-4 flex gap-2">
        <button onClick={() => setTab('users')} className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${tab === 'users' ? 'bg-brass-400 text-ink-950' : 'border border-ink-600 text-ink-200 hover:bg-ink-800'}`}>
          <Users size={12} className="mr-1 inline" /> Users ({users.length})
        </button>
        <button onClick={() => setTab('docs')} className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${tab === 'docs' ? 'bg-brass-400 text-ink-950' : 'border border-ink-600 text-ink-200 hover:bg-ink-800'}`}>
          <FileText size={12} className="mr-1 inline" /> All documents ({docs.length})
        </button>
      </div>

      {tab === 'users' ? (
        <div className="card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-ink-800 text-xs text-mist">
              <tr>
                <th className="px-4 py-2.5 font-medium">Name</th>
                <th className="px-4 py-2.5 font-medium">Email</th>
                <th className="px-4 py-2.5 font-medium">Role</th>
                <th className="px-4 py-2.5 font-medium">Documents</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-ink-700">
                  <td className="px-4 py-3 font-medium text-white">{u.name}</td>
                  <td className="px-4 py-3 text-ink-300">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${u.role === 'ADMIN' ? 'bg-brass-400/10 text-brass-300' : 'bg-mist/10 text-mist'}`}>{u.role}</span>
                  </td>
                  <td className="px-4 py-3 text-ink-300">{u.documentCount}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${u.enabled ? 'bg-signal/10 text-signal' : 'bg-alert/10 text-alert'}`}>
                      {u.enabled ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggleUser(u)} className={u.enabled ? 'btn-danger px-2.5 py-1.5 text-xs' : 'btn-secondary px-2.5 py-1.5 text-xs'}>
                      {u.enabled ? <><Ban size={12} /> Disable</> : <><CheckCircle2 size={12} /> Enable</>}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-ink-800 text-xs text-mist">
              <tr>
                <th className="px-4 py-2.5 font-medium">File</th>
                <th className="px-4 py-2.5 font-medium">Owner</th>
                <th className="px-4 py-2.5 font-medium">Size</th>
                <th className="px-4 py-2.5 font-medium">Version</th>
                <th className="px-4 py-2.5 font-medium">Uploaded</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id} className="border-t border-ink-700">
                  <td className="max-w-[220px] truncate px-4 py-3 font-medium text-white">{d.originalFileName}</td>
                  <td className="px-4 py-3 text-ink-300">{d.userName}</td>
                  <td className="px-4 py-3 text-ink-300">{formatSize(d.fileSize)}</td>
                  <td className="px-4 py-3 text-ink-300">v{d.currentVersion}</td>
                  <td className="px-4 py-3 text-ink-300">{new Date(d.uploadTime).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
