import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardAPI, documentAPI, shareAPI } from '../services/api';
import { FileText, Link2, CheckCircle, Activity, Clock, ShieldCheck, Folder, Trash2 } from 'lucide-react';

function StatCard({ label, value, icon: Icon }) {
  return (
    <div className="card p-5">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-md bg-brass-400/10 text-brass-300">
        <Icon size={17} />
      </div>
      <div className="text-xs font-medium uppercase tracking-wide text-mist">{label}</div>
      <div className="mt-1 font-display text-2xl font-semibold text-white">{value}</div>
    </div>
  );
}

function formatSize(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatDate(dt) {
  return dt ? new Date(dt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—';
}

function timeLeft(expiry) {
  if (!expiry) return '—';
  const diff = new Date(expiry) - new Date();
  if (diff < 0) return 'Expired';
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (h > 24) return `${Math.floor(h / 24)}d left`;
  return h > 0 ? `${h}h ${m}m left` : `${m}m left`;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentDocs, setRecentDocs] = useState([]);
  const [recentLinks, setRecentLinks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [statsRes, docsRes, linksRes] = await Promise.all([
          dashboardAPI.getStats(),
          documentAPI.getMyDocuments({ size: 4 }),
          shareAPI.getMyLinks(),
        ]);
        setStats(statsRes.data.data);
        setRecentDocs(docsRes.data.data.content);
        setRecentLinks(linksRes.data.data.slice(0, 5));
      } catch {
        // ignore - page still renders with empty state
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return <div className="flex justify-center pt-24"><div className="h-8 w-8 animate-spin rounded-full border-2 border-ink-600 border-t-brass-400" /></div>;
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-display text-2xl font-semibold text-white">Welcome back, {user?.name?.split(' ')[0]}</h1>
        <p className="mt-1 text-sm text-mist">Here's what's in your vault right now.</p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Documents" value={stats?.totalDocuments ?? 0} icon={FileText} />
        <StatCard label="Folders" value={stats?.totalFolders ?? 0} icon={Folder} />
        <StatCard label="Share links" value={stats?.totalShareLinks ?? 0} icon={Link2} />
        <StatCard label="Active links" value={stats?.activeShareLinks ?? 0} icon={CheckCircle} />
        <StatCard label="Downloads" value={stats?.totalSuccessfulAccesses ?? 0} icon={Activity} />
        <StatCard label="In trash" value={stats?.trashedDocuments ?? 0} icon={Trash2} />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-white">Recent documents</h2>
            <Link to="/documents" className="text-xs font-medium text-brass-400 hover:text-brass-300">View all →</Link>
          </div>
          {recentDocs.length === 0 ? (
            <p className="py-8 text-center text-sm text-mist">No documents yet — upload your first file to get started.</p>
          ) : (
            <div className="space-y-2">
              {recentDocs.map((doc) => (
                <div key={doc.id} className="flex items-center gap-3 rounded-md bg-ink-800 p-2.5">
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md bg-brass-400/10 text-brass-300">
                    <FileText size={14} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-white">{doc.originalFileName}</div>
                    <div className="text-xs text-mist">{formatSize(doc.fileSize)} · {formatDate(doc.uploadTime)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-white">Recent share links</h2>
            <Link to="/share-links" className="text-xs font-medium text-brass-400 hover:text-brass-300">View all →</Link>
          </div>
          {recentLinks.length === 0 ? (
            <p className="py-8 text-center text-sm text-mist">No share links yet.</p>
          ) : (
            <div className="space-y-2">
              {recentLinks.map((link) => (
                <div key={link.id} className="flex items-center gap-3 rounded-md bg-ink-800 p-2.5">
                  <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md ${link.valid ? 'bg-signal/10 text-signal' : 'bg-alert/10 text-alert'}`}>
                    <Clock size={14} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-white">{link.documentName}</div>
                    <div className={`text-xs ${link.valid ? 'text-signal' : 'text-alert'}`}>
                      {timeLeft(link.expiryTime)} · {link.accessCount} access{link.accessCount !== 1 ? 'es' : ''}
                    </div>
                  </div>
                  <span className={`badge ${link.valid ? 'bg-signal/10 text-signal' : 'bg-alert/10 text-alert'}`}>
                    {link.valid ? 'Active' : 'Expired'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center gap-3 rounded-lg border border-brass-400/20 bg-brass-400/5 px-5 py-4">
        <ShieldCheck size={18} className="flex-shrink-0 text-brass-300" />
        <div>
          <div className="text-sm font-semibold text-white">AES-256 encrypted at rest</div>
          <div className="mt-0.5 text-xs text-mist">
            Every file is encrypted before it touches the disk. Share links use single-use-checked, expiring tokens with optional passcodes.
          </div>
        </div>
      </div>
    </div>
  );
}
