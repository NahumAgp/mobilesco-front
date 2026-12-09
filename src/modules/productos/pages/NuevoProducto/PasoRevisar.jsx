const contarPor = (combinaciones, campo) => {
  const conteo = new Map();
  combinaciones.forEach((combinacion) => {
    const nombre = combinacion[campo].nombre;
    conteo.set(nombre, (conteo.get(nombre) || 0) + 1);
  });
  return [...conteo.entries()];
};

export default function PasoRevisar({ modeloNombre, rutaModelo, esModeloNuevo, aCrear, catalogosNuevos, totalImagenes = 0 }) {
  return (
    <div>
      <h4 className="mb-1">Revisa y crea</h4>
      <p className="text-muted mb-4">Todo se guarda junto: si algo falla, no se guarda nada.</p>

      <dl className="row mb-4">
        <dt className="col-sm-3">Modelo</dt>
        <dd className="col-sm-9">
          {modeloNombre}
          {esModeloNuevo && <span className="badge text-bg-warning ms-2">nuevo</span>}
        </dd>
        <dt className="col-sm-3">Clasificación</dt>
        <dd className="col-sm-9">{rutaModelo || "-"}</dd>
        <dt className="col-sm-3">Productos</dt>
        <dd className="col-sm-9">
          <strong>{aCrear.length}</strong>
          <div className="small text-muted">
            {contarPor(aCrear, "categoria").map(([nombre, total]) => `${nombre}: ${total}`).join(" · ")}
          </div>
        </dd>
        <dt className="col-sm-3">Imágenes</dt>
        <dd className="col-sm-9">{totalImagenes > 0 ? `${totalImagenes} por subir` : "Ninguna (puedes cargarlas después)"}</dd>
        {catalogosNuevos.length > 0 && (
          <>
            <dt className="col-sm-3">También se crean</dt>
            <dd className="col-sm-9">{catalogosNuevos.join(", ")}</dd>
          </>
        )}
      </dl>

      <div className="alert alert-info mb-0">
        <i className="bi bi-signpost-2 me-2"></i>
        Al terminar irás a la ficha del modelo. Ahí capturas medidas, insumos y operaciones,
        y verás cuántos productos ya están listos para cotizar.
      </div>
    </div>
  );
}
