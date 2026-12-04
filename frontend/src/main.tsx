import React, { Component, ErrorInfo, ReactNode } from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("HBS Application Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f8f9fa", fontFamily: "system-ui, sans-serif", padding: "20px" }}>
          <div style={{ maxWidth: "480px", background: "#ffffff", padding: "32px", borderRadius: "12px", boxShadow: "0 4px 20px rgba(0,0,0,0.08)", textAlign: "center" }}>
            <h2 style={{ color: "#111827", fontSize: "20px", fontWeight: "600", marginBottom: "8px" }}>Haitian Business Summit</h2>
            <p style={{ color: "#6b7280", fontSize: "14px", marginBottom: "20px" }}>An unexpected error occurred while loading this view.</p>
            <button
              onClick={() => {
                sessionStorage.clear();
                window.location.href = "/";
              }}
              style={{ background: "#0b2039", color: "#ffffff", border: "none", padding: "10px 24px", borderRadius: "6px", cursor: "pointer", fontWeight: "500", fontSize: "14px" }}
            >
              Return to Homepage
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
