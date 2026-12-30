import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected rendering error.' };
  }

  componentDidCatch(error) {
    console.error('Page error caught by ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="card-surface p-8 text-center my-6">
          <AlertTriangle className="w-8 h-8 mx-auto mb-3" style={{ color: 'var(--accent-amber)' }} />
          <h2 className="text-base font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
            Something went wrong while rendering this page
          </h2>
          <p className="text-xs font-mono-math mb-4" style={{ color: 'var(--text-muted)' }}>
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            className="btn-primary text-xs"
            onClick={() => this.setState({ hasError: false, errorMessage: '' })}
          >
            <RefreshCw className="w-3.5 h-3.5" /> Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
