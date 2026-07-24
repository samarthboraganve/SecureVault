import { useState, useEffect } from 'react';
import { shareAPI } from '../services/api';
import toast from 'react-hot-toast';
import { Link2, Copy, Check, XCircle, Clock, X, Activity, Lock } from 'lucide-react';

function AccessLogsModal({ link, onClose }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    shareAPI.getAccessLogs(link.id)
      .then((r) => setLogs(r.data.data))
      .catch(() => toast.error('Failed to load logs'))
      .finally(() => setLoading(false));
  }, [link.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-xl card p-6">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-white">Access logs</h3>
            <p className="mt-0.5 font-mono text-xs text-mist">{link.token?.slice(0, 18)}...</p>
          </div>
          <button onClick={onClose} className="text-mist hover:text-white"><X size={18} /></button>
        </div>

        {loading ? (
          <div className="py-8 text-center text-sm text-mist">Loading...</div>
        ) : logs.length === 0 ? (
          <div className="py-8 text-center text-sm text-mist">No access attempts yet</div>
        ) : (
          <div className="max-h-80 overflow-y-auto rounded-md border border-ink-700">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-ink-800 text-mist">
                <tr>
                  <th className="px-3 py-2 font-medium">Time</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">IP</th>
                  <th className="px-3 py-2 font-medium">Reason</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-t border-ink-700">
                    <td className="px-3 py-2 font-mono text-ink-300">{new Date(log.accessedAt).toLocaleString()}</td>
                    <td className="px-3 py-2">
                      <span className={`badge ${log.status === 'SUCCESS' ? 'bg-signal/10 text-signal' : 'bg-alert/10 text-alert'}`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-ink-300">{log.ipAddress || '—'}</td>
                    <td className="px-3 py-2 text-alert">{log.reason || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button onClick={onClose} className="btn-secondary">Close</button>
        </div>
      </div>
    </div>
  );
}

export default function ShareLinksPage() {
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);
  const [viewingLogs, setViewingLogs] = useState(null);
  const [filter, setFilter] = useState('all');

  const loadLinks = async () => {
    try {
      const res = await shareAPI.getMyLinks();
      setLinks(res.data.data);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  useEffect(() => { loadLinks(); }, []);

  const handleCopy = (link) => {
    navigator.clipboard.writeText(link.shareUrl);
    setCopiedId(link.id);
    setTimeout(() => setCopiedId(null), 2000);
    toast.success('Link copied');
  };

  const handleDeactivate = async (link) => {
    if (!confirm('Deactivate this share link?')) return;
    try {
      await shareAPI.deactivateLink(link.id);
      toast.success('Link deactivated');
      loadLinks();
    } catch {
      toast.error('Failed to deactivate');
    }
  };

  const timeLeft = (expiry) => {
    if (!expiry) return '—';
    const diff = new Date(expiry) - new Date();
    if (diff < 0) return 'Expired';
    const h = Math.floor(diff / 3600000);
    if (h > 48) return `${Math.floor(h / 24)}d left`;
    if (h > 0) return `${h}h left`;
    return `${Math.floor((diff % 3600000) / 60000)}m left`;
  };

  const filteredLinks = links.filter((l) => {
    if (filter === 'active') return l.valid;
    if (filter === 'expired') return !l.valid;
    return true;
  });
  const activeCount = links.filter((l) => l.valid).length;

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-white">Share links</h1>
        <p className="mt-1 text-sm text-mist">{links.length} total · {activeCount} active</p>
      </div>

      <div className="mb-4 flex gap-2">
        {['all', 'active', 'expired'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition ${
              filter === f ? 'bg-brass-400 text-ink-950' : 'border border-ink-600 text-ink-200 hover:bg-ink-800'
            }`}
          >
            {f} ({f === 'all' ? links.length : f === 'active' ? activeCount : links.length - activeCount})
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-2 border-ink-600 border-t-brass-400" /></div>
      ) : filteredLinks.length === 0 ? (
        <div className="card flex flex-col items-center py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-ink-800 text-mist"><Link2 size={22} /></div>
          <div className="text-sm font-medium text-white">No share links found</div>
          <div className="mt-1 text-xs text-mist">Generate one from the Documents page.</div>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-ink-800 text-xs text-mist">
              <tr>
                <th className="px-4 py-2.5 font-medium">Document</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Expiry</th>
                <th className="px-4 py-2.5 font-medium">Accesses</th>
                <th className="px-4 py-2.5 font-medium">Token</th>
                <th className="px-4 py-2.5 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLinks.map((link) => (
                <tr key={link.id} className="border-t border-ink-700">
                  <td className="max-w-[180px] truncate px-4 py-3 font-medium text-white">
                    <div className="flex items-center gap-1.5">
                      {link.passwordProtected && <Lock size={11} className="flex-shrink-0 text-brass-300" />}
                      <span className="truncate">{link.documentName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${link.valid ? 'bg-signal/10 text-signal' : link.expired ? 'bg-alert/10 text-alert' : 'bg-mist/10 text-mist'}`}>
                      {link.valid ? 'Active' : link.expired ? 'Expired' : 'Revoked'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className={link.valid ? 'text-brass-300' : 'text-mist'}>
                      <Clock size={11} className="mr-1 inline" />{timeLeft(link.expiryTime)}
                    </div>
                    <div className="mt-0.5 text-ink-400">{new Date(link.expiryTime).toLocaleDateString()}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-white">
                    {link.accessCount}{link.maxAccessCount && <span className="text-mist"> / {link.maxAccessCount}</span>}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-ink-300">{link.token.slice(0, 12)}...</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      {link.valid && (
                        <button onClick={() => handleCopy(link)} title="Copy link" className="btn-secondary px-2 py-1.5">
                          {copiedId === link.id ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      )}
                      <button onClick={() => setViewingLogs(link)} title="View logs" className="btn-secondary px-2 py-1.5">
                        <Activity size={12} />
                      </button>
                      {link.valid && (
                        <button onClick={() => handleDeactivate(link)} title="Deactivate" className="btn-danger px-2 py-1.5">
                          <XCircle size={12} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {viewingLogs && <AccessLogsModal link={viewingLogs} onClose={() => setViewingLogs(null)} />}
    </div>
  );
}
