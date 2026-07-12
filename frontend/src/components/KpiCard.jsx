const BORDER_COLORS = {
  blue: 'border-l-[#4a90d9]',
  green: 'border-l-[#4caf6d]',
  orange: 'border-l-[#d98324]',
};

export default function KpiCard({ label, value, color = 'blue' }) {
  return (
    <div className={`bg-[var(--panel)] border border-[var(--border)] border-l-4 ${BORDER_COLORS[color]} rounded-md px-4 py-3 min-w-[140px]`}>
      <div className="text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}
