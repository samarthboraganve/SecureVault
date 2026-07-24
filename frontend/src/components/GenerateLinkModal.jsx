import { useState } from 'react';
import { shareAPI } from '../services/api';
import toast from 'react-hot-toast';
import { X, Link2, Copy, Check, Lock } from 'lucide-react';

export default function GenerateLinkModal({ doc, onClose, onGenerated }) {
  const [opts, setOpts] = useState({ expiryHours: 24, maxAccessCount: '', password: '' });
  const [usePassword, setUsePassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const payload = {
        expiryHours: parseInt(opts.expiryHours) || 24,
        maxAccessCount: opts.maxAccessCount ? parseInt(opts.maxAccessCount) : null,
        password: usePassword ? opts.password : null,
      };
      const res = await shareAPI.generateLink(doc.id, payload);
      setGenerated(res.data.data);
      onGenerated();
      toast.success('Share link created');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create link');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generated.shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Link copied');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md card p-6">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-white">Create share link</h3>
            <p className="mt-0.5 text-xs text-mist">{doc.originalFileName}</p>
          </div>
          <button onClick={onClose} className="text-mist hover:text-white"><X size={18} /></button>
        </div>

        {!generated ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-ink-300">Expiry (hours)</label>
                <input
                  type="number" min="1" max="8760" className="input-field"
                  value={opts.expiryHours}
                  onChange={(e) => setOpts({ ...opts, expiryHours: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-ink-300">Max accesses</label>
                <input
                  type="number" min="1" placeholder="Unlimited" className="input-field"
                  value={opts.maxAccessCount}
                  onChange={(e) => setOpts({ ...opts, maxAccessCount: e.target.value })}
                />
              </div>
            </div>

            <label className="mt-4 flex items-center gap-2 text-sm text-ink-100">
              <input
                type="checkbox" checked={usePassword}
                onChange={(e) => setUsePassword(e.target.checked)}
                className="h-4 w-4 rounded border-ink-600 bg-ink-800 accent-brass-400"
              />
              Require a passcode to download
            </label>
            {usePassword && (
              <div className="mt-2 relative">
                <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-mist" />
                <input
                  type="text" placeholder="Choose a passcode" className="input-field pl-8"
                  value={opts.password}
                  onChange={(e) => setOpts({ ...opts, password: e.target.value })}
                />
              </div>
            )}

            <div className="mt-4 rounded-md bg-ink-800 px-3 py-2.5 text-xs text-mist">
              Valid for <span className="font-medium text-brass-300">{opts.expiryHours || 24} hours</span>
              {opts.maxAccessCount && <> · max <span className="font-medium text-brass-300">{opts.maxAccessCount}</span> accesses</>}
              {usePassword && <> · passcode required</>}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button onClick={onClose} className="btn-secondary">Cancel</button>
              <button onClick={handleGenerate} disabled={loading || (usePassword && !opts.password)} className="btn-primary">
                <Link2 size={14} />
                {loading ? 'Creating...' : 'Create link'}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-md bg-ink-800 p-3.5">
              <div className="mb-1.5 text-xs text-mist">Share URL</div>
              <div className="flex items-center gap-2">
                <input readOnly value={generated.shareUrl} className="input-field flex-1 font-mono text-xs" />
                <button onClick={handleCopy} className="btn-secondary flex-shrink-0 px-3 py-2.5">
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mist">
                <span>Expires <span className="text-brass-300">{new Date(generated.expiryTime).toLocaleString()}</span></span>
                {generated.passwordProtected && <span className="text-brass-300">Passcode protected</span>}
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button onClick={onClose} className="btn-primary">Done</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
