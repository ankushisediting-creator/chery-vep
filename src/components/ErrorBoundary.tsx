import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

function formatReadableError(raw: string): string {
  try {
    const parsed = JSON.parse(raw) as { error?: string; operationType?: string };
    if (parsed?.error) {
      if (parsed.error.toLowerCase().includes('permission')) {
        return 'Permission denied while accessing studio data. Please sign in with the authorized Cherryhazee Google account or refresh.';
      }
      return parsed.error;
    }
  } catch {
    // Not a structured Firestore error JSON string
  }
  return raw || 'An unexpected studio error occurred.';
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: formatReadableError(error.message),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#0B132B] px-5 text-white">
          <div className="w-full max-w-md rounded-[22px] border border-[#3A506B]/60 bg-[#1C2541]/80 p-7 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-red-400/40 bg-red-500/10 text-red-300">
              <AlertCircle className="h-6 w-6" strokeWidth={1.5} />
            </div>
            <h1 className="font-display text-xl font-extrabold text-white">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-white/65">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#5BC0BE] px-6 py-2.5 text-sm font-semibold text-[#0B132B] transition-colors hover:bg-[#6fd0ce]"
            >
              <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
              <span>Reload studio</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
