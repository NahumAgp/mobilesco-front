import CatalogRowActions from "../../../components/ui/CatalogRowActions";
import CatalogStatusBadge from "../../../components/ui/CatalogStatusBadge";
import { fondoColor, urlFotoColor } from "../../../utils/fondoColor.js";

const MAX_MINIATURAS = 3;

/** Colores como tarjetas: la muestra grande (foto o hex) y, abajo, cómo se ve en cada material con foto. */
export default function ColorGrid({ data = [], onEditar, onCambiarEstado }) {
  if (!data.length) {
    return (
      <div className="colores-grid-vacio">
        <i className="bi bi-palette" aria-hidden="true"></i>
        <strong>No hay colores</strong>
        <span>Ajusta la búsqueda o crea un nuevo color.</span>
      </div>
    );
  }

  return (
    <ul className="colores-grid" aria-label="Colores">
      {data.map((color) => {
        const fotos = (color.materiales || []).filter((item) => item.urlImagen);
        const extra = fotos.length - MAX_MINIATURAS;
        return (
          <li key={color.id} className={`colores-tarjeta${color.activo ? "" : " is-inactivo"}`}>
            <button
              type="button"
              className="colores-tarjeta-muestra"
              style={fondoColor(color)}
              onClick={() => onEditar(color)}
              aria-label={`Abrir ${color.nombre}`}
            >
              {fotos.length > 0 && (
                <span className="colores-tarjeta-mats">
                  {fotos.slice(0, MAX_MINIATURAS).map((foto) => (
                    <img
                      key={foto.materialId}
                      src={urlFotoColor(foto.urlImagen)}
                      alt=""
                      title={foto.materialNombre}
                      loading="lazy"
                    />
                  ))}
                  {extra > 0 && <span className="colores-tarjeta-mas">+{extra}</span>}
                </span>
              )}
            </button>
            <div className="colores-tarjeta-cuerpo">
              <div className="d-flex align-items-start justify-content-between gap-2">
                <div className="min-w-0">
                  <div className="colores-tarjeta-nombre" title={color.nombre}>{color.nombre}</div>
                  <div className="colores-tarjeta-meta">
                    <span className="colores-tarjeta-codigo">{color.codigo || "—"}</span>
                    <span>{color.hex || ""}</span>
                  </div>
                </div>
                <CatalogStatusBadge active={color.activo} />
              </div>
              <div className="colores-tarjeta-chips">
                {color.urlImagen && (
                  <span className="colores-tarjeta-chip"><i className="bi bi-image" aria-hidden="true"></i>Foto general</span>
                )}
                {fotos.length > 0 ? (
                  <span
                    className="colores-tarjeta-chip"
                    title={fotos.map((foto) => foto.materialNombre).join(", ")}
                  >
                    <i className="bi bi-layers" aria-hidden="true"></i>
                    {fotos.length} {fotos.length === 1 ? "material" : "materiales"} con foto
                  </span>
                ) : (
                  !color.urlImagen && <span className="colores-tarjeta-chip is-suave">Solo color</span>
                )}
              </div>
              <div className="colores-tarjeta-acciones" onClick={(e) => e.stopPropagation()}>
                <CatalogRowActions
                  item={color}
                  active={color.activo}
                  onEdit={onEditar}
                  onToggle={onCambiarEstado}
                />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
