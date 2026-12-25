import { Component } from "react";

export default class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);

    this.state = {
      hasError: false,
    };
  }

  static getDerivedStateFromError() {
    return {
      hasError: true,
    };
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) {
      console.error("Route rendering failed:", error);
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="route-loading">
        <div
          className="route-loading-content"
          role="alert"
        >
          <div className="route-loading-brand">
            <span className="brand-icon">
              &lt;/&gt;
            </span>

            <span>
              dev<span className="brand-accent">hire</span>
            </span>
          </div>

          <h2>Something went wrong.</h2>

          <p>
            We couldn't display this page.
            Please check your connection and try again.
          </p>

          <div className="route-loading-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              Try again
            </button>

            <a
              className="btn btn-ghost"
              href="/"
            >
              Back to homepage
            </a>
          </div>
        </div>
      </main>
    );
  }
}
