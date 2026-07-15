import { useEffect, useState } from 'react';
import api from '../../lib/api';
import TopBar from '../../components/TopBar';
import MetricCard from '../../components/MetricCard';
import CallTypeBadge from '../../components/CallTypeBadge';
import { PAGE, SCROLL, MONO_LABEL } from '../../lib/styles';

export default function AdminAnalytics() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/analytics').then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center' }}>
      <span style={{ ...MONO_LABEL, animation:'pulse 2s infinite' }}>Loading analytics...</span>
    </div>
  );
  if (!data) return null;

  const byType     = data.meetingsByType ?? {};
  const topMentors = data.topMentors ?? [];
  const maxBookings = topMentors.length ? Math.max(...topMentors.map(m => m.meetingCount), 1) : 1;

  return (
    <div style={PAGE}>
      <TopBar title="ANALYTICS" />
      <div style={SCROLL}>
        {/* Metrics */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:'20px', marginBottom:'40px' }}>
          <MetricCard label="Total Users"    value={data.totalUsers}    highlight />
          <MetricCard label="Total Mentors"  value={data.totalMentors}  />
          <MetricCard label="Total Sessions" value={data.totalMeetings} />
          <MetricCard label="Session Types"  value={Object.values(byType).filter(v => v > 0).length} />
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'40px' }}>
          {/* Sessions by type */}
          <div>
            <h2 style={{ fontWeight:800, fontSize:'15px', letterSpacing:'-0.03em', textTransform:'uppercase', color:'var(--text)', borderBottom:'1px solid var(--border)', paddingBottom:'8px', marginBottom:'20px' }}>
              Sessions by Type
            </h2>
            {Object.entries(byType).map(([type, count]) => (
              <div key={type} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px', border:'1px solid var(--border)', background:'var(--bg-container-low)', marginBottom:'8px' }}>
                <CallTypeBadge type={type} />
                <span style={{ fontWeight:800, fontSize:'28px', letterSpacing:'-0.04em', fontFamily:'var(--font-mono)', color:'var(--text)' }}>{count}</span>
              </div>
            ))}
          </div>

          {/* Top mentors */}
          <div>
            <h2 style={{ fontWeight:800, fontSize:'15px', letterSpacing:'-0.03em', textTransform:'uppercase', color:'var(--text)', borderBottom:'1px solid var(--border)', paddingBottom:'8px', marginBottom:'20px' }}>
              Top Mentors by Bookings
            </h2>
            {topMentors.length === 0 && (
              <p style={MONO_LABEL}>No bookings recorded yet</p>
            )}
            {topMentors.map(m => {
              const pct = Math.round((m.meetingCount / maxBookings) * 100);
              return (
                <div key={m.email} style={{ marginBottom:'24px' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'6px' }}>
                    <span style={{ fontSize:'14px', fontWeight:500, color:'var(--text)' }}>{m.name}</span>
                    <span style={{ fontFamily:'var(--font-mono)', fontSize:'12px', color:'var(--text-muted)' }}>{m.meetingCount} sessions</span>
                  </div>
                  <div style={{ height:'2px', background:'var(--border)', width:'100%' }}>
                    <div style={{ height:'2px', background:'var(--primary)', width:`${pct}%`, transition:'width 0.4s' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
