import { useState, useEffect, useRef, useCallback } from 'react';
import { documentAPI, folderAPI } from '../services/api';
import toast from 'react-hot-toast';
import { FileText, Upload, Trash2, Link2, Search, History, FolderInput } from 'lucide-react';
import FolderSidebar from '../components/FolderSidebar';
import GenerateLinkModal from '../components/GenerateLinkModal';
import VersionHistoryModal from '../components/VersionHistoryModal';

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function formatDate(dt) {
  return new Date(dt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getFileEmoji(ct) {
  if (!ct) return '📄';
  if (ct.includes('pdf')) return '📕';
  if (ct.includes('image')) return '🖼️';
  if (ct.includes('word') || ct.includes('document')) return '📝';
  if (ct.includes('sheet') || ct.includes('excel')) return '📊';
  if (ct.includes('zip') || ct.includes('tar')) return '📦';
  if (ct.includes('text')) return '📃';
  return '📄';
}

export default function DocumentsPage() {
  const [docs, setDocs] = useState([]);
  const [folders, setFolders] = useState([]);
  const [activeFolderId, setActiveFolderId] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [pageInfo, setPageInfo] = useState({ totalPages: 1, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [shareDoc, setShareDoc] = useState(null);
  const [versionDoc, setVersionDoc] = useState(null);
  const [moveMenuFor, setMoveMenuFor] = useState(null);
  const fileInputRef = useRef();

  const loadFolders = useCallback(async () => {
    try {
      const res = await folderAPI.getMine();
      setFolders(res.data.data);
    } catch { /* non-fatal */ }
  }, []);

  const loadDocs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await documentAPI.getMyDocuments({ folderId: activeFolderId, search, page, size: 12 });
      setDocs(res.data.data.content);
      setPageInfo({ totalPages: res.data.data.totalPages, totalElements: res.data.data.totalElements });
    } catch {
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  }, [activeFolderId, search, page]);

  useEffect(() => { loadFolders(); }, [loadFolders]);
  useEffect(() => { loadDocs(); }, [loadDocs]);
  useEffect(() => { setPage(0); }, [activeFolderId, search]);

  const handleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      await documentAPI.upload(file, activeFolderId);
      toast.success(`"${file.name}" uploaded and encrypted`);
      await Promise.all([loadDocs(), loadFolders()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleTrash = async (doc) => {
    if (!confirm(`Move "${doc.originalFileName}" to trash?`)) return;
    try {
      await documentAPI.moveToTrash(doc.id);
      toast.success('Moved to trash');
      setDocs((d) => d.filter((x) => x.id !== doc.id));
    } catch {
      toast.error('Failed to move to trash');
    }
  };

  const handleMove = async (docId, folderId) => {
    try {
      await documentAPI.moveToFolder(docId, folderId);
      setMoveMenuFor(null);
      toast.success('Document moved');
      await Promise.all([loadDocs(), loadFolders()]);
    } catch {
      toast.error('Failed to move document');
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-white">Documents</h1>
        <p className="mt-1 text-sm text-mist">Upload, organize, and share your encrypted files.</p>
      </div>

      <div className="flex gap-6">
        <FolderSidebar
          folders={folders}
          activeFolderId={activeFolderId}
          onSelect={setActiveFolderId}
          onFoldersChanged={loadFolders}
        />

        <div className="min-w-0 flex-1">
          <div
            className={`mb-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-8 text-center transition ${
              dragOver ? 'border-brass-400 bg-brass-400/5' : 'border-ink-600 hover:border-ink-500'
            }`}
            onClick={() => !uploading && fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
          >
            <input ref={fileInputRef} type="file" hidden onChange={(e) => handleFile(e.target.files[0])} />
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-brass-400/10 text-brass-300">
              <Upload size={18} />
            </div>
            <div className="text-sm font-medium text-white">
              {uploading ? 'Encrypting and uploading...' : 'Drop a file here, or click to browse'}
            </div>
            <div className="mt-0.5 text-xs text-mist">
              {activeFolderId ? `Uploads to "${folders.find((f) => f.id === activeFolderId)?.name}"` : 'Max 50MB · AES-256 encrypted at rest'}
            </div>
          </div>

          <div className="relative mb-4">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-mist" />
            <input
              placeholder="Search documents..."
              className="input-field pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-2 border-ink-600 border-t-brass-400" /></div>
          ) : docs.length === 0 ? (
            <div className="card flex flex-col items-center py-16 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-ink-800 text-mist">
                <FileText size={22} />
              </div>
              <div className="text-sm font-medium text-white">No documents yet</div>
              <div className="mt-1 text-xs text-mist">Upload your first file using the area above.</div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                {docs.map((doc) => (
                  <div key={doc.id} className="card relative p-4">
                    <div className="mb-2 text-xl">{getFileEmoji(doc.contentType)}</div>
                    <div className="truncate text-sm font-medium text-white" title={doc.originalFileName}>
                      {doc.originalFileName}
                    </div>
                    <div className="mt-0.5 text-xs text-mist">{formatSize(doc.fileSize)} · {formatDate(doc.uploadTime)}</div>
                    <div className="mt-0.5 text-xs text-mist">
                      v{doc.currentVersion} · {doc.shareLinksCount} link{doc.shareLinksCount !== 1 ? 's' : ''}
                    </div>

                    <div className="mt-3 flex items-center gap-1.5">
                      <button onClick={() => setShareDoc(doc)} className="btn-primary flex-1 px-2 py-1.5 text-xs">
                        <Link2 size={12} /> Share
                      </button>
                      <button onClick={() => setVersionDoc(doc)} title="Version history" className="btn-secondary px-2 py-1.5">
                        <History size={12} />
                      </button>
                      <div className="relative">
                        <button onClick={() => setMoveMenuFor(moveMenuFor === doc.id ? null : doc.id)} title="Move to folder" className="btn-secondary px-2 py-1.5">
                          <FolderInput size={12} />
                        </button>
                        {moveMenuFor === doc.id && (
                          <div className="absolute right-0 top-full z-10 mt-1 w-40 rounded-md border border-ink-600 bg-ink-800 py-1 shadow-vault">
                            <button onClick={() => handleMove(doc.id, null)} className="block w-full px-3 py-1.5 text-left text-xs text-ink-200 hover:bg-ink-700">
                              Uncategorized
                            </button>
                            {folders.map((f) => (
                              <button key={f.id} onClick={() => handleMove(doc.id, f.id)} className="block w-full px-3 py-1.5 text-left text-xs text-ink-200 hover:bg-ink-700">
                                {f.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <button onClick={() => handleTrash(doc)} title="Move to trash" className="btn-danger px-2 py-1.5">
                        <Trash2 size={12} />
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
      </div>

      {shareDoc && (
        <GenerateLinkModal doc={shareDoc} onClose={() => setShareDoc(null)} onGenerated={loadDocs} />
      )}
      {versionDoc && (
        <VersionHistoryModal doc={versionDoc} onClose={() => setVersionDoc(null)} onVersionAdded={loadDocs} />
      )}
    </div>
  );
}
