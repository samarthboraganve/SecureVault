import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { shareAPI } from '../services/api';
import toast from 'react-hot-toast';
import { Download, Lock, FileWarning, ShieldCheck } from 'lucide-react';
import VaultMark from '../components/VaultMark';

function formatSize(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export default function SharePage() {
  const { token } = useParams();
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    shareAPI.getLinkInfo(token)
      .then((res) => setInfo(res.data.data))
      .catch(() => setError('This link could not be found.'))
      .finally(() => setLoading(false));
  }, [token]);

  const handleDownload = async () => {
    setDownloading(true);
    setError(null);
    try {
      const url = shareAPI.downloadUrl(token, info.passwordProtected ? password : undefined);
      const res = await fetch(url);
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || 'Download failed');
      }
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = info.documentName || 'download';
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success('Download started');
    } catch (err) {
      setError(err.message || 'Incorrect passcode or the link is no longer valid.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink-900 px-4">
      <div className="absolute inset-0 bg-dial-grid [background-size:22px_22px] opacity-40" />

      <div className="relative w-full max-w-md card p-8 text-center">
        <div className="mb-5 flex justify-center"><VaultMark size={44} /></div>

        {loading ? (
          <div className="py-6 text-sm text-mist">Checking link...</div>
        ) : !info?.valid ? (
          <>
            <FileWarning size={32} className="mx-auto mb-3 text-alert" />
            <h1 className="font-display text-lg font-semibold text-white">Link unavailable</h1>
            <p className="mt-1 text-sm text-mist">{info?.reason || 'This link could not be found.'}</p>
          </>
        ) : (
          <>
            <h1 className="font-display text-lg font-semibold text-white">{info.documentName}</h1>
            <p className="mt-1 text-sm text-mist">{formatSize(info.fileSize)} · {info.contentType}</p>

            {info.passwordProtected && (
              <div className="relative mt-5">
                <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-mist" />
                <input
                  type="text"
                  placeholder="Enter passcode"
                  className="input-field pl-8 text-center"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}

            {error && <p className="mt-3 text-xs text-alert">{error}</p>}

            <button
              onClick={handleDownload}
              disabled={downloading || (info.passwordProtected && !password)}
              className="btn-primary mt-5 w-full py-2.5"
            >
              <Download size={15} />
              {downloading ? 'Downloading...' : 'Download file'}
            </button>

            <div className="mt-5 flex items-center justify-center gap-1.5 text-xs text-mist">
              <ShieldCheck size={12} /> Decrypted on demand · never stored in plaintext
            </div>
          </>
        )}
      </div>
    </div>
  );
}
