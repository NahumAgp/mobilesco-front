import { useEffect, useRef, useSyncExternalStore } from "react";
import { escucharCambios, escucharEstado, estadoConexion } from "../services/eventos";

/** Vuelve a consultar cuando algo cambia en el sistema; si falla el aviso, cada minuto. Devuelve el estado de la conexión. */
export default function useActualizacionEnVivo(recargar) {
  const actual = useRef(recargar);
  useEffect(() => { actual.current = recargar; });

  useEffect(() => {
    const actualizar = () => void actual.current();
    const dejarDeEscuchar = escucharCambios(actualizar);
    const respaldo = setInterval(actualizar, 60000);
    return () => { dejarDeEscuchar(); clearInterval(respaldo); };
  }, []);

  return useSyncExternalStore(escucharEstado, estadoConexion);
}
