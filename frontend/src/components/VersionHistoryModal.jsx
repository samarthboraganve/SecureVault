import { useState, useEffect, useRef } from 'react';
import { documentAPI, tokenStore } from '../services/api';
import toast from 'react-hot-toast';
import { X, History, Upload, Download } from 'lucide-react';

function formatSize(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function VersionHistoryModal({ doc, onClose, onVersionAdded }) {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef();

  const load = async () => {
    try {
      const res = await documentAPI.getVersionHistory(doc.id);
      setVersions(res.data.data);
    } catch {
      toast.error('Failed to load version history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [doc.id]);

  const handleNewVersion = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      await documentAPI.uploadNewVersion(doc.id, file);
      toast.success('New version uploaded');
      await load();
      onVersionAdded?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload new version');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const downloadVersion = async (versionNumber) => {
    const url = documentAPI.downloadVersionUrl(doc.id, versionNumber);
    const res = await fetch(url, { headers: { Authorization: `Bearer ${tokenStore.getAccessToken()}` } });
    if (!res.ok) { toast.error('Download failed'); return; }
    const blob = await res.blob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `v${versionNumber}_${doc.originalFileName}`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg card p-6">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
              <History size={16} className="text-brass-300" /> Version history
            </h3>
            <p className="mt-0.5 text-xs text-mist">{doc.originalFileName}</p>
          </div>
          <button onClick={onClose} className="text-mist hover:text-white"><X size={18} /></button>
        </div>

        <input ref={fileInputRef} type="file" hidden onChange={(e) => handleNewVersion(e.target.files[0])} />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="btn-secondary mb-4 w-full py-2.5"
        >
          <Upload size={14} />
          {uploading ? 'Uploading...' : 'Upload new version'}
        </button>

        {loading ? (
          <div className="py-6 text-center text-sm text-mist">Loading...</div>
        ) : (
          <div className="max-h-72 space-y-2 overflow-y-auto">
            {versions.map((v) => (
              <div key={v.versionNumber} className="flex items-center justify-between rounded-md bg-ink-800 px-3 py-2.5">
                <div>
                  <div className="flex items-center gap-2 text-sm font-medium text-white">
                    v{v.versionNumber}
                    {v.current && <span className="badge bg-signal/10 text-signal">Current</span>}
                  </div>
                  <div className="text-xs text-mist">
                    {formatSize(v.fileSize)} · {new Date(v.timestamp).toLocaleString()}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[10px] text-ink-400" title={v.checksum}>
                    SHA-256 {v.checksum?.slice(0, 16)}…
                  </div>
                </div>
                <button
                  onClick={() => downloadVersion(v.versionNumber)}
                  className="flex-shrink-0 rounded-md border border-ink-600 p-2 text-ink-200 hover:border-brass-400/40 hover:text-brass-300"
                  title="Download this version"
                >
                  <Download size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
