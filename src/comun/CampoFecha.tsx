// Campo de fecha que se ve siempre como 04/12/2026, en cualquier teléfono.
// El iPhone muestra el selector nativo con el formato de la región del teléfono ("dic 4, 2026"),
// y eso no se puede cambiar. Por eso se muestra el texto armado por la app y, encima, invisible,
// el selector nativo: al tocar se abre la ruedita de siempre (04/12/2026).
import { fechaCorta } from "./fechas";

export function CampoFecha({
  id,
  value,
  onChange,
  vacio = "Elegí la fecha",
  invalido,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  vacio?: string;
  invalido?: boolean;
}) {
  return (
    <div className={`campo-fecha ${invalido ? "invalido" : ""}`}>
      <span className={value ? "" : "vacia"} aria-hidden="true">
        {value ? fechaCorta(value) : vacio}
      </span>
      <input id={id} type="date" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
