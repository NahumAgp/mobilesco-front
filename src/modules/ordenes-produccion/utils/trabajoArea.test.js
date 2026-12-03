import { describe, expect, it } from "vitest";
import { agruparOperaciones, agruparRutas, avancePorArea, estaAtrasada, maximoPorRegistrar } from "./trabajoArea";

const tarea = (datos) => ({
  area: "Herrería", operacion: "Corte", estado: "PENDIENTE",
  cantidadPlaneada: 10, cantidadCompletada: 2, cantidadDisponible: 8, ...datos
});

describe("trabajo por área", () => {
  it("suma las tareas de una misma operación y pone primero la que tiene piezas listas", () => {
    const grupos = agruparOperaciones([tarea({ operacion: "Soldadura", cantidadDisponible: 0 }), tarea(), tarea({ cantidadDisponible: 1 })]);
    expect(grupos.map((grupo) => grupo.operacion)).toEqual(["Corte", "Soldadura"]);
    expect(grupos[0]).toMatchObject({ planeadas: 20, completadas: 4, listas: 9 });
  });

  it("limita cada paso a lo que deja el anterior, contando lo capturado", () => {
    const [ruta] = agruparRutas([
      tarea({ operacionId: 1, partidaId: 5, secuencia: 10, cantidadPlaneada: 100, cantidadCompletada: 20 }),
      tarea({ operacionId: 2, partidaId: 5, secuencia: 20, cantidadPlaneada: 100, cantidadCompletada: 5 }),
    ]);
    const [corte, doblez] = ruta.operaciones;
    expect(maximoPorRegistrar(corte, ruta.operaciones)).toBe(80);
    expect(maximoPorRegistrar(doblez, ruta.operaciones)).toBe(15);
    expect(maximoPorRegistrar(doblez, ruta.operaciones, { 1: "50" })).toBe(65);
  });

  it("calcula el avance de cada área según el tiempo de sus operaciones", () => {
    const orden = {
      partidas: [{ id: 1, cantidadPlaneada: 10 }],
      operaciones: [
        { partidaId: 1, areaTrabajoNombre: "Herrería", tiempoPlaneado: 30, cantidadCompletada: 10, estado: "TERMINADA" },
        { partidaId: 1, areaTrabajoNombre: "Herrería", tiempoPlaneado: 10, cantidadCompletada: 0, estado: "PENDIENTE" },
        { partidaId: 1, areaTrabajoNombre: "Pintura", tiempoPlaneado: 0, cantidadCompletada: 5, estado: "EN_PROCESO" },
      ],
    };
    expect(avancePorArea(orden)).toEqual([{ area: "Herrería", porcentaje: 75 }, { area: "Pintura", porcentaje: 50 }]);
  });

  it("sólo marca atrasadas las tareas abiertas con fecha vencida", () => {
    expect(estaAtrasada(tarea({ fechaCompromiso: "2020-01-01" }))).toBe(true);
    expect(estaAtrasada(tarea({ fechaCompromiso: "2020-01-01", estado: "TERMINADA" }))).toBe(false);
    expect(estaAtrasada(tarea())).toBe(false);
  });
});
