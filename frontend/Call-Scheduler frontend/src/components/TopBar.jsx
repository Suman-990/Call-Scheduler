export default function TopBar({ title, children }) {
  return (
    <header style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      width: '100%',
      padding: '0 40px',
      height: '64px',
      flexShrink: 0,
      background: 'var(--bg-surface)',
      borderBottom: '1px solid var(--border)',
    }}>
      <h2 style={{
        fontWeight: 900,
        fontSize: '17px',
        letterSpacing: '-0.04em',
        textTransform: 'uppercase',
        color: 'var(--text)',
      }}>
        {title}
      </h2>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {children}
      </div>
    </header>
  );
}
