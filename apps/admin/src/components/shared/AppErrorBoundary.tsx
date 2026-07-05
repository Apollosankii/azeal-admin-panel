import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

export class AppErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Admin app error:", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      const isChunkError =
        /Failed to fetch dynamically imported module|Importing a module script failed/i.test(
          this.state.error.message
        );

      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
          <h1 className="text-xl font-semibold text-foreground">
            Something went wrong
          </h1>
          <p className="max-w-md text-sm text-muted-foreground">
            {isChunkError
              ? "A module failed to load. This often happens after a dev server update — reload the page."
              : this.state.error.message}
          </p>
          <Button
            type="button"
            onClick={() => {
              if (isChunkError) {
                window.location.reload();
                return;
              }
              this.setState({ error: null });
              window.location.href = "/login";
            }}
          >
            {isChunkError ? "Reload page" : "Back to login"}
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
