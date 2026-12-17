import { useParams } from "react-router-dom";
import ColorForm from "./ColorForm.jsx";
import "./ColorPage.css";

export default function ColorFormPage() {
  const { id } = useParams();
  return <ColorForm colorId={id} />;
}
