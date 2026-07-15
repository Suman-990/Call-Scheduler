import { useEffect, useState } from 'react';
import api from '../../lib/api';
import TopBar from '../../components/TopBar';
import CallTypeBadge from '../../components/CallTypeBadge';
import OverlapCalendar from '../../components/OverlapCalendar';
import { PAGE, SCROLL, MONO_LABEL, FIELD_WRAP, FIELD_LABEL, FIELD_INPUT, BTN_PRIMARY, BTN_OUTLINE, MODAL_BG, MODAL_CARD, MODAL_HEADER, MODAL_TITLE, MODAL_BODY, FIELD_TEXTAREA } from '../../lib/styles';

const CALL_TYPES = ['RESUME_REVAMP', 'JOB_MARKET_GUIDANCE', 'MOCK_INTERVIEW'];

export default function AdminRecommendations() {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedType, setSelectedType] = useState('JOB_MARKET_GUIDANCE');

  // Searchable user picker state
  const [userSearch, setUserSearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  // Booking Modal — 2-step: calendar → confirm
  const [bookingMentor, setBookingMentor] = useState(null); // the rec object
  const [bookingStep, setBookingStep] = useState(1);    // 1=calendar, 2=confirm
  const [slotData, setSlotData] = useState(null); // { date, startTime, endTime, startHour }
  const [form, setForm] = useState({ title: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const openBooking = (rec) => {
    setBookingMentor(rec);
    setBookingStep(1);
    setSlotData(null);
    setForm({ title: '', notes: '' });
    setMsg('');
  };

  const handleBook = async (e) => {
    e.preventDefault();
    if (!slotData) { setMsg('No slot selected.'); return; }
    setSaving(true); setMsg('');
    try {
      await api.post('/admin/meetings', {
        title: form.title,
        userId: selectedUser,
        callType: selectedType,
        startTime: new Date(slotData.startTime + ':00Z').toISOString(),
        endTime: new Date(slotData.endTime + ':00Z').toISOString(),
        participantEmails: [bookingMentor.email],
        notes: form.notes,
      });
      setMsg('Session booked!');
      setTimeout(() => { setBookingMentor(null); setMsg(''); }, 1000);
    } catch (err) {
      setMsg('Error: ' + (err.response?.data?.error ?? 'Failed'));
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    api.get('/admin/user-requirements').then(r => {
      setUsers(r.data);
      if (r.data.length > 0) {
        setSelectedUser(r.data[0].id);
        setUserSearch(r.data[0].name); // pre-fill search with first user's name
      }
    });
  }, []);

  const handleGenerate = async () => {
    if (!selectedUser) return;
    setLoading(true); setError(''); setResults(null);
    try {
      const { data } = await api.post('/admin/recommendations', { userId: selectedUser, callType: selectedType });
      setResults(data);
    } catch (e) {
      setError(e.response?.data?.error ?? 'Failed to generate recommendations');
    } finally {
      setLoading(false);
    }
  };

  const userObj = users.find(u => u.id === selectedUser);

  return (
    <div style={PAGE}>
      <TopBar title="SCHEDULER" />

      <div style={{ ...SCROLL, display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '40px' }}>

        {/* Left: Configuration */}
        <section>
          <div style={{ padding: '24px', border: '1px solid var(--border)', background: 'var(--bg-container-lowest)' }}>
            <h3 style={{ fontWeight: 800, fontSize: '15px', letterSpacing: '-0.03em', textTransform: 'uppercase', color: 'var(--text)', borderBottom: '1px solid var(--border)', paddingBottom: '8px', marginBottom: '24px' }}>
              Schedule a meeting
            </h3>

            {/* Searchable user picker */}
            <div style={{ ...FIELD_WRAP, position: 'relative' }}>
              <label style={FIELD_LABEL}>Target User Profile</label>
              <input
                type="text"
                value={userSearch}
                onChange={e => { setUserSearch(e.target.value); setShowDropdown(true); }}
                onFocus={() => setShowDropdown(true)}
                placeholder={users.find(u => u.id === selectedUser)?.name ?? 'Search users...'}
                style={{ ...FIELD_INPUT, background: 'var(--bg-container-low)' }}
              />
              {showDropdown && (
                <div style={{
                  position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50,
                  background: 'var(--bg-container-lowest)', border: '1px solid var(--border-strong)',
                  borderTop: 'none', maxHeight: '200px', overflowY: 'auto',
                }} onMouseDown={e => e.preventDefault()}>
                  {users
                    .filter(u =>
                      userSearch === '' ||
                      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                      u.email.toLowerCase().includes(userSearch.toLowerCase())
                    )
                    .map(u => (
                      <div
                        key={u.id}
                        onClick={() => {
                          setSelectedUser(u.id);
                          setUserSearch(u.name);
                          setShowDropdown(false);
                        }}
                        style={{
                          padding: '10px 16px', cursor: 'pointer',
                          background: u.id === selectedUser ? 'var(--bg-container-low)' : 'transparent',
                          borderBottom: '1px solid var(--border)',
                          display: 'flex', flexDirection: 'column', gap: '2px',
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-container-low)'}
                        onMouseLeave={e => e.currentTarget.style.background = u.id === selectedUser ? 'var(--bg-container-low)' : 'transparent'}
                      >
                        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text)' }}>{u.name}</span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-faint)' }}>{u.email}</span>
                      </div>
                    ))
                  }
                  {users.filter(u =>
                    userSearch === '' ||
                    u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                    u.email.toLowerCase().includes(userSearch.toLowerCase())
                  ).length === 0 && (
                      <div style={{ padding: '12px 16px', fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-faint)' }}>
                        No users found
                      </div>
                    )}
                </div>
              )}
            </div>
            {/* Click outside to close */}
            {showDropdown && (
              <div
                style={{ position: 'fixed', inset: 0, zIndex: 49 }}
                onClick={() => setShowDropdown(false)}
              />
            )}

            {userObj && (
              <div style={{ marginBottom: '24px', padding: '16px', background: 'var(--bg-container-low)', border: '1px solid var(--border)' }}>
                <p style={{ ...MONO_LABEL, marginBottom: '8px' }}>User Context</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '12px' }}>
                  {(userObj.tags ?? []).map(t => (
                    <span key={t} style={{ border: '1px solid var(--border)', fontFamily: 'var(--font-mono)', fontSize: '9px', padding: '2px 6px', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{t}</span>
                  ))}
                  {(!userObj.tags || userObj.tags.length === 0) && <span style={MONO_LABEL}>No tags</span>}
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{userObj.description || 'No description provided.'}</p>
              </div>
            )}

            <div style={FIELD_WRAP}>
              <label style={FIELD_LABEL}>Session Context</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {CALL_TYPES.map(type => (
                  <label
                    key={type}
                    onClick={() => setSelectedType(type)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '12px', padding: '12px',
                      border: `1px solid ${selectedType === type ? 'var(--primary)' : 'var(--border)'}`,
                      cursor: 'pointer',
                      background: selectedType === type ? 'var(--bg-container-low)' : 'transparent',
                      transition: 'border-color 0.1s, background 0.1s',
                      userSelect: 'none',
                    }}
                  >
                    <div style={{
                      width: '16px', height: '16px', borderRadius: '50%', flexShrink: 0,
                      border: `4px solid ${selectedType === type ? 'var(--primary)' : 'var(--border)'}`,
                      transition: 'border-color 0.1s',
                    }} />
                    <span style={{ fontSize: '13px', fontWeight: selectedType === type ? 600 : 400, color: 'var(--text)' }}>
                      {type.replace(/_/g, ' ')}
                    </span>
                    {selectedType === type && (
                      <span className="material-symbols-outlined" style={{ fontSize: '14px', color: 'var(--primary)', marginLeft: 'auto' }}>check</span>
                    )}
                  </label>
                ))}
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={loading || !selectedUser}
              style={{ ...BTN_PRIMARY, width: '100%', padding: '16px', marginTop: '16px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', opacity: loading ? 0.7 : 1 }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>{loading ? 'hourglass_empty' : 'bolt'}</span>
              {loading ? 'Processing...' : 'Search Mentors'}
            </button>
            {error && <p style={{ marginTop: '12px', ...MONO_LABEL, color: '#ef4444' }}>{error}</p>}
          </div>
        </section>

        {/* Right: Results */}
        <section>
          {results ? (
            <div style={{ padding: '32px', border: '1px solid var(--border)', background: 'var(--bg-surface)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderBottom: '1px solid var(--border)', paddingBottom: '12px', marginBottom: '32px' }}>
                <div>
                  <h3 style={{ fontWeight: 800, fontSize: '20px', letterSpacing: '-0.04em', textTransform: 'uppercase', color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="material-symbols-outlined" style={{ color: 'var(--primary)' }}>auto_awesome</span>
                    Match Results
                  </h3>
                  <p style={{ ...MONO_LABEL, marginTop: '4px' }}>{results.recommendations.length} mentors ranked</p>
                </div>
                <CallTypeBadge type={selectedType} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {results.recommendations.map((rec, i) => (
                  <div key={rec.mentorId} style={{ padding: '24px', border: '1px solid var(--border)', background: 'var(--bg-container-lowest)', display: 'flex', flexDirection: 'column', gap: '16px' }}>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-container-low)', color: 'var(--text)', border: '1px solid var(--border)', fontWeight: 800, fontSize: '18px' }}>
                          #{i + 1}
                        </div>
                        <div>
                          <h4 style={{ fontWeight: 700, fontSize: '16px', color: 'var(--text)' }}>{rec.name}</h4>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px' }}>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: 800, color: 'var(--text)' }}>Score: {rec.score}/10</span>
                            <span style={{ ...MONO_LABEL, padding: '2px 6px', border: '1px solid var(--border)', background: 'var(--bg-container-low)' }}>
                              {rec.hasAvailability ? 'HAS SLOTS' : 'NO SLOTS'}
                            </span>
                          </div>
                          {rec.tags?.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
                              {rec.tags.map(t => (
                                <span key={t} style={{ border: '1px solid var(--border)', fontFamily: 'var(--font-mono)', fontSize: '9px', padding: '2px 6px', textTransform: 'uppercase', color: 'var(--text-faint)' }}>{t}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <button onClick={() => openBooking(rec)} style={BTN_OUTLINE}>
                        Schedule
                      </button>
                    </div>

                    <p style={{ fontSize: '13px', lineHeight: 1.5, color: 'var(--text-muted)' }}>
                      <strong style={{ color: 'var(--text)' }}>Why:</strong> {rec.reason}
                    </p>

                    {rec.nextAvailableSlots?.length > 0 && (
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {rec.nextAvailableSlots.map(slot => (
                          <span key={slot} style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', padding: '3px 8px', border: '1px solid var(--border)', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                            {new Date(slot).toLocaleString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

            </div>
          ) : (
            <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1px dashed var(--border)', padding: '40px', textAlign: 'center', gap: '16px' }}>
              <span className="material-symbols-outlined" style={{ fontSize: '48px', color: 'var(--border)' }}>manage_search</span>
              <div>
                <p style={{ fontWeight: 600, fontSize: '15px', color: 'var(--text)', marginBottom: '8px' }}>Model Idle</p>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Select a user and context on the left to generate AI-powered mentor recommendations.</p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Booking Modal */}
      {bookingMentor && (
        <div style={MODAL_BG} onClick={e => e.target === e.currentTarget && setBookingMentor(null)}>
          <div style={{
            width: '100%',
            maxWidth: bookingStep === 1 ? '820px' : '480px',
            maxHeight: '90vh', overflowY: 'auto',
            border: '1px solid var(--primary)',
            background: 'var(--bg-container-lowest)',
            transition: 'max-width 0.2s',
          }}>
            <div style={MODAL_HEADER}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                {['1. Pick Time', '2. Confirm'].map((label, i) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '8px', opacity: bookingStep === i + 1 ? 1 : 0.35 }}>
                    <div style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: bookingStep === i + 1 ? 'var(--primary)' : 'transparent', border: '1px solid var(--primary)', fontFamily: 'var(--font-mono)', fontSize: '10px', color: bookingStep === i + 1 ? 'var(--on-primary)' : 'var(--text)', flexShrink: 0 }}>
                      {bookingStep > i + 1 ? '✓' : i + 1}
                    </div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text)' }}>{label}</span>
                  </div>
                ))}
              </div>
              <button onClick={() => setBookingMentor(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Step 1: Calendar */}
            {bookingStep === 1 && (
              <div style={{ padding: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px', padding: '12px 16px', background: 'var(--bg-container-low)', border: '1px solid var(--border)' }}>
                  <span className="material-symbols-outlined" style={{ color: 'var(--primary)' }}>auto_awesome</span>
                  <div>
                    <p style={{ ...MONO_LABEL, marginBottom: '2px' }}>Scheduling</p>
                    <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text)' }}>
                      {userObj?.name} ↔ {bookingMentor.name}
                    </p>
                  </div>
                  <div style={{ marginLeft: 'auto' }}><CallTypeBadge type={selectedType} /></div>
                </div>

                <OverlapCalendar
                  userId={selectedUser}
                  mentorId={bookingMentor.mentorId}
                  onSlotSelect={slot => setSlotData(slot)}
                />

                {msg && <p style={{ ...MONO_LABEL, color: '#ef4444', marginTop: '12px' }}>{msg}</p>}

                <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
                  <button type="button" onClick={() => setBookingMentor(null)} style={{ ...BTN_OUTLINE, flex: 1, padding: '12px' }}>Cancel</button>
                  <button
                    type="button"
                    disabled={!slotData}
                    onClick={() => { if (!slotData) { setMsg('Select a time slot first.'); return; } setMsg(''); setBookingStep(2); }}
                    style={{ ...BTN_PRIMARY, flex: 2, padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', opacity: !slotData ? 0.5 : 1 }}
                  >
                    {slotData ? 'Continue' : 'Select a mutual slot above'}
                    <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>arrow_forward</span>
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Confirm details */}
            {bookingStep === 2 && (
              <div style={MODAL_BODY}>
                <div style={{ padding: '16px', background: 'var(--primary)', color: 'var(--on-primary)', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className="material-symbols-outlined">event_available</span>
                  <div>
                    <p style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.7 }}>Selected Slot</p>
                    <p style={{ fontWeight: 700, fontSize: '15px', letterSpacing: '-0.02em', marginTop: '2px' }}>
                      {slotData?.date} · {String(slotData?.startHour).padStart(2, '0')}:00 – {String(slotData?.startHour + 1).padStart(2, '0')}:00 UTC
                    </p>
                    <p style={{ fontSize: '12px', opacity: 0.8, marginTop: '2px' }}>
                      {userObj?.name} ↔ {bookingMentor.name}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleBook}>
                  <div style={{ ...FIELD_WRAP, marginTop: '8px' }}>
                    <label style={FIELD_LABEL}>Session Title *</label>
                    <input required value={form.title} onChange={e => setForm(v => ({ ...v, title: e.target.value }))} style={FIELD_INPUT} placeholder="e.g. Resume Review - Tech" />
                  </div>
                  <div style={FIELD_WRAP}>
                    <label style={FIELD_LABEL}>Notes</label>
                    <textarea rows={2} value={form.notes} onChange={e => setForm(v => ({ ...v, notes: e.target.value }))} style={{ ...FIELD_INPUT, resize: 'none' }} />
                  </div>

                  {msg && <p style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', textTransform: 'uppercase', color: msg.startsWith('Error') ? '#ef4444' : '#22c55e', marginBottom: '12px' }}>{msg}</p>}

                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button type="button" onClick={() => { setBookingStep(1); setMsg(''); }} style={{ ...BTN_OUTLINE, flex: 1, padding: '12px' }}>Back</button>
                    <button type="submit" disabled={saving} style={{ ...BTN_PRIMARY, flex: 1, padding: '12px', opacity: saving ? 0.7 : 1 }}>
                      {saving ? 'Scheduling...' : 'Confirm & Schedule'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
