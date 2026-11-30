import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { TabuladorFleteForm } from "../components/TabuladorFleteForm.jsx";
import "./cotizaciones.css";
import "./tabulador-flete.css";

/** Página del tabulador (se conserva para enlaces guardados; desde el sistema se abre como ventana emergente). */
export default function TabuladorFlete() {
  const navigate = useNavigate();
  return <div className="cot-page cot-tabulador-page">
    <header className="cot-header"><div>
      <button className="cot-back" onClick={() => navigate("/cotizaciones")}><ArrowLeft size={18} /> Cotizaciones</button>
      <h1>Tabulador de flete</h1>
      <p>Captura el precio fijo para cada límite de distancia. El primer rango va de 0 km al primer límite; los siguientes comienzan justo después del límite anterior.</p>
    </div></header>
    <div className="cot-card cot-tabulador-card"><TabuladorFleteForm /></div>
  </div>;
}
