import { useState } from 'react';
import ScanForm from './components/ScanForm';
import ScoreCircle from './components/ScoreCircle';
import CategoryCard from './components/CategoryCard';
import { calculateScore } from './lib/scorer';

function LoadingState({ progress }) {
  const steps = [
    'Fetching page...',
    'Checking robots.txt...',
    'Looking for llms.txt...',
    'Analyzing headers...',
    'Parsing HTML structure...',
    'Calculating score...',
  ];

  return (
    <div className="flex flex-col items-center gap-6 mt-12">
      <div className="w-12 h-12 border-2 border-[#333] border-t-[#00ff88] rounded-full animate-spin" />
      <div className="flex flex-col gap-2 w-full max-w-xs">
        {steps.map((step, i) => (
          <div key={i} className="flex items-center gap-3 text-sm">
            <span
              className={`w-4 text-center ${
                i < progress
                  ? 'text-[#00ff88]'
                  : i === progress
                  ? 'text-[#ffbb33] animate-pulse'
                  : 'text-[#333]'
              }`}
              style={{ fontFamily: 'var(--mono)' }}
            >
              {i < progress ? '\u2713' : i === progress ? '\u25CF' : '\u25CB'}
            </span>
            <span className={i <= progress ? 'text-[#999]' : 'text-[#333]'}>
              {step}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Results({ results, url }) {
  const categoryOrder = [
    'aiVisibility',
    'securityHeaders',
    'speed',
    'semanticStructure',
    'llmsTxt',
    'robotsTxt',
  ];

  return (
    <div className="flex flex-col items-center gap-10 mt-12 w-full">
      {/* Scanned URL */}
      <p className="text-sm text-[#666]">
        Results for{' '}
        <span className="text-[#999]" style={{ fontFamily: 'var(--mono)' }}>
          {url}
        </span>
      </p>

      {/* Overall Score */}
      <ScoreCircle score={results.overall} />

      {/* Category Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full max-w-5xl">
        {categoryOrder.map((key) => (
          <CategoryCard key={key} category={results.categories[key]} />
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState(null);
  const [scannedUrl, setScannedUrl] = useState('');
  const [error, setError] = useState(null);

  const handleScan = async (url) => {
    setIsLoading(true);
    setResults(null);
    setError(null);
    setScannedUrl(url);
    setProgress(0);

    // Simulate progress steps while waiting
    const progressInterval = setInterval(() => {
      setProgress((p) => (p < 5 ? p + 1 : p));
    }, 600);

    try {
      const response = await fetch('/api/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `Scan failed (${response.status})`);
      }

      const crawlData = await response.json();
      clearInterval(progressInterval);
      setProgress(6);

      // Brief pause to show "Calculating score" step completed
      await new Promise((r) => setTimeout(r, 400));

      const scored = calculateScore(crawlData);
      setResults(scored);
    } catch (err) {
      clearInterval(progressInterval);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] px-4 py-16 flex flex-col items-center">
      {/* Header */}
      <div className="flex flex-col items-center gap-4 mb-10">
        <h1
          className="text-5xl md:text-6xl font-bold text-[#e0e0e0] tracking-tight"
          style={{ fontFamily: 'var(--mono)' }}
        >
          <span className="text-[#00ff88]">8bit</span>AI
        </h1>
        <p className="text-[#666] text-lg">AI Visibility Score for any website</p>
      </div>

      {/* Scan Form */}
      <ScanForm onScan={handleScan} isLoading={isLoading} />

      {/* Error */}
      {error && (
        <div className="mt-8 bg-[#1a0000] border border-[#ff4444]/30 rounded-lg px-5 py-3 text-[#ff4444] text-sm max-w-2xl">
          {error}
        </div>
      )}

      {/* Loading */}
      {isLoading && <LoadingState progress={progress} />}

      {/* Results */}
      {results && <Results results={results} url={scannedUrl} />}

      {/* Footer */}
      <footer className="mt-auto pt-16 pb-6 text-center text-xs text-[#333]">
        8bitAI &mdash; Open-source AI visibility scanner
      </footer>
    </div>
  );
}
