import { useCallback, useEffect, useState } from "react";
import useActualizacionEnVivo from "../../../hooks/useActualizacionEnVivo";
import { listarTrabajoMiArea, obtenerResumenMiArea } from "../services/ordenesProduccion";

const RESUMEN_VACIO = { area: "", piezasHoy: 0, piezasSemana: 0, recientes: [] };

export default function useTrabajoArea() {
  const [tareas, setTareas] = useState([]);
  const [resumen, setResumen] = useState(RESUMEN_VACIO);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    try {
      const [lista, datos] = await Promise.all([listarTrabajoMiArea(), obtenerResumenMiArea()]);
      setTareas(Array.isArray(lista) ? lista : []);
      setResumen({ ...RESUMEN_VACIO, ...datos });
      setError("");
    } catch (err) {
      setError(err.message || "No se pudo cargar el trabajo del área");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);
  useActualizacionEnVivo(cargar);

  return { tareas, resumen, error, cargando, cargar };
}
