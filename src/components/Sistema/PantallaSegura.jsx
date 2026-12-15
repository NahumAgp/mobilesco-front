import { Component } from "react";

/** Si una pantalla falla, muestra un aviso para recargar en vez de dejar la página en blanco. */
export default class PantallaSegura extends Component {
  state = { fallo: false };

  static getDerivedStateFromError() {
    return { fallo: true };
  }

  componentDidCatch(error, info) {
    console.error("Error en la pantalla:", error, info?.componentStack);
  }

  render() {
    if (!this.state.fallo) return this.props.children;
    return (
      <main className="min-vh-100 d-flex flex-column align-items-center justify-content-center text-center p-4" role="alert">
        <h1 className="h4">Algo salió mal en esta pantalla</h1>
        <p className="text-muted mb-4">
          Recarga la página para continuar. Si estabas capturando algo, revisa si se guardó.
        </p>
        <div className="d-flex flex-wrap gap-2 justify-content-center">
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Recargar página
          </button>
          <button type="button" className="btn btn-outline-secondary" onClick={() => window.location.assign(import.meta.env.BASE_URL)}>
            Ir al inicio
          </button>
        </div>
      </main>
    );
  }
}
