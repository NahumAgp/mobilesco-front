import { useEffect, useMemo } from "react";

/** URLs temporales para ver archivos antes de subirlos: { clave: File } → { clave: "blob:..." }. */
export default function useUrlsDeArchivos(archivos = {}) {
  const urls = useMemo(
    () => Object.fromEntries(Object.entries(archivos).map(([clave, archivo]) => [clave, URL.createObjectURL(archivo)])),
    [archivos]
  );
  useEffect(() => () => Object.values(urls).forEach((url) => URL.revokeObjectURL(url)), [urls]);
  return urls;
}
