import { useEffect, useState } from 'react';
import api from '../../lib/api';
import TopBar from '../../components/TopBar';
import { PAGE, SCROLL, TABLE, TH, TD, TD_MUTED, MONO_LABEL, FIELD_WRAP, FIELD_LABEL, FIELD_INPUT, FIELD_TEXTAREA, BTN_PRIMARY, BTN_OUTLINE, MODAL_BG, MODAL_CARD, MODAL_HEADER, MODAL_TITLE, MODAL_BODY } from '../../lib/styles';

const CALL_TYPES = ['RESUME_REVAMP','JOB_MARKET_GUIDANCE','MOCK_INTERVIEW'];

export default function AdminMentors() {
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving,  setSaving]  = useState(false);
  const [msg,     setMsg]     = useState('');

  useEffect(() => {
    api.get('/admin/mentors').then(r => setMentors(r.data)).finally(() => setLoading(false));
  }, []);

  const startEdit = (m) => setEditing({
    id:           m.id,
    specialties:  (m.mentorProfile?.specialties  ?? []).join(', '),
    bio:          m.mentorProfile?.bio            ?? '',
    callTypes:    m.mentorProfile?.callTypes      ?? [],
    maxHoursWeek: m.mentorProfile?.maxHoursWeek  ?? 20,
    minLeadDays:  m.mentorProfile?.minLeadDays   ?? 1,
    maxSessions:  m.mentorProfile?.maxSessions   ?? 5,
  });

  const saveEdit = async () => {
    setSaving(true); setMsg('');
    try {
      const payload = {
        specialties:  editing.specialties.split(',').map(t => t.trim()).filter(Boolean),
        bio:          editing.bio,
        callTypes:    editing.callTypes,
        maxHoursWeek: Number(editing.maxHoursWeek),
        minLeadDays:  Number(editing.minLeadDays),
        maxSessions:  Number(editing.maxSessions),
      };
      await api.put(`/admin/mentors/${editing.id}/profile`, payload);
      setMentors(prev => prev.map(m => m.id === editing.id
        ? { ...m, mentorProfile: { ...(m.mentorProfile ?? {}), ...payload } }
        : m
      ));
      setMsg('Saved!');
      setTimeout(() => { setEditing(null); setMsg(''); }, 800);
    } catch (e) {
      setMsg('Error: ' + (e.response?.data?.error ?? 'Failed'));
    } finally { setSaving(false); }
  };

  const toggleCallType = (type) => {
    setEditing(prev => ({
      ...prev,
      callTypes: prev.callTypes.includes(type) ? prev.callTypes.filter(t => t !== type) : [...prev.callTypes, type],
    }));
  };

  return (
    <div style={PAGE}>
      <TopBar title="MENTOR DIRECTORY" />
      <div style={SCROLL}>
        {loading ? (
          <p style={{ ...MONO_LABEL, animation:'pulse 2s infinite' }}>Loading mentors...</p>
        ) : (
          <div style={{ overflowX:'auto' }}>
            <table style={TABLE}>
              <thead>
                <tr>{['Name','Email','Specialties','Call Types','Policy','Actions'].map(h => <th key={h} style={TH}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {mentors.map(m => (
                  <tr key={m.id}>
                    <td style={{ ...TD, fontWeight:600 }}>{m.name}</td>
                    <td style={TD_MUTED}>{m.email}</td>
                    <td style={{ ...TD, padding:'14px 8px' }}>
                      <div style={{ display:'flex', flexWrap:'wrap', gap:'4px' }}>
                        {(m.mentorProfile?.specialties ?? []).slice(0,3).map(s => (
                          <span key={s} style={{ border:'1px solid var(--border)', fontFamily:'var(--font-mono)', fontSize:'9px', padding:'2px 6px', textTransform:'uppercase', color:'var(--text-muted)' }}>{s}</span>
                        ))}
                        {!m.mentorProfile?.specialties?.length && <span style={{ color:'var(--text-faint)', fontSize:'12px' }}>—</span>}
                      </div>
                    </td>
                    <td style={{ ...TD, padding:'14px 8px' }}>
                      <div style={{ display:'flex', flexWrap:'wrap', gap:'4px' }}>
                        {(m.mentorProfile?.callTypes ?? []).map(t => (
                          <span key={t} style={{ border:'1px solid var(--primary)', fontFamily:'var(--font-mono)', fontSize:'9px', padding:'2px 6px', textTransform:'uppercase', color:'var(--text)' }}>{t.replace(/_/g,' ')}</span>
                        ))}
                        {!m.mentorProfile?.callTypes?.length && <span style={{ color:'var(--text-faint)', fontSize:'12px' }}>—</span>}
                      </div>
                    </td>
                    <td style={TD_MUTED}>
                      {m.mentorProfile
                        ? `≤${m.mentorProfile.maxHoursWeek}h/wk · ${m.mentorProfile.minLeadDays}d lead`
                        : '—'}
                    </td>
                    <td style={{ padding:'14px 8px', borderBottom:'1px solid var(--border)' }}>
                      <button onClick={() => startEdit(m)} style={BTN_OUTLINE}>Edit Profile</button>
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
          <div style={{ ...MODAL_CARD, maxWidth:'560px', maxHeight:'90vh', overflowY:'auto' }}>
            <div style={MODAL_HEADER}>
              <h3 style={MODAL_TITLE}>Edit Mentor Profile</h3>
              <button onClick={() => setEditing(null)} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', display:'flex' }}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div style={MODAL_BODY}>
              <div style={{ ...FIELD_WRAP, marginTop:'8px' }}>
                <label style={FIELD_LABEL}>Specialties (comma-separated)</label>
                <input value={editing.specialties} onChange={e => setEditing(v => ({ ...v, specialties: e.target.value }))}
                  style={FIELD_INPUT} placeholder="React, Node.js, System Design" />
              </div>
              <div style={FIELD_WRAP}>
                <label style={FIELD_LABEL}>Bio</label>
                <textarea rows={3} value={editing.bio} onChange={e => setEditing(v => ({ ...v, bio: e.target.value }))}
                  style={{ ...FIELD_INPUT, resize:'none' }} />
              </div>

              {/* Call Types */}
              <div style={{ marginBottom:'20px' }}>
                <p style={{ ...MONO_LABEL, marginBottom:'10px' }}>Accepts Call Types</p>
                <div style={{ display:'flex', gap:'8px' }}>
                  {CALL_TYPES.map(t => {
                    const active = editing.callTypes.includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => toggleCallType(t)}
                        style={{
                          fontFamily:'var(--font-mono)', fontSize:'9px', textTransform:'uppercase',
                          letterSpacing:'0.08em', padding:'6px 12px', cursor:'pointer',
                          background: active ? 'var(--primary)' : 'transparent',
                          color: active ? 'var(--on-primary)' : 'var(--text)',
                          border:'1px solid var(--primary)', transition:'background 0.1s',
                        }}
                      >
                        {t.replace(/_/g,' ')}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Policy */}
              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'12px' }}>
                {[['Max Hrs/Week','maxHoursWeek'],['Min Lead Days','minLeadDays'],['Max Sessions/Wk','maxSessions']].map(([label, key]) => (
                  <div key={key} style={FIELD_WRAP}>
                    <label style={FIELD_LABEL}>{label}</label>
                    <input type="number" min={0} value={editing[key]}
                      onChange={e => setEditing(v => ({ ...v, [key]: e.target.value }))}
                      style={FIELD_INPUT} />
                  </div>
                ))}
              </div>

              {msg && <p style={{ fontFamily:'var(--font-mono)', fontSize:'11px', textTransform:'uppercase', color: msg.startsWith('Error') ? '#ef4444' : '#22c55e', marginBottom:'12px' }}>{msg}</p>}
              <div style={{ display:'flex', gap:'12px' }}>
                <button onClick={() => setEditing(null)} style={{ ...BTN_OUTLINE, flex:1, padding:'12px' }}>Cancel</button>
                <button onClick={saveEdit} disabled={saving} style={{ ...BTN_PRIMARY, flex:1, padding:'12px', opacity: saving ? 0.7 : 1 }}>
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
