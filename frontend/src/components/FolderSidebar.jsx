import { useState } from 'react';
import { folderAPI } from '../services/api';
import toast from 'react-hot-toast';
import { Folder, FolderPlus, Pencil, Trash2, Check, X } from 'lucide-react';

export default function FolderSidebar({ folders, activeFolderId, onSelect, onFoldersChanged }) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');

  const handleCreate = async () => {
    if (!newName.trim()) { setCreating(false); return; }
    try {
      await folderAPI.create(newName.trim());
      setNewName('');
      setCreating(false);
      onFoldersChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create folder');
    }
  };

  const handleRename = async (id) => {
    if (!editName.trim()) { setEditingId(null); return; }
    try {
      await folderAPI.rename(id, editName.trim());
      setEditingId(null);
      onFoldersChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to rename folder');
    }
  };

  const handleDelete = async (folder) => {
    if (!confirm(`Delete folder "${folder.name}"? Documents inside will become uncategorized.`)) return;
    try {
      await folderAPI.delete(folder.id);
      if (activeFolderId === folder.id) onSelect(null);
      onFoldersChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete folder');
    }
  };

  return (
    <div className="w-56 flex-shrink-0">
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="text-xs font-semibold uppercase tracking-wide text-mist">Folders</span>
        <button onClick={() => setCreating(true)} className="text-mist hover:text-brass-300" title="New folder">
          <FolderPlus size={15} />
        </button>
      </div>

      <button
        onClick={() => onSelect(null)}
        className={`mb-1 flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-sm transition ${
          activeFolderId === null ? 'bg-brass-400/10 text-brass-300' : 'text-ink-200 hover:bg-ink-800'
        }`}
      >
        <Folder size={14} /> All documents
      </button>

      {folders.map((f) => (
        <div key={f.id} className="group mb-1 flex items-center gap-1">
          {editingId === f.id ? (
            <div className="flex flex-1 items-center gap-1">
              <input
                autoFocus
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleRename(f.id)}
                className="input-field flex-1 py-1 text-xs"
              />
              <button onClick={() => handleRename(f.id)} className="text-signal"><Check size={14} /></button>
              <button onClick={() => setEditingId(null)} className="text-mist"><X size={14} /></button>
            </div>
          ) : (
            <>
              <button
                onClick={() => onSelect(f.id)}
                className={`flex flex-1 items-center gap-2 rounded-md px-2.5 py-2 text-sm transition ${
                  activeFolderId === f.id ? 'bg-brass-400/10 text-brass-300' : 'text-ink-200 hover:bg-ink-800'
                }`}
              >
                <Folder size={14} />
                <span className="truncate">{f.name}</span>
                <span className="ml-auto text-xs text-ink-400">{f.documentCount}</span>
              </button>
              <button
                onClick={() => { setEditingId(f.id); setEditName(f.name); }}
                className="hidden text-mist hover:text-brass-300 group-hover:block"
              >
                <Pencil size={12} />
              </button>
              <button onClick={() => handleDelete(f)} className="hidden text-mist hover:text-alert group-hover:block">
                <Trash2 size={12} />
              </button>
            </>
          )}
        </div>
      ))}

      {creating && (
        <div className="mt-1 flex items-center gap-1">
          <input
            autoFocus
            placeholder="Folder name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            className="input-field flex-1 py-1 text-xs"
          />
          <button onClick={handleCreate} className="text-signal"><Check size={14} /></button>
          <button onClick={() => setCreating(false)} className="text-mist"><X size={14} /></button>
        </div>
      )}
    </div>
  );
}
