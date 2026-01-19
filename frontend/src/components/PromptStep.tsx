import { useState } from 'react';

interface PromptStepProps {
  onSubmit: (prompt: string, botName: string) => void;
  loading: boolean;
}

function PromptStep({ onSubmit, loading }: PromptStepProps) {
  const [prompt, setPrompt] = useState('');
  const [botName, setBotName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim()) {
      onSubmit(prompt.trim(), botName.trim());
    }
  };

  return (
    <div className="form-card">
      <h2>Step 1: Describe Your Bot</h2>
      <p style={{ color: '#888', marginBottom: '1.5rem' }}>
        Tell us what you want your Telegram bot to do. Be as specific as possible.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="botName">Bot Name (optional)</label>
          <input
            id="botName"
            type="text"
            value={botName}
            onChange={(e) => setBotName(e.target.value)}
            placeholder="my_awesome_bot"
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label htmlFor="prompt">Bot Description</label>
          <textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Example: Create a bot that responds to /weather command by asking for a city name and then showing a weather forecast. It should also have a /help command that explains how to use the bot."
            disabled={loading}
            required
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading || !prompt.trim()}
        >
          {loading ? 'Generating...' : 'Generate Bot Code'}
        </button>
      </form>

      <div style={{ marginTop: '2rem', padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '8px' }}>
        <h4 style={{ marginBottom: '0.5rem' }}>Example prompts:</h4>
        <ul style={{ color: '#888', paddingLeft: '1.2rem', lineHeight: '1.8' }}>
          <li>A reminder bot that lets users set reminders with /remind command</li>
          <li>A quiz bot that asks trivia questions and keeps score</li>
          <li>A to-do list bot where users can add, list, and complete tasks</li>
          <li>An echo bot that repeats messages back with fun transformations</li>
        </ul>
      </div>
    </div>
  );
}

export default PromptStep;
