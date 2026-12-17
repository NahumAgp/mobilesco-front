import { useParams } from "react-router-dom";
import MaterialForm from "./MaterialForm.jsx";

export default function MaterialFormPage() {
  const { id } = useParams();
  return <MaterialForm materialId={id} />;
}
