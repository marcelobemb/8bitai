export default function ScoreCircle({ score }) {
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;
  const offset = circumference - progress;

  const getColor = (s) => {
    if (s <= 40) return '#ff4444';
    if (s <= 70) return '#ffbb33';
    return '#00ff88';
  };

  const color = getColor(score);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-52 h-52">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
          {/* Background circle */}
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke="#1a1a1a"
            strokeWidth="8"
          />
          {/* Progress circle */}
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 1s ease-out, stroke 0.5s ease' }}
          />
        </svg>
        {/* Score number in center */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="text-6xl font-bold"
            style={{ fontFamily: 'var(--mono)', color }}
          >
            {score}
          </span>
          <span className="text-sm text-[#666] mt-1">/ 100</span>
        </div>
      </div>
      <p
        className="text-sm font-medium uppercase tracking-widest"
        style={{ color }}
      >
        {score <= 40 ? 'Poor' : score <= 70 ? 'Moderate' : 'Strong'} AI Visibility
      </p>
    </div>
  );
}
