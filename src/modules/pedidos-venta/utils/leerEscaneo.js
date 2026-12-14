/*
 * Prepara el escaneo de una hoja membretada (foto, imagen o PDF) como JPG vertical
 * de unos 200 puntos por pulgada: suficiente para acomodar campos y ligero para guardar.
 */
const ANCHO = 1700;
const ALTO = 2400;

async function paginaPdf(archivo) {
  const [pdfjs, { default: Trabajador }] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?worker")]);
  const trabajador = new Trabajador();
  pdfjs.GlobalWorkerOptions.workerPort = trabajador;
  const tarea = pdfjs.getDocument({ data: await archivo.arrayBuffer() });
  try {
    const pagina = await (await tarea.promise).getPage(1);
    const base = pagina.getViewport({ scale: 1 });
    const viewport = pagina.getViewport({ scale: ANCHO / Math.min(base.width, base.height) });
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(viewport.width);
    lienzo.height = Math.round(viewport.height);
    await pagina.render({ canvasContext: lienzo.getContext("2d"), viewport }).promise;
    return lienzo;
  } finally {
    await tarea.destroy();
    trabajador.terminate();
    pdfjs.GlobalWorkerOptions.workerPort = null;
  }
}

export async function leerEscaneo(archivo) {
  const esPdf = archivo.type === "application/pdf" || /\.pdf$/i.test(archivo.name);
  let origen;
  try { origen = esPdf ? await paginaPdf(archivo) : await createImageBitmap(archivo); }
  catch { throw new Error("No se pudo leer el archivo. Usa una imagen JPG o PNG, o un PDF."); }
  const acostada = origen.width > origen.height;
  const [w, h] = acostada ? [origen.height, origen.width] : [origen.width, origen.height];
  const escala = Math.min(1, ANCHO / w, ALTO / h);
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(w * escala);
  lienzo.height = Math.round(h * escala);
  const ctx = lienzo.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  if (acostada) { ctx.translate(lienzo.width, 0); ctx.rotate(Math.PI / 2); }
  ctx.scale(escala, escala);
  ctx.drawImage(origen, 0, 0);
  origen.close?.();
  const blob = await new Promise((listo) => { lienzo.toBlob(listo, "image/jpeg", 0.85); });
  if (!blob) throw new Error("No se pudo preparar el escaneo.");
  return new File([blob], "escaneo.jpg", { type: "image/jpeg" });
}

/** Como data URL, para que también salga en el marco de impresión. */
export const aDataUrl = (blob) => new Promise((listo, error) => {
  const lector = new FileReader();
  lector.onload = () => listo(lector.result);
  lector.onerror = () => error(new Error("No se pudo leer el escaneo."));
  lector.readAsDataURL(blob);
});
