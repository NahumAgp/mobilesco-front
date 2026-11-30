import { useCallback, useState } from "react";

/**
 * Ejecuta una acción con indicador de ocupado, reporta el error con `setError`
 * y después corre `alTerminar` (típicamente, recargar los datos visibles).
 */
export function useAccion(setError, alTerminar, mensajePorDefecto = "No fue posible completar la operación") {
  const [busy, setBusy] = useState(false);
  const ejecutar = useCallback(async (accion) => {
    try {
      setBusy(true);
      setError("");
      await accion();
      if (alTerminar) await alTerminar();
    } catch (e) {
      setError(e.message || mensajePorDefecto);
    } finally {
      setBusy(false);
    }
  }, [setError, alTerminar, mensajePorDefecto]);
  return { busy, ejecutar };
}
