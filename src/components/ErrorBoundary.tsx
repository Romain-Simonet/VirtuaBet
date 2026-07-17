import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}
interface State {
  hasError: boolean;
}

/**
 * Filet de sécurité racine : une erreur de rendu n'affiche plus un écran blanc
 * (faiblesse pointée par l'audit) mais un message avec un bouton « recharger ».
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erreur de rendu :', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <h1>Oups, quelque chose a planté.</h1>
          <p>Une erreur inattendue est survenue. Rechargez la page pour continuer.</p>
          <button type="button" className="btn btn-primary" onClick={() => location.reload()}>
            Recharger
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
