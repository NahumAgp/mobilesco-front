import { NavLink } from "react-router-dom";
import { getUser, hasPermission } from "../../auth/services/authService";
import "../pages/trabajoArea.css";

export default function ProduccionTabs() {
  if (!hasPermission(getUser(), "VIEW_PRODUCTION_ORDERS")) return null;
  return (
    <nav className="produccion-tabs" aria-label="Órdenes de producción">
      <NavLink end to="/ordenes-produccion">Órdenes</NavLink>
      <NavLink to="/ordenes-produccion/avances">Avances</NavLink>
    </nav>
  );
}
