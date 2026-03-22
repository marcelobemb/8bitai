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

function GenerateLlmsButton({ crawlData }) {
  const [state, setState] = useState('idle'); // idle | loading | done | error
  const [generatedContent, setGeneratedContent] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleGenerate = async () => {
    setState('loading');
    setErrorMsg('');
    try {
      const response = await fetch('/api/generate-llms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crawlData }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Generation failed');
      }

      const { llmsTxt } = await response.json();
      setGeneratedContent(llmsTxt);
      setState('done');
    } catch (err) {
      setErrorMsg(err.message);
      setState('error');
    }
  };

  const handleDownload = () => {
    const blob = new Blob([generatedContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'llms.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(generatedContent);
  };

  if (state === 'done') {
    return (
      <div className="w-full max-w-3xl mt-8">
        <div className="bg-[#141414] border border-[#222] rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-[#222]">
            <h3 className="text-sm font-semibold text-[#e0e0e0] uppercase tracking-wider">
              Generated llms.txt
            </h3>
            <div className="flex gap-2">
              <button
                onClick={handleCopy}
                className="text-xs bg-[#222] text-[#999] hover:text-[#e0e0e0] px-3 py-1.5 rounded transition-colors"
              >
                Copy
              </button>
              <button
                onClick={handleDownload}
                className="text-xs bg-[#00ff88] text-[#0a0a0a] font-bold px-3 py-1.5 rounded hover:bg-[#00dd77] transition-colors"
              >
                Download
              </button>
            </div>
          </div>
          <pre
            className="p-5 text-xs text-[#bbb] overflow-x-auto max-h-96 overflow-y-auto"
            style={{ fontFamily: 'var(--mono)' }}
          >
            {generatedContent}
          </pre>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 flex flex-col items-center gap-2">
      <button
        onClick={handleGenerate}
        disabled={state === 'loading'}
        className="bg-[#1a1a2e] border border-[#00ff88]/40 text-[#00ff88] font-bold px-6 py-3 rounded-lg hover:bg-[#1a1a3e] hover:border-[#00ff88]/70 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
      >
        {state === 'loading' ? (
          <>
            <span className="w-4 h-4 border-2 border-[#00ff88]/30 border-t-[#00ff88] rounded-full animate-spin" />
            Generating...
          </>
        ) : (
          'Generate llms.txt'
        )}
      </button>
      {state === 'error' && (
        <p className="text-xs text-[#ff4444]">{errorMsg}</p>
      )}
    </div>
  );
}

function Results({ results, url, crawlData }) {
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

      {/* Generate llms.txt */}
      <GenerateLlmsButton crawlData={crawlData} />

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
  const [crawlData, setCrawlData] = useState(null);
  const [scannedUrl, setScannedUrl] = useState('');
  const [error, setError] = useState(null);

  const handleScan = async (url) => {
    setIsLoading(true);
    setResults(null);
    setCrawlData(null);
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

      const data = await response.json();
      clearInterval(progressInterval);
      setProgress(6);

      // Brief pause to show "Calculating score" step completed
      await new Promise((r) => setTimeout(r, 400));

      const scored = calculateScore(data);
      setCrawlData(data);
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
      {results && <Results results={results} url={scannedUrl} crawlData={crawlData} />}

      {/* Footer */}
      <footer className="mt-auto pt-16 pb-6 text-center text-xs text-[#333]">
        8bitAI &mdash; Open-source AI visibility scanner
      </footer>
    </div>
  );
}
