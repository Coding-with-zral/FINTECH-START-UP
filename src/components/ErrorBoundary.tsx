import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    let displayMsg = this.state.message;
    try {
      const parsed = JSON.parse(this.state.message);
      if (parsed?.error) displayMsg = `${parsed.error} (${parsed.operationType} ${parsed.path || ''})`;
    } catch {
      // plain error text
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f8f7] p-6">
        <div className="w-full max-w-md rounded-lg border border-[#e2e6e3] bg-white p-6 text-center">
          <h1 className="text-lg font-semibold text-[#14201b]">Something went wrong</h1>
          <p className="mt-2 break-words text-xs text-[#5d6c65]">{displayMsg}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0a3528]"
          >
            Reload Application
          </button>
        </div>
      </div>
    );
  }
}
