import { useState } from 'react';
import { calculateScore } from '../lib/scorer';
import ScoreCircle from './ScoreCircle';

export default function CompareView() {
  const [url1, setUrl1] = useState('');
  const [url2, setUrl2] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const normalizeUrl = (url) => {
    let u = url.trim();
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    return u;
  };

  const handleCompare = async (e) => {
    e.preventDefault();
    if (!url1.trim() || !url2.trim()) return;

    setLoading(true);
    setError(null);
    setResults(null);

    const u1 = normalizeUrl(url1);
    const u2 = normalizeUrl(url2);

    try {
      const [res1, res2] = await Promise.all([
        fetch('/api/crawl', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: u1 }),
        }),
        fetch('/api/crawl', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: u2 }),
        }),
      ]);

      if (!res1.ok) {
        const d = await res1.json().catch(() => ({}));
        throw new Error(`Site 1 failed: ${d.error || res1.status}`);
      }
      if (!res2.ok) {
        const d = await res2.json().catch(() => ({}));
        throw new Error(`Site 2 failed: ${d.error || res2.status}`);
      }

      const data1 = await res1.json();
      const data2 = await res2.json();

      setResults({
        site1: { url: u1, crawl: data1, scored: calculateScore(data1) },
        site2: { url: u2, crawl: data2, scored: calculateScore(data2) },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const categoryOrder = [
    { key: 'aiVisibility', label: 'AI Visibility' },
    { key: 'securityHeaders', label: 'Security Headers' },
    { key: 'speed', label: 'Speed & Performance' },
    { key: 'semanticStructure', label: 'Semantic Structure' },
    { key: 'llmsTxt', label: 'llms.txt' },
    { key: 'robotsTxt', label: 'robots.txt' },
  ];

  const getColor = (s) => {
    if (s <= 40) return '#ff4444';
    if (s <= 70) return '#ffbb33';
    return '#00ff88';
  };

  return (
    <div className="w-full max-w-5xl mx-auto">
      <form onSubmit={handleCompare} className="flex flex-col sm:flex-row gap-2 mb-8">
        <input
          type="text"
          value={url1}
          onChange={(e) => setUrl1(e.target.value)}
          placeholder="First URL..."
          disabled={loading}
          className="flex-1 bg-[#141414] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] placeholder-[#555] focus:outline-none focus:border-[#00ff88] focus:ring-1 focus:ring-[#00ff88]/30 transition-colors disabled:opacity-50 text-sm"
          style={{ fontFamily: 'var(--mono)' }}
        />
        <span className="text-[#555] self-center text-sm font-bold">vs</span>
        <input
          type="text"
          value={url2}
          onChange={(e) => setUrl2(e.target.value)}
          placeholder="Second URL..."
          disabled={loading}
          className="flex-1 bg-[#141414] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] placeholder-[#555] focus:outline-none focus:border-[#00ff88] focus:ring-1 focus:ring-[#00ff88]/30 transition-colors disabled:opacity-50 text-sm"
          style={{ fontFamily: 'var(--mono)' }}
        />
        <button
          type="submit"
          disabled={loading || !url1.trim() || !url2.trim()}
          className="bg-[#00ff88] text-[#0a0a0a] font-bold px-6 py-3 rounded-lg hover:bg-[#00dd77] transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0 text-sm"
        >
          {loading ? 'Comparing...' : 'Compare'}
        </button>
      </form>

      {loading && (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-2 border-[#333] border-t-[#00ff88] rounded-full animate-spin" />
        </div>
      )}

      {error && (
        <div className="bg-[#1a0000] border border-[#ff4444]/30 rounded-lg px-5 py-3 text-[#ff4444] text-sm mb-6">
          {error}
        </div>
      )}

      {results && (
        <div className="flex flex-col gap-8">
          {/* Overall scores side by side */}
          <div className="grid grid-cols-2 gap-6">
            <div className="flex flex-col items-center gap-2">
              <p className="text-xs text-[#666] truncate max-w-full" style={{ fontFamily: 'var(--mono)' }}>
                {results.site1.url}
              </p>
              <ScoreCircle score={results.site1.scored.overall} />
            </div>
            <div className="flex flex-col items-center gap-2">
              <p className="text-xs text-[#666] truncate max-w-full" style={{ fontFamily: 'var(--mono)' }}>
                {results.site2.url}
              </p>
              <ScoreCircle score={results.site2.scored.overall} />
            </div>
          </div>

          {/* Category comparison bars */}
          <div className="bg-[#141414] border border-[#222] rounded-lg p-5">
            <h3 className="text-sm font-semibold text-[#e0e0e0] uppercase tracking-wider mb-5">
              Score Breakdown
            </h3>
            <div className="flex flex-col gap-4">
              {categoryOrder.map(({ key, label }) => {
                const s1 = results.site1.scored.categories[key].score;
                const s2 = results.site2.scored.categories[key].score;
                const gap = s1 - s2;
                return (
                  <div key={key}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs text-[#999] uppercase tracking-wider">{label}</span>
                      <span className="text-xs" style={{
                        fontFamily: 'var(--mono)',
                        color: gap > 0 ? '#00ff88' : gap < 0 ? '#ff4444' : '#666'
                      }}>
                        {gap > 0 ? '+' : ''}{gap}
                      </span>
                    </div>
                    <div className="flex gap-2 items-center">
                      {/* Site 1 bar */}
                      <div className="flex-1">
                        <div className="w-full h-2 bg-[#1a1a1a] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${s1}%`, backgroundColor: getColor(s1) }}
                          />
                        </div>
                      </div>
                      {/* Scores */}
                      <span className="text-xs font-bold w-8 text-right" style={{ fontFamily: 'var(--mono)', color: getColor(s1) }}>
                        {s1}
                      </span>
                      <span className="text-[#333] text-xs">|</span>
                      <span className="text-xs font-bold w-8" style={{ fontFamily: 'var(--mono)', color: getColor(s2) }}>
                        {s2}
                      </span>
                      {/* Site 2 bar */}
                      <div className="flex-1">
                        <div className="w-full h-2 bg-[#1a1a1a] rounded-full overflow-hidden flex justify-end">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${s2}%`, backgroundColor: getColor(s2) }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Winner summary */}
          {(() => {
            const diff = results.site1.scored.overall - results.site2.scored.overall;
            if (diff === 0) return (
              <p className="text-center text-sm text-[#666]">Both sites scored equally.</p>
            );
            const winner = diff > 0 ? results.site1 : results.site2;
            const loser = diff > 0 ? results.site2 : results.site1;
            return (
              <div className="bg-[#0a1a10] border border-[#00ff88]/20 rounded-lg p-5 text-center">
                <p className="text-sm text-[#e0e0e0]">
                  <span className="text-[#00ff88] font-bold" style={{ fontFamily: 'var(--mono)' }}>{winner.url}</span>
                  {' '}leads by{' '}
                  <span className="text-[#00ff88] font-bold" style={{ fontFamily: 'var(--mono)' }}>
                    {Math.abs(diff)} points
                  </span>
                  {' '}over{' '}
                  <span className="text-[#999]" style={{ fontFamily: 'var(--mono)' }}>{loser.url}</span>
                </p>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
