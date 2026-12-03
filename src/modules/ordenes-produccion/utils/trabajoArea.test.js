import { describe, expect, it } from "vitest";
import { agruparOperaciones, estaAtrasada } from "./trabajoArea";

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

  it("sólo marca atrasadas las tareas abiertas con fecha vencida", () => {
    expect(estaAtrasada(tarea({ fechaCompromiso: "2020-01-01" }))).toBe(true);
    expect(estaAtrasada(tarea({ fechaCompromiso: "2020-01-01", estado: "TERMINADA" }))).toBe(false);
    expect(estaAtrasada(tarea())).toBe(false);
  });
});
