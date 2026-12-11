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
    let readable = 'An unexpected error occurred. Please reload the page.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed && parsed.error) {
        readable = `Unable to complete ${parsed.operationType || 'data'} operation: ${parsed.error}`;
      }
    } catch {
      if (error.message) {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF8EE] text-[#1E293B] flex items-center justify-center p-6 font-sans">
          <div className="max-w-md w-full rounded-2xl border border-[#D9E5DF] bg-[#FFFCF7] p-6 space-y-4">
            <h1 className="text-lg font-extrabold text-[#1E293B]">Something interrupted this session</h1>
            <p className="text-sm text-[#475569]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-bold text-white hover:bg-[#115E59] transition-colors cursor-pointer"
            >
              Reload PlotPulse
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
