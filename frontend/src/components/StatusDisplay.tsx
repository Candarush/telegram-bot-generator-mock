import { useState, useEffect } from 'react';
import { api, BotSession } from '../services/api';

interface StatusDisplayProps {
  session: BotSession;
  onStop: () => void;
  onNewBot: () => void;
}

function StatusDisplay({ session, onStop, onNewBot }: StatusDisplayProps) {
  const [logs, setLogs] = useState<string>('');
  const [showLogs, setShowLogs] = useState(false);

  useEffect(() => {
    if (session.status !== 'running' || !showLogs) return;

    const fetchLogs = async () => {
      try {
        const logData = await api.getBotLogs(session.session_id);
        setLogs(logData);
      } catch (err) {
        console.error('Failed to fetch logs:', err);
      }
    };

    fetchLogs();
    const interval = setInterval(fetchLogs, 5000);
    return () => clearInterval(interval);
  }, [session.session_id, session.status, showLogs]);

  const isRunning = session.status === 'running';
  const isDeploying = session.status === 'deploying';
  const isStopped = session.status === 'stopped';

  return (
    <div className="form-card status-card">
      <div className={`status-icon ${isRunning ? 'status-running' : 'status-deploying'}`}>
        {isRunning ? '✓' : isStopped ? '⏹' : '⟳'}
      </div>

      <h2>
        {isDeploying && 'Deploying Your Bot...'}
        {isRunning && 'Bot is Running!'}
        {isStopped && 'Bot Stopped'}
      </h2>

      <p style={{ color: '#888', marginTop: '0.5rem' }}>
        {isDeploying && 'Building Docker container and starting your bot...'}
        {isRunning && 'Your Telegram bot is now live and responding to messages.'}
        {isStopped && 'Your bot has been stopped.'}
      </p>

      {session.container_id && (
        <p style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#666' }}>
          Container ID: <code>{session.container_id.slice(0, 12)}</code>
        </p>
      )}

      {isRunning && (
        <div style={{ marginTop: '1.5rem' }}>
          <button
            className="btn btn-secondary"
            onClick={() => setShowLogs(!showLogs)}
            style={{ marginRight: '1rem' }}
          >
            {showLogs ? 'Hide Logs' : 'Show Logs'}
          </button>
          <button className="btn btn-secondary" onClick={onStop}>
            Stop Bot
          </button>
        </div>
      )}

      {showLogs && logs && (
        <div className="logs-container">
          {logs || 'No logs available yet...'}
        </div>
      )}

      <div style={{ marginTop: '2rem' }}>
        <button className="btn btn-primary" onClick={onNewBot}>
          Create Another Bot
        </button>
      </div>

      {session.error && (
        <div style={{
          marginTop: '1.5rem',
          padding: '1rem',
          background: 'rgba(255, 77, 77, 0.2)',
          borderRadius: '8px',
          textAlign: 'left'
        }}>
          <strong>Error:</strong> {session.error}
        </div>
      )}
    </div>
  );
}

export default StatusDisplay;
