import { describe, expect, it } from "vitest";
import {
  MODELO_NUEVO_REF,
  construirCombinaciones,
  construirOpcionesCatalogo,
  construirOpcionesCategoria,
  construirOpcionesClasificacion,
  construirSolicitud,
  leerClasificacion
} from "./nuevoProducto.js";

const materiales = construirOpcionesCatalogo("mat", [{ id: 1, nombre: "Metal" }, { id: 2, nombre: "Madera" }]);
const colores = construirOpcionesCatalogo("col", [{ id: 5, nombre: "Negro" }], [{ ref: "draft-color-1", nombre: "Arena", codigo: "AR", hex: "#ddc" }]);

describe("asistente de nuevo producto", () => {
  it("ofrece cada familia con su línea como ruta de clasificación", () => {
    const opciones = construirOpcionesClasificacion([
      { id: 3, nombre: "Sillas", lineaNombre: "Escolar" },
      { id: 4, nombre: "Bancas", lineaNombre: "Escolar" }
    ]);
    expect(opciones.map((opcion) => opcion.value)).toEqual(["4", "3"]);
    expect(opciones[1]).toMatchObject({ lineaNombre: "Escolar", familiaNombre: "Sillas" });
  });

  it("lee la familia también del formato anterior con subfamilia", () => {
    expect(leerClasificacion("3::9")).toEqual({ familiaId: "3" });
    expect(leerClasificacion("3")).toEqual({ familiaId: "3" });
  });

  it("en un modelo existente no repite las categorías globales que ya tiene", () => {
    const opciones = construirOpcionesCategoria({
      categoriasModelo: [{ id: 40, categoria_id: 7, nombre: "Con coderas", codigo: "01" }],
      categoriasGlobales: [{ id: 7, nombre: "Con coderas" }, { id: 8, nombre: "Sin coderas" }]
    });
    expect(opciones.map((opcion) => opcion.key)).toEqual(["nivel-40", "cat-8"]);
    expect(opciones[0]).toMatchObject({ nivelId: 40, enModelo: true });
  });

  it("marca las combinaciones que el modelo ya tiene", () => {
    const categorias = construirOpcionesCategoria({ categoriasModelo: [{ id: 40, categoria_id: 7, nombre: "Base" }] });
    const combinaciones = construirCombinaciones({
      categorias,
      materiales,
      colores: colores.slice(0, 1),
      productosExistentes: [{ nivelId: 40, materialId: 1, colorId: 5 }],
      modeloNombre: "Silla arpa"
    });
    expect(combinaciones).toHaveLength(2);
    expect(combinaciones[0]).toMatchObject({ existe: true, nombre: "SILLA ARPA BASE METAL NEGRO" });
    expect(combinaciones[1].existe).toBe(false);
  });

  it("omite un SKU existente aunque los IDs históricos de la variante no coincidan", () => {
    const categorias = construirOpcionesCategoria({
      categoriasModelo: [{ id: 40, nombre: "De dos plazas", codigo: "01" }],
      borradores: [{ ref: "draft-nivel-2", nombre: "Dos plazas" }]
    });
    const materialesConCodigo = construirOpcionesCatalogo("mat", [{ id: 1, nombre: "Plástico", codigo: "P" }]);
    const coloresConCodigo = construirOpcionesCatalogo("col", [
      { id: 5, nombre: "Azul eléctrico", codigo: "AZE" },
      { id: 6, nombre: "Negro", codigo: "NE" }
    ]);
    const combinaciones = construirCombinaciones({
      categorias,
      materiales: materialesConCodigo,
      colores: coloresConCodigo,
      productosExistentes: [
        { sku: "MTD-01-P-AZE", id_nivel: 99, id_material: 8, id_color: 17 },
        { sku: "MTD-01-P-NE", id_nivel: 99, id_material: 8, id_color: 18 }
      ],
      modeloNombre: "Mod. Stack"
    });

    expect(combinaciones).toHaveLength(4);
    expect(combinaciones.filter((item) => item.existe)).toHaveLength(2);
    const solicitud = construirSolicitud({ modo: "existente", modelo: { id: 12, nombre: "Mod. Stack" }, combinaciones });
    expect(solicitud.categorias).toEqual([expect.objectContaining({ ref: "draft-nivel-2", nombre: "Dos plazas" })]);
    expect(solicitud.variantes).toHaveLength(2);
    expect(solicitud.variantes.every((variante) => variante.categoriaRef === "draft-nivel-2")).toBe(true);
  });

  it("con varios complementos multiplica por modelo y color de cada uno y reconoce los que ya existen", () => {
    const categorias = construirOpcionesCategoria({ categoriasModelo: [{ id: 40, nombre: "Base" }] });
    const paleta = { id: 1, nombre: "PALETA" };
    const asiento = { id: 2, nombre: "ASIENTO" };
    const paletas = construirOpcionesCatalogo("comp", [{ id: 70, codigo: "GF", nombre: "GOTA FORMAICA" }], [
      { ref: "draft-complemento-1", tipoId: 1, codigo: "CP", nombre: "PALETA CUADRADA PP" }
    ]);
    const asientos = construirOpcionesCatalogo("comp", [{ id: 80, codigo: "AC", nombre: "ACOJINADO" }]);
    const combinaciones = construirCombinaciones({
      categorias,
      materiales: materiales.slice(0, 1),
      colores: colores.slice(0, 1),
      gruposComplemento: [
        { tipo: paleta, modelos: paletas, colores: colores.slice(0, 1) },
        { tipo: asiento, modelos: asientos, colores }
      ],
      // Así llegan del servidor: id_nivel, id_material... y la lista de complementos.
      productosExistentes: [{
        id_nivel: 40, id_material: 1, id_color: 5,
        complementos: [{ tipoId: 2, complementoId: 80, colorId: 5 }, { tipoId: 1, complementoId: 70, colorId: 5 }]
      }],
      modeloNombre: "Concha"
    });

    // 2 paletas × 1 color × 1 asiento × 2 colores
    expect(combinaciones).toHaveLength(4);
    expect(combinaciones[0]).toMatchObject({
      existe: true,
      nombre: "CONCHA BASE METAL NEGRO PALETA GOTA FORMAICA NEGRO ASIENTO ACOJINADO NEGRO"
    });
    // Si el modelo ya empieza con el tipo no se repite.
    expect(combinaciones[2].nombre).toBe("CONCHA BASE METAL NEGRO PALETA CUADRADA PP NEGRO ASIENTO ACOJINADO NEGRO");
    expect(combinaciones.filter((item) => item.existe)).toHaveLength(1);

    const solicitud = construirSolicitud({ modo: "existente", modelo: { id: 12, nombre: "Concha" }, combinaciones, borradores: {} });
    expect(solicitud.complementos).toEqual([
      { ref: "draft-complemento-1", tipoId: 1, codigo: "CP", nombre: "PALETA CUADRADA PP", descripcion: undefined }
    ]);
    expect(solicitud.variantes).toHaveLength(3);
    expect(solicitud.variantes[0].complementos).toEqual([
      { complementoId: 70, complementoRef: undefined, colorId: 5, colorRef: undefined },
      { complementoId: 80, complementoRef: undefined, colorId: undefined, colorRef: "draft-color-1" }
    ]);
    expect(solicitud.colores).toEqual([expect.objectContaining({ ref: "draft-color-1" })]);
    expect(solicitud.variantes[1].complementos[0]).toMatchObject({ complementoRef: "draft-complemento-1", colorId: 5 });
  });

  it("sin complementos manda la lista vacía", () => {
    const categorias = construirOpcionesCategoria({ categoriasModelo: [{ id: 40, nombre: "Base" }] });
    const combinaciones = construirCombinaciones({
      categorias,
      materiales: materiales.slice(0, 1),
      colores: colores.slice(0, 1)
    });
    expect(combinaciones).toHaveLength(1);
    const solicitud = construirSolicitud({ modo: "existente", modelo: { id: 12 }, combinaciones, borradores: {} });
    expect(solicitud.variantes[0].complementos).toEqual([]);
    expect(solicitud.complementos).toEqual([]);
  });

  it("arma la solicitud de un modelo nuevo con sus categorías y catálogos nuevos usados", () => {
    const categorias = construirOpcionesCategoria({ categoriasGlobales: [{ id: 7, nombre: "Base" }, { id: 8, nombre: "Ejecutiva" }] });
    const combinaciones = construirCombinaciones({
      categorias: categorias.slice(0, 1),
      materiales: materiales.slice(0, 1),
      colores,
      modeloNombre: "Silla arpa"
    });
    combinaciones[0].incluir = false;

    const solicitud = construirSolicitud({
      modo: "nuevo",
      modeloNuevo: { nombre: " Silla arpa ", clasificacion: "3::9", descripcionCorta: "Apilable" },
      combinaciones,
      borradores: {}
    });

    expect(solicitud.modelo).toMatchObject({
      ref: MODELO_NUEVO_REF,
      nombre: "Silla arpa",
      familiaId: 3,
      categorias: [{ ref: "cat-7", categoriaId: 7, nombre: "Base", activo: true }]
    });
    expect(solicitud.colores).toEqual([{ ref: "draft-color-1", codigo: "AR", nombre: "Arena", descripcion: undefined, hex: "#ddc" }]);
    expect(solicitud.variantes).toEqual([
      expect.objectContaining({
        clientRef: "cat-7|mat-1|draft-color-1",
        nombre: "SILLA ARPA BASE METAL ARENA",
        modeloRef: MODELO_NUEVO_REF,
        categoriaRef: "cat-7",
        materialId: 1,
        colorRef: "draft-color-1",
        descripcionCorta: "Apilable"
      })
    ]);
  });

  it("en un modelo existente sólo manda las categorías que le faltan", () => {
    const categorias = construirOpcionesCategoria({
      categoriasModelo: [{ id: 40, categoria_id: 7, nombre: "Base" }],
      categoriasGlobales: [{ id: 8, nombre: "Ejecutiva" }]
    });
    const combinaciones = construirCombinaciones({ categorias, materiales: materiales.slice(0, 1), colores: colores.slice(0, 1) });

    const solicitud = construirSolicitud({ modo: "existente", modelo: { id: 12, nombre: "Silla" }, combinaciones });

    expect(solicitud.modelo).toBeUndefined();
    expect(solicitud.categorias).toEqual([
      { ref: "cat-8", categoriaId: 8, nombre: "Ejecutiva", descripcion: undefined, activo: true, modeloId: 12 }
    ]);
    expect(solicitud.variantes.map(({ categoriaId, categoriaRef, modeloId }) => ({ categoriaId, categoriaRef, modeloId }))).toEqual([
      { categoriaId: 40, categoriaRef: undefined, modeloId: 12 },
      { categoriaId: undefined, categoriaRef: "cat-8", modeloId: 12 }
    ]);
  });

  it("no deja guardar si todas las combinaciones ya existen o se quitaron", () => {
    expect(() => construirSolicitud({ modo: "existente", modelo: { id: 1 }, combinaciones: [{ existe: true }] }))
      .toThrow("Elige al menos una combinación nueva");
  });

  it("manda la familia nueva cuando la clasificación es un borrador", () => {
    const categorias = construirOpcionesCategoria({ categoriasGlobales: [{ id: 7, nombre: "Base" }] });
    const combinaciones = construirCombinaciones({ categorias, materiales: materiales.slice(0, 1), colores: colores.slice(0, 1) });
    const solicitud = construirSolicitud({
      modo: "nuevo",
      modeloNuevo: { nombre: "Banca", clasificacion: "draft-familia-1::" },
      combinaciones,
      borradores: { familias: [{ ref: "draft-familia-1", nombre: "Bancas", codigo: "BA", lineaId: 2 }] }
    });
    expect(solicitud.familias).toEqual([{ ref: "draft-familia-1", codigo: "BA", nombre: "Bancas", descripcion: undefined, lineaId: 2 }]);
    expect(solicitud.modelo).toMatchObject({ familiaId: undefined, familiaRef: "draft-familia-1" });
    expect(solicitud.lineas).toEqual([]);
  });

  it("manda la línea nueva que usa la familia nueva", () => {
    const categorias = construirOpcionesCategoria({ categoriasGlobales: [{ id: 7, nombre: "Base" }] });
    const combinaciones = construirCombinaciones({ categorias, materiales: materiales.slice(0, 1), colores: colores.slice(0, 1) });
    const solicitud = construirSolicitud({
      modo: "nuevo",
      modeloNuevo: { nombre: "Banca", clasificacion: "draft-familia-1::" },
      combinaciones,
      borradores: {
        lineas: [
          { ref: "draft-linea-1", nombre: "Escolar", codigo: "ES" },
          { ref: "draft-linea-2", nombre: "Sin usar", codigo: "SU" }
        ],
        familias: [{ ref: "draft-familia-1", nombre: "Bancas", codigo: "BA", lineaRef: "draft-linea-1" }]
      }
    });
    expect(solicitud.lineas).toEqual([{ ref: "draft-linea-1", codigo: "ES", nombre: "Escolar", descripcion: undefined }]);
    expect(solicitud.familias[0]).toMatchObject({ ref: "draft-familia-1", lineaId: undefined, lineaRef: "draft-linea-1" });
  });
});
