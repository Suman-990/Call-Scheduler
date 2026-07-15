import { useEffect, useState } from 'react';
import api from '../../lib/api';
import { PAGE, MONO_LABEL } from '../../lib/styles';
import CallTypeBadge from '../../components/CallTypeBadge';
import TZSelector from '../../components/TZSelector';
import { getStoredTZ, formatInTZ, formatTimeInTZ, formatDateInTZ, getTZMeta } from '../../lib/timezone';

export default function SessionsPage({ role = 'USER' }) {
  const [sessions, setSessions] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [tz,       setTz]       = useState(getStoredTZ);

  useEffect(() => {
    api.get('/meetings').then(r => setSessions(r.data)).finally(() => setLoading(false));
  }, []);

  const cancel = async (id) => {
    if (!confirm('Cancel this session?')) return;
    await api.delete(`/meetings/${id}`);
    setSessions(prev => prev.filter(s => s.id !== id));
  };

  return (
    <div style={PAGE}>
      {/* Header */}
      <header style={{
        display:'flex', justifyContent:'space-between', alignItems:'center',
        padding:'0 40px', height:'64px', flexShrink:0,
        background:'var(--bg-surface)', borderBottom:'1px solid var(--border)',
      }}>
        <h2 style={{ fontWeight:900, fontSize:'17px', letterSpacing:'-0.04em', textTransform:'uppercase', color:'var(--text)' }}>
          {role === 'MENTOR' ? 'MY SESSIONS' : 'SCHEDULED SESSIONS'}
        </h2>
        <TZSelector value={tz} onChange={id => setTz(id)} />
      </header>

      <div style={{ flex:1, overflowY:'auto', padding:'40px' }}>
        {loading ? (
          <p style={{ ...MONO_LABEL, animation:'pulse 2s infinite' }}>Loading sessions...</p>
        ) : sessions.length === 0 ? (
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'240px', gap:'16px', color:'var(--text-faint)' }}>
            <span className="material-symbols-outlined" style={{ fontSize:'48px' }}>event_busy</span>
            <p style={MONO_LABEL}>No sessions scheduled yet</p>
          </div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
            {sessions.map(s => {
              const start    = new Date(s.startTime);
              const end      = new Date(s.endTime);
              const duration = Math.round((end - start) / 60000);
              const { ianaName } = getTZMeta(tz);
              const localDate = start.toLocaleDateString('en-GB', { timeZone: ianaName, day: '2-digit', month: 'short' });
              const localDay  = start.toLocaleDateString('en-GB', { timeZone: ianaName, day: 'numeric' });
              const localMonth = start.toLocaleDateString('en-US', { timeZone: ianaName, month: 'short' });
              return (
                <div
                  key={s.id}
                  style={{
                    border:'1px solid var(--border)',
                    padding:'24px',
                    display:'flex',
                    justifyContent:'space-between',
                    alignItems:'flex-start',
                    gap:'16px',
                    background:'var(--bg-container-lowest)',
                    transition:'border-color 0.1s',
                    cursor:'default',
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--primary)'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
                >
                  {/* Date block */}
                  <div style={{ flexShrink:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', width:'60px', height:'60px', border:'1px solid var(--border)' }}>
                    <span style={{ fontFamily:'var(--font-mono)', fontSize:'9px', textTransform:'uppercase', color:'var(--text-faint)' }}>
                      {localMonth}
                    </span>
                    <span style={{ fontWeight:800, fontSize:'28px', lineHeight:1, color:'var(--text)', letterSpacing:'-0.04em' }}>
                      {localDay}
                    </span>
                  </div>

                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:'10px', flexWrap:'wrap', marginBottom:'4px' }}>
                      <h3 style={{ fontWeight:700, fontSize:'15px', color:'var(--text)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{s.title}</h3>
                      {s.callType && <CallTypeBadge type={s.callType} />}
                    </div>
                    <div style={{ display:'flex', alignItems:'center', gap:'16px', flexWrap:'wrap', fontFamily:'var(--font-mono)', fontSize:'11px', color:'var(--text-muted)' }}>
                      <span>
                        {formatTimeInTZ(s.startTime, tz)} – {formatTimeInTZ(s.endTime, tz)}
                      </span>
                      <span>{duration} min</span>
                      <span style={{ opacity: 0.6 }}>{tz}</span>
                      {s.user && role === 'MENTOR' && <span>User: {s.user.name}</span>}
                    </div>
                    {s.participants?.length > 0 && (
                      <div style={{ display:'flex', flexWrap:'wrap', gap:'4px', marginTop:'8px' }}>
                        {s.participants.map(p => (
                          <span key={p.email} style={{ border:'1px solid var(--border)', fontFamily:'var(--font-mono)', fontSize:'9px', padding:'2px 6px', textTransform:'uppercase', color:'var(--text-faint)' }}>
                            {p.email}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ flexShrink:0, display:'flex', flexDirection:'column', gap:'8px', alignItems:'flex-end' }}>
                    <span style={{ fontFamily:'var(--font-mono)', fontSize:'9px', padding:'4px 8px', background:'var(--primary)', color:'var(--on-primary)', textTransform:'uppercase', letterSpacing:'0.08em', display:'block' }}>
                      CONFIRMED
                    </span>
                    <button
                      onClick={() => cancel(s.id)}
                      style={{ fontFamily:'var(--font-mono)', fontSize:'9px', textTransform:'uppercase', padding:'4px 8px', border:'1px solid var(--border)', background:'transparent', color:'var(--text-faint)', cursor:'pointer', letterSpacing:'0.06em' }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
