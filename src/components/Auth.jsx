import { useState } from 'react';
import { supabase } from '../lib/supabase';

export default function Auth() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    if (mode === 'signup') {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setError(error.message);
      } else {
        setMessage('Check your email to confirm your account.');
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(error.message);
      }
    }
    setLoading(false);
  };

  return (
    <div className="w-full max-w-sm mx-auto">
      <div className="bg-[#141414] border border-[#222] rounded-lg p-6">
        <div className="flex gap-1 mb-6">
          <button
            onClick={() => { setMode('login'); setError(null); setMessage(null); }}
            className={`flex-1 py-2 text-sm font-semibold rounded transition-colors ${
              mode === 'login'
                ? 'bg-[#00ff88]/10 text-[#00ff88] border border-[#00ff88]/30'
                : 'text-[#666] hover:text-[#999]'
            }`}
          >
            Log In
          </button>
          <button
            onClick={() => { setMode('signup'); setError(null); setMessage(null); }}
            className={`flex-1 py-2 text-sm font-semibold rounded transition-colors ${
              mode === 'signup'
                ? 'bg-[#00ff88]/10 text-[#00ff88] border border-[#00ff88]/30'
                : 'text-[#666] hover:text-[#999]'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            required
            className="bg-[#0a0a0a] border border-[#333] rounded-lg px-4 py-2.5 text-sm text-[#e0e0e0] placeholder-[#555] focus:outline-none focus:border-[#00ff88] focus:ring-1 focus:ring-[#00ff88]/30 transition-colors"
            style={{ fontFamily: 'var(--mono)' }}
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            required
            minLength={6}
            className="bg-[#0a0a0a] border border-[#333] rounded-lg px-4 py-2.5 text-sm text-[#e0e0e0] placeholder-[#555] focus:outline-none focus:border-[#00ff88] focus:ring-1 focus:ring-[#00ff88]/30 transition-colors"
            style={{ fontFamily: 'var(--mono)' }}
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-[#00ff88] text-[#0a0a0a] font-bold py-2.5 rounded-lg hover:bg-[#00dd77] transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            {loading ? 'Loading...' : mode === 'login' ? 'Log In' : 'Create Account'}
          </button>
        </form>

        {error && (
          <p className="mt-3 text-xs text-[#ff4444]">{error}</p>
        )}
        {message && (
          <p className="mt-3 text-xs text-[#00ff88]">{message}</p>
        )}
      </div>
    </div>
  );
}
