// Resultado de una partida de Zapallo: ganancia, costo de la bolsa terminada (con el
// desglose) y bolsas del viaje. Se usa en Nueva partida (en vivo) y en el detalle.
import { Kpi } from "../../comun/ui";
import { numero, numeroFijo, plata } from "../../comun/numeros";
import type { ConfigZapallo, EntradaZapallo, ResultadoZapallo } from "../tipos";

export function ResultadoZapallo({
  r,
  e,
  c,
}: {
  r: ResultadoZapallo;
  e: EntradaZapallo;
  c: ConfigZapallo;
}) {
  const kg = numeroFijo(r.kgBolsa, 0);
  const ganancia = r.gananciaBolsa === null ? null : Number(r.gananciaBolsa);
  const filas: [string, string, string][] = [
    [
      "Zapallo",
      `${plata(e.precioPide || "0")} + ${numeroFijo(r.descartePct ?? c.descartePct ?? "0", 1).replace(/,0$/, "")} % de descarte = ${plata(r.precioConDescarte)} × ${kg} kg`,
      r.zapalloBolsa,
    ],
    ["Mano de obra", "por bolsa", r.manoObra],
    ["Bolsa", "por bolsa", r.costoBolsa],
    [
      "Flete",
      `${plata(c.precioFlete, 0)} ÷ ${numero(c.kgViaje, 0)} kg × ${kg} kg`,
      r.flete,
    ],
    ["Carga", `${plata(c.cargaKg)} × ${kg} kg`, r.carga],
    ["Descarga", `${plata(c.descargaKg)} × ${kg} kg`, r.descarga],
    ["Juntada", `${plata(c.juntadaKg)} × ${kg} kg`, r.juntada],
  ];
  return (
    <div className="mt">
      <div className="precios">
        <div className="precio-card">
          <div className="t">Costo de la bolsa terminada</div>
          <div className="v">
            {plata(r.costoTotal)} <small>/ bolsa</small>
          </div>
          <div className="d">Bolsa de {kg} kg, con todos los gastos.</div>
        </div>
        <div className="precio-card blue">
          <div className="t">Ganancia por bolsa</div>
          {ganancia === null ? (
            <>
              <div className="v">—</div>
              <div className="d">Cargá tu precio de venta para verla.</div>
            </>
          ) : (
            <>
              <div className="v">
                {plata(r.gananciaBolsa)} <small>/ bolsa</small>
              </div>
              <div className="d">
                {ganancia < 0
                  ? "Vendés por debajo del costo."
                  : `Vendiendo a ${plata(e.precioVenta, 0)} la bolsa.`}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="kpis tres dos-movil mt">
        <Kpi
          t="Bolsas del viaje"
          v={numero(r.bolsas, 0)}
          s={`${numero(c.kgViaje, 0)} kg ÷ ${kg} kg`}
        />
        <Kpi
          t="Ganancia del viaje"
          v={r.gananciaTotal === null ? "—" : plata(r.gananciaTotal, 0)}
          s="Ganancia por bolsa × bolsas"
          accent
        />
        <Kpi t="Gastos por bolsa" v={plata(r.gastos, 0)} s="Sin el zapallo" />
      </div>

      <div className="card mt">
        <details>
          <summary>Cómo se arma el costo</summary>
          <div className="tabla-wrap mt">
            <table className="envuelve gastos-tabla">
              <colgroup>
                <col style={{ width: "62%" }} />
                <col style={{ width: "38%" }} />
              </colgroup>
              <tbody>
                {filas.map(([n, cuenta, v]) => (
                  <tr key={n}>
                    <td>
                      {n}
                      <span className="mut">{cuenta}</span>
                    </td>
                    <td className="r">{plata(v)}</td>
                  </tr>
                ))}
                <tr className="tot">
                  <td>Costo de la bolsa</td>
                  <td className="r">{plata(r.costoTotal)}</td>
                </tr>
                {ganancia !== null && (
                  <tr>
                    <td>
                      Tu precio de venta − costo
                      <span className="mut">{`${plata(e.precioVenta)} − ${plata(r.costoTotal)}`}</span>
                    </td>
                    <td className={`r ${ganancia < 0 ? "neg" : "pos"}`}>
                      {plata(r.gananciaBolsa)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </div>
  );
}
