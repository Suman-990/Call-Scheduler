export default function MetricCard({ label, value, highlight }) {
  return (
    <div style={{
      padding: '24px',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      height: '128px',
      background: 'var(--bg-container-lowest)',
      border: `1px solid ${highlight ? 'var(--primary)' : 'var(--border)'}`,
    }}>
      <span style={{
        fontFamily: 'var(--font-mono)',
        fontSize: '10px',
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        color: 'var(--text-faint)',
      }}>
        {label}
      </span>
      <span style={{
        fontWeight: 800,
        fontSize: '52px',
        lineHeight: 1,
        letterSpacing: '-0.05em',
        color: 'var(--text)',
      }}>
        {String(value).padStart(2, '0')}
      </span>
    </div>
  );
}
