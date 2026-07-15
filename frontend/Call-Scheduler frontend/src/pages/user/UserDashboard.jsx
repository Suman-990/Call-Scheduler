import { useEffect, useState } from 'react';
import api from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import TopBar from '../../components/TopBar';
import MetricCard from '../../components/MetricCard';
import { PAGE, SCROLL, MONO_LABEL } from '../../lib/styles';

export default function UserDashboard() {
  const { user }    = useAuth();
  const [sessions,  setSessions]  = useState([]);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    api.get('/meetings').then(r => setSessions(r.data)).finally(() => setLoading(false));
  }, []);

  const upcoming = sessions.filter(s => new Date(s.startTime) > new Date());
  const past     = sessions.filter(s => new Date(s.startTime) <= new Date());

  return (
    <div style={PAGE}>
      <TopBar title="MY WORKSPACE" />
      <div style={SCROLL}>
        {/* Greeting */}
        <div style={{ marginBottom:'32px' }}>
          <h3 style={{ fontWeight:800, fontSize:'24px', letterSpacing:'-0.04em', color:'var(--text)', lineHeight:1 }}>
            Hello, <span style={{ opacity:0.4 }}>{user?.name?.split(' ')[0]}</span>
          </h3>
          <p style={{ fontSize:'14px', color:'var(--text-muted)', marginTop:'6px' }}>
            Here's your mentorship snapshot.
          </p>
        </div>

        {/* Metrics */}
        {!loading && (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'20px', marginBottom:'40px' }}>
            <MetricCard label="Upcoming Sessions"  value={upcoming.length} highlight />
            <MetricCard label="Completed Sessions" value={past.length} />
            <div style={{ padding:'24px', height:'128px', display:'flex', flexDirection:'column', justifyContent:'space-between', background:'var(--bg-container-lowest)', border:'1px solid var(--border)' }}>
              <span style={MONO_LABEL}>Your Tags</span>
              <div style={{ display:'flex', flexWrap:'wrap', gap:'4px' }}>
                {(user?.tags ?? []).length > 0
                  ? user.tags.map(t => (
                    <span key={t} style={{ border:'1px solid var(--border)', fontFamily:'var(--font-mono)', fontSize:'9px', padding:'2px 6px', textTransform:'uppercase', color:'var(--text-muted)' }}>{t}</span>
                  ))
                  : <span style={MONO_LABEL}>None assigned</span>
                }
              </div>
            </div>
          </div>
        )}

        {/* Upcoming sessions */}
        <section style={{ marginBottom:'40px' }}>
          <h3 style={{ fontWeight:800, fontSize:'15px', letterSpacing:'-0.03em', textTransform:'uppercase', color:'var(--text)', borderBottom:'1px solid var(--border)', paddingBottom:'8px', marginBottom:'20px' }}>
            Upcoming Sessions
          </h3>
          {loading
            ? <p style={{ ...MONO_LABEL, animation:'pulse 2s infinite' }}>Loading...</p>
            : upcoming.length === 0
            ? (
              <div style={{ border:'1px dashed var(--border)', padding:'40px', textAlign:'center' }}>
                <p style={MONO_LABEL}>No upcoming sessions. Contact your admin to get matched.</p>
              </div>
            )
            : upcoming.slice(0,5).map(s => (
              <div key={s.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'16px 0', borderBottom:'1px solid var(--border)' }}>
                <div>
                  <p style={{ fontWeight:600, fontSize:'14px', color:'var(--text)' }}>{s.title}</p>
                  <p style={{ fontFamily:'var(--font-mono)', fontSize:'11px', color:'var(--text-muted)', marginTop:'4px' }}>
                    {new Date(s.startTime).toLocaleString('en-GB', { weekday:'short', day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}
                  </p>
                </div>
                <span style={{ fontFamily:'var(--font-mono)', fontSize:'9px', padding:'4px 8px', background:'var(--primary)', color:'var(--on-primary)', textTransform:'uppercase', letterSpacing:'0.08em' }}>
                  SCHEDULED
                </span>
              </div>
            ))
          }
        </section>

        {/* Description */}
        {user?.description && (
          <section>
            <h3 style={{ fontWeight:800, fontSize:'15px', letterSpacing:'-0.03em', textTransform:'uppercase', color:'var(--text)', borderBottom:'1px solid var(--border)', paddingBottom:'8px', marginBottom:'20px' }}>
              My Profile
            </h3>
            <div style={{ borderLeft:'3px solid var(--primary)', paddingLeft:'20px' }}>
              <p style={{ fontSize:'14px', fontStyle:'italic', color:'var(--text-muted)' }}>
                "{user.description}"
              </p>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
