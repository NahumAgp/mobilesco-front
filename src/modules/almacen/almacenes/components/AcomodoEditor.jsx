import { useState } from "react";
import {
  closestCenter, DndContext, DragOverlay, KeyboardSensor, MouseSensor, pointerWithin, TouchSensor,
  useDroppable, useSensor, useSensors,
} from "@dnd-kit/core";
import { rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { describirLugar } from "../utils/mapaAlmacen.js";
import { agregarZona, armarZonas, errorDeZonas, MAX_ZONA, moverAnaquel, moverZona, quitarZona, SIN_ACOMODAR } from "../utils/acomodo.js";

const nombreDe = (codigo) => describirLugar({ anaquel: codigo });
// Con el puntero manda la ficha que está debajo; si no hay, la pared. Con teclado, lo más cercano.
const detectar = (args) => {
  if (!args.pointerCoordinates) return closestCenter(args);
  const debajo = pointerWithin(args);
  const fichas = debajo.filter(({ id }) => !String(id).startsWith("zona:"));
  return fichas.length ? fichas : debajo;
};

function Ficha({ codigo, total }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver } = useSortable({ id: `anaquel:${codigo}`, data: { codigo } });
  const clases = ["acomodo-ficha", isDragging && "is-origen", isOver && !isDragging && "is-destino"].filter(Boolean).join(" ");
  return (
    <button
      type="button"
      ref={setNodeRef}
      className={clases}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      aria-label={`Mover ${nombreDe(codigo)}`}
    >
      <i className="bi bi-grip-vertical" aria-hidden="true" />
      <strong>{codigo}</strong>
      <span>{total}</span>
    </button>
  );
}

function Zona({ zona, codigos, totales, children }) {
  const { setNodeRef, isOver } = useDroppable({ id: `zona:${zona.id}`, data: { zonaId: zona.id } });
  return (
    <section className="acomodo-zona" aria-label={zona.nombre || "Sin acomodar"}>
      {children}
      <div ref={setNodeRef} className={`acomodo-fichas${isOver ? " is-destino" : ""}`}>
        <SortableContext items={codigos.map((codigo) => `anaquel:${codigo}`)} strategy={rectSortingStrategy}>
          {codigos.map((codigo) => <Ficha key={codigo} codigo={codigo} total={totales.get(codigo)} />)}
        </SortableContext>
        {codigos.length === 0 && <p>{zona.id === SIN_ACOMODAR ? "Todos los anaqueles están acomodados." : "Arrastra aquí los anaqueles de esta pared."}</p>}
      </div>
    </section>
  );
}

/** Acomoda los anaqueles por pared o pasillo. Nada se guarda hasta pulsar «Guardar acomodo». */
export default function AcomodoEditor({ acomodo, anaqueles, guardando, error, onGuardar, onCancelar }) {
  const [zonas, setZonas] = useState(() => {
    const inicial = armarZonas(acomodo, anaqueles.map((a) => a.codigo));
    return inicial.length === 1 ? agregarZona(inicial) : inicial;
  });
  const [activo, setActivo] = useState(null);
  const totales = new Map(anaqueles.map((a) => [a.codigo, a.total]));
  const aviso = errorDeZonas(zonas);
  const sensores = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    // En celular se mantiene pulsado un momento, para poder desplazar la pantalla sin mover nada.
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const zonaDe = (over) => over?.data.current?.zonaId || zonas.find((z) => z.anaqueles.includes(over?.data.current?.codigo))?.id;
  const nombreZona = (id) => zonas.find((z) => z.id === id)?.nombre || "Sin acomodar";
  const soltar = ({ active, over }) => {
    setActivo(null);
    const destino = zonaDe(over);
    if (destino) setZonas((actuales) => moverAnaquel(actuales, active.data.current.codigo, destino, over.data.current.codigo));
  };
  const anuncios = {
    onDragStart: ({ active }) => `Tomaste ${nombreDe(active.data.current.codigo)}.`,
    onDragOver: ({ over }) => (over ? `Sobre ${nombreZona(zonaDe(over))}.` : "Fuera de las paredes."),
    onDragEnd: ({ active, over }) => `${nombreDe(active.data.current.codigo)} quedó en ${over ? nombreZona(zonaDe(over)) : "su lugar"}.`,
    onDragCancel: () => "Movimiento cancelado.",
  };

  return (
    <div className="acomodo">
      <div className="acomodo-barra">
        <p>Arrastra cada anaquel a su pared o pasillo, en el orden en que lo ves de frente. En celular, mantenlo pulsado para moverlo.</p>
        <button type="button" className="btn btn-outline-secondary" disabled={guardando} onClick={onCancelar}>Cancelar</button>
        <button type="button" className="btn btn-primary" disabled={guardando || Boolean(aviso)} onClick={() => onGuardar(zonas)}>
          {guardando ? "Guardando..." : "Guardar acomodo"}
        </button>
      </div>
      {(aviso || error) && <div className="alert alert-danger" role="alert">{aviso || error}</div>}

      <DndContext
        sensors={sensores}
        collisionDetection={detectar}
        accessibility={{
          announcements: anuncios,
          screenReaderInstructions: { draggable: "Pulsa espacio para tomar el anaquel, muévelo con las flechas y pulsa espacio para soltarlo. Escape cancela." },
        }}
        onDragStart={({ active }) => setActivo(active.data.current.codigo)}
        onDragEnd={soltar}
        onDragCancel={() => setActivo(null)}
      >
        {zonas.map((zona, index) => (
          <Zona key={zona.id} zona={zona} codigos={zona.anaqueles.filter((codigo) => totales.has(codigo))} totales={totales}>
            {zona.id === SIN_ACOMODAR ? (
              <div className="acomodo-titulo">
                <button type="button" className="btn btn-sm btn-outline-primary" disabled={guardando} onClick={() => setZonas(agregarZona(zonas))}>
                  <i className="bi bi-plus-lg me-1" aria-hidden="true" />Agregar pared o pasillo
                </button>
                <h2>Sin acomodar</h2>
              </div>
            ) : (
              <div className="acomodo-titulo">
                <input
                  className="form-control form-control-sm"
                  aria-label={`Nombre de la pared ${index + 1}`}
                  maxLength={MAX_ZONA}
                  value={zona.nombre}
                  onChange={(e) => setZonas(zonas.map((z) => (z.id === zona.id ? { ...z, nombre: e.target.value } : z)))}
                />
                <div className="btn-group btn-group-sm">
                  <button type="button" className="btn btn-outline-secondary" aria-label={`Subir ${zona.nombre}`} title="Subir" disabled={index === 0} onClick={() => setZonas(moverZona(zonas, zona.id, -1))}>
                    <i className="bi bi-arrow-up" aria-hidden="true" />
                  </button>
                  <button type="button" className="btn btn-outline-secondary" aria-label={`Bajar ${zona.nombre}`} title="Bajar" disabled={index === zonas.length - 2} onClick={() => setZonas(moverZona(zonas, zona.id, 1))}>
                    <i className="bi bi-arrow-down" aria-hidden="true" />
                  </button>
                  <button type="button" className="btn btn-outline-danger" aria-label={`Quitar ${zona.nombre}`} title="Quitar; sus anaqueles pasan a Sin acomodar" onClick={() => setZonas(quitarZona(zonas, zona.id))}>
                    <i className="bi bi-x-lg" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </Zona>
        ))}
        <DragOverlay>
          {activo && (
            <div className="acomodo-ficha is-flotando">
              <i className="bi bi-grip-vertical" aria-hidden="true" /><strong>{activo}</strong><span>{totales.get(activo)}</span>
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
