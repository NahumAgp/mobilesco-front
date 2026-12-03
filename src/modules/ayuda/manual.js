// El manual vive en contenido/*.md: cada archivo es un capítulo y cada "## " un tema.
// De esos mismos archivos sale el PDF (tools/build_system_docs.py en el repositorio raíz).
const archivos = import.meta.glob("./contenido/*.md", { query: "?raw", import: "default", eager: true });
const imagenes = import.meta.glob("./contenido/imagenes/*.webp", { query: "?url", import: "default", eager: true });

export const normalizar = (texto) => texto
  .normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export const crearSlug = (texto) => normalizar(texto).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const urlImagen = (ruta) => imagenes[`./contenido/${ruta}`];

function leerMeta(bloque) {
  const comentario = bloque.match(/<!--(.*?)-->/s)?.[1] || "";
  return Object.fromEntries(comentario.split("|").map((par) => {
    const corte = par.indexOf(":");
    return [par.slice(0, corte).trim(), par.slice(corte + 1).trim()];
  }));
}

export function leerCapitulo(markdown) {
  const [cabecera, ...bloques] = markdown.replace(/\r\n/g, "\n").split(/^## /m);
  const [titulo, ...intro] = cabecera.trim().split("\n");
  const nombre = titulo.replace(/^# /, "");
  return {
    titulo: nombre,
    slug: crearSlug(nombre),
    descripcion: intro.join(" ").trim(),
    temas: bloques.map((bloque) => {
      const salto = bloque.indexOf("\n");
      const tituloTema = bloque.slice(0, salto).trim();
      const meta = leerMeta(bloque);
      const cuerpo = bloque.slice(salto).replace(/<!--.*?-->/s, "").trim();
      return {
        titulo: tituloTema,
        slug: crearSlug(tituloTema),
        capitulo: nombre,
        ruta: meta.ruta || "",
        permisos: meta.permiso ? meta.permiso.split(",").map((permiso) => permiso.trim()) : [],
        icono: meta.icono || "bi-file-text",
        cuerpo,
        indice: normalizar(`${tituloTema} ${cuerpo}`)
      };
    })
  };
}

export const capitulos = Object.keys(archivos).sort().map((ruta) => leerCapitulo(archivos[ruta]));
export const temas = capitulos.flatMap((capitulo) => capitulo.temas);

export function buscarTemas(lista, consulta) {
  const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
  const enTitulo = (tema) => palabras.every((palabra) => normalizar(tema.titulo).includes(palabra));
  return lista
    .filter((tema) => palabras.every((palabra) => tema.indice.includes(palabra)))
    .sort((a, b) => Number(enTitulo(b)) - Number(enTitulo(a)));
}
