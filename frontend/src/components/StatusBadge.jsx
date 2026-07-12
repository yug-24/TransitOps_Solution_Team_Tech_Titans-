const COLOR_MAP = {
  Available: 'bg-[#1d3d2b] text-[#4caf6d] border-[#2c5c3f]',
  OnTrip: 'bg-[#1c2f45] text-[#5ea0e6] border-[#2c4a68]',
  Dispatched: 'bg-[#1c2f45] text-[#5ea0e6] border-[#2c4a68]',
  InShop: 'bg-[#3c2a12] text-[#e0982f] border-[#5c4319]',
  Active: 'bg-[#3c2a12] text-[#e0982f] border-[#5c4319]',
  Retired: 'bg-[#3c1616] text-[#e06a66] border-[#5c2323]',
  Suspended: 'bg-[#3c1616] text-[#e06a66] border-[#5c2323]',
  Cancelled: 'bg-[#3c1616] text-[#e06a66] border-[#5c2323]',
  Completed: 'bg-[#1d3d2b] text-[#4caf6d] border-[#2c5c3f]',
  Closed: 'bg-[#1d3d2b] text-[#4caf6d] border-[#2c5c3f]',
  Draft: 'bg-[#2a2a30] text-[#a8a6b0] border-[#3a3a42]',
  OffDuty: 'bg-[#2a2a30] text-[#a8a6b0] border-[#3a3a42]',
};

export default function StatusBadge({ status }) {
  const cls = COLOR_MAP[status] || 'bg-[#2a2a30] text-[#a8a6b0] border-[#3a3a42]';
  return (
    <span className={`inline-block px-2.5 py-1 rounded text-xs font-medium border ${cls}`}>
      {status}
    </span>
  );
}
