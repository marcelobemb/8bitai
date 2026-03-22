import { useState } from 'react';

export default function ScanForm({ onScan, isLoading }) {
  const [url, setUrl] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!url.trim() || isLoading) return;

    let normalizedUrl = url.trim();
    if (!/^https?:\/\//i.test(normalizedUrl)) {
      normalizedUrl = 'https://' + normalizedUrl;
    }
    onScan(normalizedUrl);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto">
      <div className="flex gap-2">
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Enter a URL to scan..."
          disabled={isLoading}
          className="flex-1 bg-[#141414] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] placeholder-[#555] focus:outline-none focus:border-[#00ff88] focus:ring-1 focus:ring-[#00ff88]/30 transition-colors disabled:opacity-50"
          style={{ fontFamily: 'var(--mono)' }}
        />
        <button
          type="submit"
          disabled={isLoading || !url.trim()}
          className="bg-[#00ff88] text-[#0a0a0a] font-bold px-6 py-3 rounded-lg hover:bg-[#00dd77] transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
        >
          {isLoading ? 'Scanning...' : 'Scan'}
        </button>
      </div>
    </form>
  );
}
