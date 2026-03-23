import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function ScanHistory({ onViewScan }) {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadScans();
  }, []);

  const loadScans = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('scans')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (!error && data) {
      setScans(data);
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    await supabase.from('scans').delete().eq('id', id);
    setScans(scans.filter(s => s.id !== id));
  };

  const getColor = (score) => {
    if (score <= 40) return '#ff4444';
    if (score <= 70) return '#ffbb33';
    return '#00ff88';
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      + ' ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-2 border-[#333] border-t-[#00ff88] rounded-full animate-spin" />
      </div>
    );
  }

  if (scans.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-[#666] text-sm">No scans yet. Run your first scan to see history here.</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto">
      <h2 className="text-lg font-semibold text-[#e0e0e0] mb-4 uppercase tracking-wider" style={{ fontFamily: 'var(--mono)' }}>
        Scan History
      </h2>
      <div className="flex flex-col gap-2">
        {scans.map((scan) => (
          <div
            key={scan.id}
            className="bg-[#141414] border border-[#222] rounded-lg px-5 py-3 flex items-center gap-4 hover:border-[#333] transition-colors"
          >
            <span
              className="text-2xl font-bold w-14 text-center shrink-0"
              style={{ fontFamily: 'var(--mono)', color: getColor(scan.score) }}
            >
              {scan.score}
            </span>

            <div className="flex-1 min-w-0">
              <p className="text-sm text-[#e0e0e0] truncate" style={{ fontFamily: 'var(--mono)' }}>
                {scan.url}
              </p>
              <p className="text-xs text-[#555] mt-0.5">{formatDate(scan.created_at)}</p>
            </div>

            <div className="flex gap-2 shrink-0">
              <button
                onClick={() => onViewScan(scan)}
                className="text-xs bg-[#222] text-[#999] hover:text-[#e0e0e0] px-3 py-1.5 rounded transition-colors"
              >
                View
              </button>
              <button
                onClick={() => handleDelete(scan.id)}
                className="text-xs text-[#555] hover:text-[#ff4444] px-2 py-1.5 rounded transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
