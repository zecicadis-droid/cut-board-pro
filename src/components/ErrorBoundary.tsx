import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Trash2 } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  showResetConfirm: boolean;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    showResetConfirm: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, showResetConfirm: false };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetData = () => {
    try {
      // Obriši sve CutMaster podatke iz localStorage
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('cutmaster_')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(key => localStorage.removeItem(key));
      
      // Reload stranice
      window.location.reload();
    } catch (err) {
      console.error('Error resetting data:', err);
      // Pokušaj potpuni clear ako parcijalno ne uspije
      localStorage.clear();
      window.location.reload();
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-card border border-border rounded-2xl p-6 shadow-lg">
            <div className="flex items-center justify-center w-16 h-16 bg-destructive/10 rounded-full mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-destructive" />
            </div>
            
            <h1 className="text-xl font-bold text-foreground text-center mb-2">
              Došlo je do greške
            </h1>
            
            <p className="text-sm text-muted-foreground text-center mb-6">
              Aplikacija je naišla na neočekivanu grešku. Pokušajte osvježiti stranicu ili resetirati podatke.
            </p>

            {this.state.error && (
              <div className="bg-muted/50 rounded-xl p-3 mb-6 overflow-auto max-h-32">
                <code className="text-xs text-muted-foreground break-all">
                  {this.state.error.message}
                </code>
              </div>
            )}

            <div className="space-y-3">
              <button
                onClick={this.handleReload}
                className="w-full h-12 bg-primary text-primary-foreground rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors"
              >
                <RefreshCw className="w-5 h-5" />
                Osvježi stranicu
              </button>

              {!this.state.showResetConfirm ? (
                <button
                  onClick={() => this.setState({ showResetConfirm: true })}
                  className="w-full h-12 bg-destructive/10 text-destructive rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-destructive/20 transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                  Reset podataka
                </button>
              ) : (
                <div className="bg-destructive/10 rounded-xl p-4 border border-destructive/20">
                  <p className="text-sm text-destructive font-medium mb-3 text-center">
                    Ovo će obrisati sve projekte i postavke. Jeste li sigurni?
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => this.setState({ showResetConfirm: false })}
                      className="flex-1 h-10 bg-secondary text-secondary-foreground rounded-lg font-medium hover:bg-secondary/80 transition-colors"
                    >
                      Odustani
                    </button>
                    <button
                      onClick={this.handleResetData}
                      className="flex-1 h-10 bg-destructive text-destructive-foreground rounded-lg font-medium hover:bg-destructive/90 transition-colors"
                    >
                      Da, obriši sve
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;