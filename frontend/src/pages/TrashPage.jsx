import { useState, useEffect, useCallback } from 'react';
import { documentAPI } from '../services/api';
import toast from 'react-hot-toast';
import { Trash2, RotateCcw, AlertTriangle } from 'lucide-react';

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export default function TrashPage() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [pageInfo, setPageInfo] = useState({ totalPages: 1 });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await documentAPI.getTrash({ page, size: 12 });
      setDocs(res.data.data.content);
      setPageInfo({ totalPages: res.data.data.totalPages });
    } catch {
      toast.error('Failed to load trash');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const handleRestore = async (doc) => {
    try {
      await documentAPI.restore(doc.id);
      toast.success('Document restored');
      setDocs((d) => d.filter((x) => x.id !== doc.id));
    } catch {
      toast.error('Failed to restore');
    }
  };

  const handlePermanentDelete = async (doc) => {
    if (!confirm(`Permanently delete "${doc.originalFileName}"? This cannot be undone.`)) return;
    try {
      await documentAPI.permanentDelete(doc.id);
      toast.success('Permanently deleted');
      setDocs((d) => d.filter((x) => x.id !== doc.id));
    } catch {
      toast.error('Failed to delete');
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-white">Trash</h1>
        <p className="mt-1 text-sm text-mist">Items here are purged automatically after 30 days.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-2 border-ink-600 border-t-brass-400" /></div>
      ) : docs.length === 0 ? (
        <div className="card flex flex-col items-center py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-ink-800 text-mist"><Trash2 size={22} /></div>
          <div className="text-sm font-medium text-white">Trash is empty</div>
          <div className="mt-1 text-xs text-mist">Documents you delete will show up here first.</div>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            {docs.map((doc) => (
              <div key={doc.id} className="card flex items-center justify-between px-4 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-white">{doc.originalFileName}</div>
                  <div className="text-xs text-mist">{formatSize(doc.fileSize)} · deleted {new Date(doc.updatedAt || doc.uploadTime).toLocaleDateString()}</div>
                </div>
                <div className="flex flex-shrink-0 gap-2">
                  <button onClick={() => handleRestore(doc)} className="btn-secondary px-3 py-1.5 text-xs">
                    <RotateCcw size={12} /> Restore
                  </button>
                  <button onClick={() => handlePermanentDelete(doc)} className="btn-danger px-3 py-1.5 text-xs">
                    <AlertTriangle size={12} /> Delete forever
                  </button>
                </div>
              </div>
            ))}
          </div>

          {pageInfo.totalPages > 1 && (
            <div className="mt-5 flex items-center justify-center gap-3 text-sm">
              <button disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="btn-secondary px-3 py-1.5 disabled:opacity-30">Prev</button>
              <span className="text-mist">Page {page + 1} of {pageInfo.totalPages}</span>
              <button disabled={page >= pageInfo.totalPages - 1} onClick={() => setPage((p) => p + 1)} className="btn-secondary px-3 py-1.5 disabled:opacity-30">Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
