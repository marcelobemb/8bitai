import { useState } from 'react';

function RecommendationCard({ rec }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  // Support both old string format and new object format
  if (typeof rec === 'string') {
    return (
      <li className="flex items-start gap-2 text-xs text-[#bbb]">
        <span className="mt-0.5 shrink-0 text-[#ffbb33]">&rarr;</span>
        <span className="whitespace-pre-line">{rec}</span>
      </li>
    );
  }

  const handleCopy = async (e) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(rec.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <li className="border border-[#222] rounded-lg overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 px-3 py-2.5 text-left hover:bg-[#1a1a1a] transition-colors"
      >
        <span className="shrink-0 text-[#ffbb33] text-xs">{expanded ? '\u25BC' : '\u25B6'}</span>
        <span className="text-xs font-medium text-[#e0e0e0] flex-1">{rec.title}</span>
      </button>

      {expanded && (
        <div className="px-3 pb-3 flex flex-col gap-3 border-t border-[#222]">
          {/* What this means */}
          <div className="mt-3">
            <p className="text-[10px] font-semibold text-[#ff4444] uppercase tracking-wider mb-1">What this means</p>
            <p className="text-xs text-[#999]">{rec.meaning}</p>
          </div>

          {/* What fixing it will do */}
          <div>
            <p className="text-[10px] font-semibold text-[#00ff88] uppercase tracking-wider mb-1">What fixing it will do</p>
            <p className="text-xs text-[#999]">{rec.impact}</p>
          </div>

          {/* Business value */}
          <div>
            <p className="text-[10px] font-semibold text-[#7c5cff] uppercase tracking-wider mb-1">Business value</p>
            <p className="text-xs text-[#999]">{rec.value}</p>
          </div>

          {/* How to implement */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-[10px] font-semibold text-[#ffbb33] uppercase tracking-wider">How to implement</p>
              <button
                onClick={handleCopy}
                className="text-[10px] text-[#555] hover:text-[#999] transition-colors px-1.5 py-0.5 rounded bg-[#1a1a1a]"
              >
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <pre
              className="text-xs text-[#bbb] bg-[#0a0a0a] border border-[#1a1a1a] rounded p-3 overflow-x-auto whitespace-pre-wrap"
              style={{ fontFamily: 'var(--mono)' }}
            >
              {rec.code}
            </pre>
          </div>
        </div>
      )}
    </li>
  );
}

export default function CategoryCard({ category }) {
  const { score, label, findings, recommendations = [] } = category;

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
          const text = typeof finding === 'string' ? finding : finding.text;
          const isPass = typeof finding === 'string' ? (score > 40 && i < Math.ceil(findings.length / 2)) : finding.pass;
          return (
            <li key={i} className="flex items-start gap-2 text-xs text-[#999]">
              <span
                className="mt-0.5 shrink-0 text-xs"
                style={{ color: isPass ? '#00ff88' : '#ff4444' }}
              >
                {isPass ? '\u2713' : '\u2717'}
              </span>
              <span>{text}</span>
            </li>
          );
        })}
      </ul>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div className="mt-2 pt-3 border-t border-[#222]">
          <p className="text-xs font-semibold text-[#ffbb33] uppercase tracking-wider mb-2">
            How to fix ({recommendations.length})
          </p>
          <ul className="flex flex-col gap-2">
            {recommendations.map((rec, i) => (
              <RecommendationCard key={i} rec={rec} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
