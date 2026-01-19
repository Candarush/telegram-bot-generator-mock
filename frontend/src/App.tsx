import { useState, useEffect } from 'react';
import { api, BotSession } from './services/api';
import PromptStep from './components/PromptStep';
import CodeReview from './components/CodeReview';
import TokenStep from './components/TokenStep';
import StatusDisplay from './components/StatusDisplay';
import './App.css';

type Step = 'prompt' | 'review' | 'token' | 'deploying' | 'running';

function App() {
  const [step, setStep] = useState<Step>('prompt');
  const [session, setSession] = useState<BotSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGenerateBot = async (prompt: string, botName: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.generateBot(prompt, botName);
      setSession(result as BotSession);
      setStep('review');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to generate bot');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptCode = () => {
    setStep('token');
  };

  const handleRegenerate = async () => {
    if (!session) return;
    await handleGenerateBot(session.prompt, '');
  };

  const handleDeployBot = async (token: string) => {
    if (!session) return;
    setLoading(true);
    setError(null);
    try {
      await api.deployBot(session.session_id, token);
      setStep('deploying');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to deploy bot');
    } finally {
      setLoading(false);
    }
  };

  // Poll for status updates when deploying
  useEffect(() => {
    if (step !== 'deploying' || !session) return;

    const interval = setInterval(async () => {
      try {
        const updated = await api.getSession(session.session_id);
        setSession(updated);
        if (updated.status === 'running') {
          setStep('running');
        } else if (updated.status === 'error') {
          setError(updated.error || 'Deployment failed');
          setStep('token');
        }
      } catch (err) {
        console.error('Failed to fetch status:', err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [step, session]);

  const handleStopBot = async () => {
    if (!session) return;
    try {
      await api.stopBot(session.session_id);
      setSession({ ...session, status: 'stopped' });
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to stop bot');
    }
  };

  const handleStartNew = () => {
    setSession(null);
    setStep('prompt');
    setError(null);
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Telegram Bot Generator</h1>
        <p>Create custom Telegram bots with AI</p>
      </header>

      <main className="main">
        <div className="steps-indicator">
          <div className={`step-dot ${step === 'prompt' ? 'active' : ''}`}>1</div>
          <div className="step-line" />
          <div className={`step-dot ${step === 'review' ? 'active' : ''}`}>2</div>
          <div className="step-line" />
          <div className={`step-dot ${step === 'token' ? 'active' : ''}`}>3</div>
          <div className="step-line" />
          <div className={`step-dot ${step === 'deploying' || step === 'running' ? 'active' : ''}`}>4</div>
        </div>

        {error && (
          <div className="error-banner">
            {error}
            <button onClick={() => setError(null)}>Dismiss</button>
          </div>
        )}

        {step === 'prompt' && (
          <PromptStep onSubmit={handleGenerateBot} loading={loading} />
        )}

        {step === 'review' && session?.generated_code && (
          <CodeReview
            code={session.generated_code}
            onAccept={handleAcceptCode}
            onRegenerate={handleRegenerate}
            loading={loading}
          />
        )}

        {step === 'token' && (
          <TokenStep onSubmit={handleDeployBot} loading={loading} />
        )}

        {(step === 'deploying' || step === 'running') && session && (
          <StatusDisplay
            session={session}
            onStop={handleStopBot}
            onNewBot={handleStartNew}
          />
        )}
      </main>

      <footer className="footer">
        <p>Powered by Claude AI</p>
      </footer>
    </div>
  );
}

export default App;
