import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLES = ['USER', 'MENTOR', 'ADMIN'];
const PRESETS = {
  USER:   { email: 'aditya.kumar@example.com',     password: 'User@1234'   },
  MENTOR: { email: 'priya.sharma@mentorque.com',   password: 'Mentor@1234' },
  ADMIN:  { email: 'admin@mentorque.com',           password: 'Admin@1234'  },
};

export default function LoginPage() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [role,     setRole]     = useState('USER');
  const [email,    setEmail]    = useState(PRESETS.USER.email);
  const [password, setPassword] = useState(PRESETS.USER.password);
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const [showPw,   setShowPw]   = useState(false);

  const handleRoleChange = (r) => {
    setRole(r);
    setEmail(PRESETS[r].email);
    setPassword(PRESETS[r].password);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      if (user.role === 'ADMIN')       navigate('/admin');
      else if (user.role === 'MENTOR') navigate('/mentor');
      else                             navigate('/user');
    } catch (err) {
      setError(err.response?.data?.error ?? 'Login failed. Check credentials.');
    } finally {
      setLoading(false);
    }
  };

  /* ── styles ──────────────────────────────────── */
  const S = {
    page:      { display:'grid', gridTemplateColumns:'1fr 1fr', height:'100vh', overflow:'hidden' },
    pageMobile:{ display:'flex', flexDirection:'column', height:'100vh', overflow:'hidden' },

    brand: {
      display:'flex', flexDirection:'column', justifyContent:'space-between',
      padding:'48px', background:'var(--bg-container-lowest)',
      borderRight:'1px solid var(--border)',
    },
    brandLogo: {
      width:'48px', height:'48px', display:'flex', alignItems:'center',
      justifyContent:'center', background:'var(--primary)',
      color:'var(--on-primary)', fontWeight:800, fontSize:'20px', marginBottom:'32px',
    },
    brandTitle: {
      fontWeight:800, fontSize:'32px', lineHeight:1, letterSpacing:'-0.04em',
      textTransform:'uppercase', color:'var(--text)',
    },
    brandSub: { opacity:0.4 },
    brandTag: {
      fontFamily:'var(--font-mono)', fontSize:'11px', marginTop:'16px',
      letterSpacing:'0.08em', textTransform:'uppercase', color:'var(--text-muted)',
    },
    brandStatus: {
      fontFamily:'var(--font-mono)', fontSize:'11px', opacity:0.35,
      textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--text)',
    },

    formSide: {
      display:'flex', alignItems:'center', justifyContent:'center',
      padding:'32px 48px', background:'var(--bg-surface)',
      flex:1,
    },
    card: {
      width:'100%', maxWidth:'420px',
      background:'var(--bg-container-lowest)',
      border:'1px solid var(--border-strong)',
      padding:'40px',
    },
    cardTitle:  { fontWeight:700, fontSize:'18px', letterSpacing:'-0.03em', textTransform:'uppercase', color:'var(--text)' },
    cardSub:    { fontSize:'14px', color:'var(--text-muted)', marginTop:'6px' },

    tabRow: {
      display:'flex', border:'1px solid var(--border-strong)',
      padding:'4px', gap:'4px', marginTop:'32px',
    },
    tab: (active) => ({
      flex:1, padding:'8px 4px', textAlign:'center',
      fontFamily:'var(--font-mono)', fontSize:'11px', letterSpacing:'0.1em',
      textTransform:'uppercase', cursor:'pointer', border:'none',
      background: active ? 'var(--primary)' : 'transparent',
      color:       active ? 'var(--on-primary)' : 'var(--text-muted)',
      transition: 'background 0.1s, color 0.1s',
    }),

    fieldWrap:  { position:'relative', marginTop:'28px' },
    fieldLabel: {
      position:'absolute', top:'-11px', left:'12px',
      padding:'0 6px', fontFamily:'var(--font-mono)', fontSize:'10px',
      textTransform:'uppercase', letterSpacing:'0.08em',
      background:'var(--bg-container-lowest)', color:'var(--primary)', zIndex:1,
    },
    fieldInput: {
      width:'100%', border:'1px solid var(--border-strong)', padding:'14px 16px',
      fontFamily:'var(--font-mono)', fontSize:'12px', background:'transparent',
      color:'var(--text)',
    },

    submitBtn: {
      width:'100%', padding:'16px 24px', marginTop:'28px',
      display:'flex', alignItems:'center', justifyContent:'space-between',
      background:'var(--primary)', color:'var(--on-primary)',
      fontWeight:700, fontSize:'16px', letterSpacing:'-0.03em', textTransform:'uppercase',
      border:'none', cursor:'pointer', transition:'opacity 0.1s, transform 0.05s',
    },
    error: {
      fontFamily:'var(--font-mono)', fontSize:'11px', textTransform:'uppercase',
      color:'#ef4444', marginTop:'12px',
    },

    footer: {
      marginTop:'32px', paddingTop:'24px',
      borderTop:'1px solid var(--border)',
      display:'flex', gap:'16px', alignItems:'flex-start',
    },
    footerIcon: {
      width:'40px', height:'40px', flexShrink:0, border:'1px solid var(--border)',
      display:'flex', alignItems:'center', justifyContent:'center',
    },
    footerText: { fontSize:'13px', lineHeight:1.5, color:'var(--text-muted)' },
  };

  /* ── geometric decoration ─────────────────────── */
  const Geo = () => (
    <div style={{ position:'relative', width:'100%', maxWidth:'280px', aspectRatio:'1', margin:'0 auto', opacity:0.12, pointerEvents:'none' }}>
      <div style={{ position:'absolute', inset:0, border:'20px solid var(--primary)' }} />
      <div style={{ position:'absolute', inset:'40px', border:'1px solid var(--primary)' }} />
      <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
        <div style={{ position:'absolute', width:'50%', height:'1px', background:'var(--primary)', transform:'rotate(45deg)' }} />
        <div style={{ position:'absolute', width:'50%', height:'1px', background:'var(--primary)', transform:'rotate(-45deg)' }} />
      </div>
    </div>
  );

  return (
    <main style={{ display:'grid', gridTemplateColumns:'1fr 1fr', height:'100vh', overflow:'hidden' }}
          className="lg-login-grid">
      <style>{`
        @media (max-width: 1024px) { .lg-login-grid { grid-template-columns: 1fr !important; } .login-brand { display:none !important; } }
        .submit-btn:hover { opacity:0.9; }
        .submit-btn:active { transform:scale(0.98); }
        .tab-btn:hover { background:var(--bg-container) !important; }
      `}</style>

      {/* Left — Brand */}
      <section className="login-brand" style={S.brand}>
        <div>
          <div style={S.brandLogo}>M</div>
          <h1 style={S.brandTitle}>
            MENTORQUE{' '}
            <span style={{ display:'block', ...S.brandSub }}>/ SCHEDULING PLATFORM</span>
          </h1>
          <p style={S.brandTag}>ROLE-BASED ACCESS CONTROL SYSTEM v1.0</p>
        </div>
        <Geo />
        <div style={S.brandStatus}>
          SYSTEM_STATUS: OPERATIONAL<br />
          SECURED_CONNECTION: AES-256
        </div>
      </section>

      {/* Right — Form */}
      <section style={S.formSide}>
        <div style={S.card}>
          <header>
            <h2 style={S.cardTitle}>Authentication</h2>
            <p style={S.cardSub}>Select your operational role to continue.</p>
          </header>

          {/* Role tabs */}
          <div style={S.tabRow}>
            {ROLES.map(r => (
              <button
                key={r}
                type="button"
                style={S.tab(role === r)}
                className={role !== r ? 'tab-btn' : ''}
                onClick={() => handleRoleChange(r)}
              >
                {r}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit}>
            {/* Email */}
            <div style={S.fieldWrap}>
              <label style={S.fieldLabel}>Identifier</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                style={S.fieldInput}
                placeholder="user@mentorque.com"
              />
            </div>

            {/* Password */}
            <div style={{ ...S.fieldWrap }}>
              <label style={S.fieldLabel}>Keyphrase</label>
              <div style={{ position:'relative' }}>
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  style={{ ...S.fieldInput, paddingRight:'48px' }}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  style={{
                    position:'absolute', right:'12px', top:'50%', transform:'translateY(-50%)',
                    background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)',
                    display:'flex', alignItems:'center',
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize:'18px' }}>
                    {showPw ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            {error && <p style={S.error}>{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="submit-btn"
              style={{ ...S.submitBtn, opacity: loading ? 0.7 : 1 }}
            >
              {loading ? 'Authenticating...' : 'Sign In'}
              <span className="material-symbols-outlined" style={{ fontSize:'22px' }}>arrow_forward</span>
            </button>
          </form>

          <footer style={S.footer}>
            <div style={S.footerIcon}>
              <span className="material-symbols-outlined" style={{ fontSize:'18px', color:'var(--text-muted)' }}>
                verified_user
              </span>
            </div>
            <p style={S.footerText}>
              Platform access is invite-only. Contact{' '}
              <span style={{ fontWeight:600, color:'var(--primary)' }}>ops@mentorque.io</span>.
            </p>
          </footer>
        </div>
      </section>
    </main>
  );
}
