import { useEffect, useState } from 'react';
import api from '../../lib/api';
import TopBar from '../../components/TopBar';
import MetricCard from '../../components/MetricCard';
import CallTypeBadge from '../../components/CallTypeBadge';

const S = {
  page:    { flex:1, display:'flex', flexDirection:'column', overflow:'hidden' },
  scroll:  { flex:1, overflowY:'auto', padding:'40px' },
  grid4:   { display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:'20px', marginBottom:'40px' },
  split:   { display:'grid', gridTemplateColumns:'1.5fr 1fr', gap:'40px' },

  sectionHead: {
    display:'flex', justifyContent:'space-between', alignItems:'flex-end',
    borderBottom:'1px solid var(--border)', paddingBottom:'8px', marginBottom:'20px',
  },
  sectionTitle: { fontWeight:800, fontSize:'15px', letterSpacing:'-0.03em', textTransform:'uppercase', color:'var(--text)' },
  sectionSub:   { fontFamily:'var(--font-mono)', fontSize:'10px', textTransform:'uppercase', color:'var(--text-faint)' },

  table:   { width:'100%', borderCollapse:'collapse' },
  th:      { padding:'12px 8px', fontFamily:'var(--font-mono)', fontSize:'10px', textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--text-faint)', textAlign:'left', borderBottom:'1px solid var(--border)' },
  td:      { padding:'14px 8px', borderBottom:'1px solid var(--border)', color:'var(--text)' },
  tdMuted: { padding:'14px 8px', borderBottom:'1px solid var(--border)', color:'var(--text-muted)', fontFamily:'var(--font-mono)', fontSize:'11px' },

  tag: { padding:'1px 6px', border:'1px solid var(--primary)', fontFamily:'var(--font-mono)', fontSize:'9px', textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--on-primary)', background:'var(--primary)' },

  barWrap: { display:'flex', flexDirection:'column', gap:'6px', marginBottom:'24px' },
  barRow:  { display:'flex', justifyContent:'space-between', alignItems:'center' },
  barTrack:{ height:'1px', width:'100%', background:'var(--border)', marginTop:'4px' },
};

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [meetings,  setMeetings]  = useState([]);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/admin/analytics'),
      api.get('/admin/meetings'),
    ]).then(([a, m]) => {
      setAnalytics(a.data);
      setMeetings(m.data.slice(0, 8));
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center' }}>
      <span style={{ fontFamily:'var(--font-mono)', fontSize:'11px', textTransform:'uppercase', letterSpacing:'0.12em', color:'var(--text-faint)', animation:'pulse 2s infinite' }}>
        Loading system data...
      </span>
    </div>
  );

  const topMentors = analytics?.topMentors ?? [];
  const byType     = analytics?.meetingsByType ?? {};
  const maxBookings = topMentors.length ? Math.max(...topMentors.map(m => m.meetingCount), 1) : 1;

  return (
    <div style={S.page}>
      <TopBar title="OVERVIEW" />
      <div style={S.scroll}>

        {/* Metrics row */}
        <div style={S.grid4}>
          <MetricCard label="Total Users"     value={analytics?.totalUsers   ?? 0} highlight />
          <MetricCard label="Total Mentors"   value={analytics?.totalMentors ?? 0} />
          <MetricCard label="Booked Sessions" value={analytics?.totalMeetings ?? 0} />
          {/* Status card */}
          <div style={{ ...S.grid4 && undefined, padding:'24px', height:'128px', display:'flex', flexDirection:'column', justifyContent:'space-between', background:'var(--bg-container-lowest)', border:'1px solid var(--border)' }}>
            <span style={{ fontFamily:'var(--font-mono)', fontSize:'10px', letterSpacing:'0.1em', textTransform:'uppercase', color:'var(--text-faint)' }}>System Status</span>
            <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
              <span style={{ width:'8px', height:'8px', borderRadius:'50%', background:'var(--primary)', display:'inline-block', animation:'pulse 2s infinite' }} />
              <span style={{ fontWeight:700, fontSize:'13px', letterSpacing:'-0.02em', color:'var(--text)' }}>ACTIVE / READY</span>
            </div>
          </div>
        </div>

        {/* Split: sessions + mentors */}
        <div style={S.split}>
          {/* Recent sessions */}
          <div>
            <div style={S.sectionHead}>
              <h2 style={S.sectionTitle}>Recent Sessions</h2>
              <span style={S.sectionSub}>Live_Data_Stream</span>
            </div>
            <table style={S.table}>
              <thead>
                <tr>
                  {['Title','User','Type','Date','Status'].map(h => (
                    <th key={h} style={S.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {meetings.length === 0 && (
                  <tr><td colSpan={5} style={{ padding:'32px', textAlign:'center', fontFamily:'var(--font-mono)', fontSize:'11px', textTransform:'uppercase', color:'var(--text-faint)' }}>No sessions yet</td></tr>
                )}
                {meetings.map(m => (
                  <tr key={m.id} style={{ borderBottom:'1px solid var(--border)' }}>
                    <td style={{ ...S.td, fontWeight:600, maxWidth:'140px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{m.title}</td>
                    <td style={S.tdMuted}>{m.user?.name ?? '—'}</td>
                    <td style={{ ...S.td, padding:'14px 8px' }}>{m.callType ? <CallTypeBadge type={m.callType} /> : <span style={{ color:'var(--text-faint)', fontSize:'12px' }}>—</span>}</td>
                    <td style={S.tdMuted}>
                      {new Date(m.startTime).toLocaleDateString('en-GB', { day:'2-digit', month:'short' })}
                    </td>
                    <td style={{ padding:'14px 8px', borderBottom:'1px solid var(--border)' }}>
                      <span style={S.tag}>CONFIRMED</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mentor utilization */}
          <div>
            <div style={S.sectionHead}>
              <h2 style={S.sectionTitle}>Mentor Utilization</h2>
              <span style={S.sectionSub}>Capacity_Metrics</span>
            </div>

            {topMentors.length === 0 && (
              <p style={{ fontFamily:'var(--font-mono)', fontSize:'11px', textTransform:'uppercase', color:'var(--text-faint)' }}>No bookings yet</p>
            )}
            {topMentors.map(m => {
              const pct = Math.round((m.meetingCount / maxBookings) * 100);
              return (
                <div key={m.email} style={S.barWrap}>
                  <div style={S.barRow}>
                    <span style={{ fontSize:'14px', fontWeight:500, color:'var(--text)' }}>{m.name}</span>
                    <span style={{ fontFamily:'var(--font-mono)', fontSize:'11px', color:'var(--text-muted)' }}>{m.meetingCount} sessions</span>
                  </div>
                  <div style={S.barTrack}>
                    <div style={{ height:'1px', width:`${pct}%`, background:'var(--primary)', transition:'width 0.3s' }} />
                  </div>
                </div>
              );
            })}

            {/* By type */}
            {Object.values(byType).some(v => v > 0) && (
              <div style={{ marginTop:'32px', padding:'20px', border:'1px solid var(--border)', background:'var(--bg-container-low)' }}>
                <p style={{ fontFamily:'var(--font-mono)', fontSize:'10px', textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--text-faint)', marginBottom:'12px' }}>
                  Sessions by Type
                </p>
                {Object.entries(byType).filter(([,v]) => v > 0).map(([type, count]) => (
                  <div key={type} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'8px' }}>
                    <CallTypeBadge type={type} />
                    <span style={{ fontFamily:'var(--font-mono)', fontSize:'13px', fontWeight:700, color:'var(--text)' }}>{count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
