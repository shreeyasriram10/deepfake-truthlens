import { Component, type ErrorInfo, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: Error, info: ErrorInfo) {
    console.warn('A section failed to render:', e.message, info.componentStack?.split('\n')[1]?.trim());
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
