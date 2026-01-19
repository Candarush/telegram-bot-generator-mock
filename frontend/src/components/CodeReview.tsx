interface CodeReviewProps {
  code: string;
  onAccept: () => void;
  onRegenerate: () => void;
  loading: boolean;
}

function CodeReview({ code, onAccept, onRegenerate, loading }: CodeReviewProps) {
  return (
    <div className="form-card">
      <h2>Step 2: Review Generated Code</h2>
      <p style={{ color: '#888', marginBottom: '1.5rem' }}>
        Review the generated bot code below. If it looks good, proceed to add your Telegram token.
      </p>

      <div className="code-block">
        <pre>{code}</pre>
      </div>

      <div className="btn-group">
        <button
          className="btn btn-secondary"
          onClick={onRegenerate}
          disabled={loading}
        >
          {loading ? 'Regenerating...' : 'Regenerate'}
        </button>
        <button
          className="btn btn-primary"
          onClick={onAccept}
          disabled={loading}
        >
          Looks Good, Continue
        </button>
      </div>
    </div>
  );
}

export default CodeReview;
