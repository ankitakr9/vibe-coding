import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        readable = `Data access error (${parsed.operationType} on ${parsed.path ?? 'collection'}): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F7F4] text-[#141413] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E4E2DC] rounded-xl p-8">
            <p className="text-xs font-mono tracking-wider text-[#9A3412] mb-2">
              APPLICATION NOTICE
            </p>
            <h1 className="font-serif text-2xl font-semibold text-[#141413] mb-3">
              Something interrupted the city guide
            </h1>
            <p className="text-sm text-[#5C5A54] leading-relaxed mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D3557] rounded-lg hover:bg-[#142640] transition-colors"
            >
              Reload Guide
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
