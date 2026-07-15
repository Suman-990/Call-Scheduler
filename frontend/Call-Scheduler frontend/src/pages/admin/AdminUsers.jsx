import { useEffect, useState } from 'react';
import api from '../../lib/api';
import TopBar from '../../components/TopBar';
import { PAGE, SCROLL, TABLE, TH, TD, TD_MUTED, MONO_LABEL, FIELD_WRAP, FIELD_LABEL, FIELD_INPUT, FIELD_TEXTAREA, BTN_PRIMARY, BTN_OUTLINE, MODAL_BG, MODAL_CARD, MODAL_HEADER, MODAL_TITLE, MODAL_BODY } from '../../lib/styles';

export default function AdminUsers() {
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving,  setSaving]  = useState(false);
  const [msg,     setMsg]     = useState('');

  useEffect(() => {
    api.get('/admin/user-requirements').then(r => setUsers(r.data)).finally(() => setLoading(false));
  }, []);

  const startEdit = (u) => setEditing({
    id: u.id,
    tags: (u.tags ?? []).join(', '),
    description: u.description ?? '',
  });

  const saveEdit = async () => {
    setSaving(true); setMsg('');
    try {
      const tags = editing.tags.split(',').map(t => t.trim()).filter(Boolean);
      await api.put(`/admin/users/${editing.id}/profile`, { tags, description: editing.description });
      setUsers(prev => prev.map(u => u.id === editing.id ? { ...u, tags, description: editing.description } : u));
      setMsg('Saved!');
      setTimeout(() => { setEditing(null); setMsg(''); }, 800);
    } catch (e) {
      setMsg('Error: ' + (e.response?.data?.error ?? 'Failed'));
    } finally { setSaving(false); }
  };

  return (
    <div style={PAGE}>
      <TopBar title="USER REQUIREMENTS" />
      <div style={SCROLL}>
        {loading ? (
          <p style={{ ...MONO_LABEL, animation:'pulse 2s infinite' }}>Loading...</p>
        ) : (
          <div style={{ overflowX:'auto' }}>
            <table style={TABLE}>
              <thead>
                <tr>
                  {['Name','Email','Tags','Description','Actions'].map(h => (
                    <th key={h} style={TH}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td style={{ ...TD, fontWeight:600 }}>{u.name}</td>
                    <td style={TD_MUTED}>{u.email}</td>
                    <td style={{ ...TD, padding:'14px 8px' }}>
                      <div style={{ display:'flex', flexWrap:'wrap', gap:'4px' }}>
                        {(u.tags ?? []).map(t => (
                          <span key={t} style={{ border:'1px solid var(--border)', fontFamily:'var(--font-mono)', fontSize:'9px', padding:'2px 6px', textTransform:'uppercase', color:'var(--text-muted)' }}>{t}</span>
                        ))}
                      </div>
                    </td>
                    <td style={{ ...TD_MUTED, maxWidth:'220px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                      {u.description ? u.description.slice(0,80) + (u.description.length > 80 ? '…' : '') : <span style={{ color:'var(--text-faint)' }}>—</span>}
                    </td>
                    <td style={{ padding:'14px 8px', borderBottom:'1px solid var(--border)' }}>
                      <button onClick={() => startEdit(u)} style={BTN_OUTLINE}>Edit</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <div style={MODAL_BG} onClick={e => e.target === e.currentTarget && setEditing(null)}>
          <div style={MODAL_CARD}>
            <div style={MODAL_HEADER}>
              <h3 style={MODAL_TITLE}>Edit User Profile</h3>
              <button onClick={() => setEditing(null)} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', display:'flex' }}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div style={MODAL_BODY}>
              <div style={{ ...FIELD_WRAP, marginTop:'8px' }}>
                <label style={FIELD_LABEL}>Tags (comma-separated)</label>
                <input value={editing.tags} onChange={e => setEditing(v => ({ ...v, tags: e.target.value }))}
                  style={FIELD_INPUT} placeholder="tech, backend, fresher" />
              </div>
              <div style={FIELD_WRAP}>
                <label style={FIELD_LABEL}>Description</label>
                <textarea rows={3} value={editing.description} onChange={e => setEditing(v => ({ ...v, description: e.target.value }))}
                  style={FIELD_TEXTAREA} placeholder="User background and goals..." />
              </div>
              {msg && <p style={{ fontFamily:'var(--font-mono)', fontSize:'11px', textTransform:'uppercase', color: msg.startsWith('Error') ? '#ef4444' : '#22c55e', marginBottom:'12px' }}>{msg}</p>}
              <div style={{ display:'flex', gap:'12px' }}>
                <button onClick={() => setEditing(null)} style={{ ...BTN_OUTLINE, flex:1, padding:'12px' }}>Cancel</button>
                <button onClick={saveEdit} disabled={saving} style={{ ...BTN_PRIMARY, flex:1, padding:'12px', opacity: saving ? 0.7 : 1 }}>
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
