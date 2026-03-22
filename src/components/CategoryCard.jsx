export default function CategoryCard({ category }) {
  const { score, label, findings } = category;

  const getColor = (s) => {
    if (s <= 40) return '#ff4444';
    if (s <= 70) return '#ffbb33';
    return '#00ff88';
  };

  const color = getColor(score);

  return (
    <div className="bg-[#141414] border border-[#222] rounded-lg p-5 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-[#e0e0e0] text-sm font-semibold uppercase tracking-wider">
          {label}
        </h3>
        <span
          className="text-2xl font-bold"
          style={{ fontFamily: 'var(--mono)', color }}
        >
          {score}
        </span>
      </div>

      {/* Score bar */}
      <div className="w-full h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-1000 ease-out"
          style={{ width: `${score}%`, backgroundColor: color }}
        />
      </div>

      {/* Findings */}
      <ul className="flex flex-col gap-1.5 mt-1">
        {findings.map((finding, i) => {
          const isPositive = score > 40 && i < Math.ceil(findings.length / 2);
          return (
            <li key={i} className="flex items-start gap-2 text-xs text-[#999]">
              <span
                className="mt-0.5 shrink-0 text-xs"
                style={{ color: isPositive ? '#00ff88' : '#666' }}
              >
                {isPositive ? '\u2713' : '\u2717'}
              </span>
              <span>{finding}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
