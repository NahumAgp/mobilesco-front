import CatalogRowActions from "../../../components/ui/CatalogRowActions";
import CatalogStatusBadge from "../../../components/ui/CatalogStatusBadge";
import CatalogTable, { CatalogEmptyState } from "../../../components/ui/CatalogTable.jsx";
import ColorMuestra from "../../../components/ui/ColorMuestra.jsx";

export default function ColorTable({ data, onEditar, onCambiarEstado }) {
  return (
    <CatalogTable className="colores-table-card" scrollClassName="colores-table-scroll">
        <table className="table table-hover align-middle mb-0">
          <thead className="table-light catalog-table-head colores-table-head">
            <tr>
              <th>ID</th>
              <th>Código</th>
              <th>Nombre</th>
              <th>Descripción</th>
              <th>Hex</th>
              <th>Muestra</th>
              <th>Fotos por material</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {data && data.length > 0 ? (
              data.map((color) => (
                <tr
                  key={color.id}
                  className="catalog-table-row colores-table-row"
                  onClick={() => onEditar(color)}
                  role="button"
                >
                  <td>{color.id}</td>
                  <td>
                    <span className="badge text-bg-light border catalog-code-badge colores-code-badge">{color.codigo || "-"}</span>
                  </td>
                  <td>{color.nombre || "-"}</td>
                  <td className="text-truncate" style={{ maxWidth: 220 }}>
                    {color.descripcion || "-"}
                  </td>
                  <td>{color.urlImagen ? <span className="text-muted">Foto</span> : color.hex || "-"}</td>
                  <td>
                    <ColorMuestra
                      hex={color.hex}
                      urlImagen={color.urlImagen}
                      nombre={color.nombre}
                      width={color.urlImagen ? 36 : 28}
                      height={color.urlImagen ? 24 : 18}
                    />
                  </td>
                  <td className="small text-muted">
                    {(color.imagenesPorMaterial || []).map((foto) => foto.materialNombre).join(", ") || "-"}
                  </td>
                  <td>
                    <CatalogStatusBadge active={color.activo} />
                  </td>
                  <td className="catalog-actions colores-actions">
                    <CatalogRowActions
                      item={color}
                      active={color.activo}
                      onEdit={onEditar}
                      onToggle={onCambiarEstado}
                    />
                  </td>
                </tr>
              ))
            ) : (
              <CatalogEmptyState
                colSpan={9}
                icon="bi-palette"
                title="No hay colores registrados"
                description="Ajusta la búsqueda o crea un nuevo color."
              />
            )}
          </tbody>
        </table>
    </CatalogTable>
  );
}
