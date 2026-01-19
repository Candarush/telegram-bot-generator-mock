import { useState } from 'react';

interface TokenStepProps {
  onSubmit: (token: string) => void;
  loading: boolean;
}

function TokenStep({ onSubmit, loading }: TokenStepProps) {
  const [token, setToken] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (token.trim()) {
      onSubmit(token.trim());
    }
  };

  return (
    <div className="form-card">
      <h2>Step 3: Add Telegram Bot Token</h2>
      <p style={{ color: '#888', marginBottom: '1.5rem' }}>
        Enter your Telegram Bot Token from BotFather.
      </p>

      <div style={{
        background: 'rgba(0, 217, 255, 0.1)',
        border: '1px solid rgba(0, 217, 255, 0.3)',
        borderRadius: '8px',
        padding: '1rem',
        marginBottom: '1.5rem'
      }}>
        <h4 style={{ marginBottom: '0.5rem' }}>How to get a bot token:</h4>
        <ol style={{ color: '#aaa', paddingLeft: '1.2rem', lineHeight: '1.8' }}>
          <li>Open Telegram and search for <strong>@BotFather</strong></li>
          <li>Send <code>/newbot</code> command</li>
          <li>Follow the prompts to name your bot</li>
          <li>Copy the API token provided</li>
        </ol>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="token">Bot Token</label>
          <input
            id="token"
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
            disabled={loading}
            required
            autoComplete="off"
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading || !token.trim()}
        >
          {loading ? 'Deploying...' : 'Deploy Bot'}
        </button>
      </form>

      <p style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#666' }}>
        Your token is securely stored and only used to run your bot.
      </p>
    </div>
  );
}

export default TokenStep;
