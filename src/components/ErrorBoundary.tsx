import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan tidak terduga pada aplikasi.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh bg-[#FAF6F0] text-[#162A47] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-4 shadow-sm">
            <h1 className="text-lg font-bold text-[#162A47]">
              Terjadi Gangguan Sementara
            </h1>
            <p className="text-xs text-[#475569] leading-relaxed">
              Aplikasi mengalami kesalahan saat memproses data. Data lokal Anda tetap aman — silakan muat ulang halaman untuk melanjutkan.
            </p>
            <div className="p-3 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg text-[11px] font-mono text-[#DF5B42] break-words max-h-32 overflow-y-auto">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full h-10 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg"
            >
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
