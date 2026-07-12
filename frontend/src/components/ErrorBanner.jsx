export default function ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <div className="border border-[#5c2323] bg-[#2a1414] text-[#e0847f] text-sm rounded px-3 py-2 mb-3">
      ✕ {message}
    </div>
  );
}
