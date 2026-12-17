import { fondoColor } from "../../utils/fondoColor.js";

/** Muestra chica de un color: foto (tela, chapa…) o el hex de siempre. */
export default function ColorMuestra({
  hex,
  urlImagen,
  nombre,
  width = 28,
  height = 18,
  radius = 4,
  className = "",
  style,
}) {
  return (
    <span
      className={className}
      role="img"
      aria-label={nombre ? `Color ${nombre}` : "Color"}
      title={nombre || hex || ""}
      style={{
        display: "inline-block",
        width,
        height,
        borderRadius: radius,
        border: "1px solid #ccc",
        verticalAlign: "middle",
        flexShrink: 0,
        ...fondoColor({ hex, urlImagen }),
        ...style,
      }}
    />
  );
}
