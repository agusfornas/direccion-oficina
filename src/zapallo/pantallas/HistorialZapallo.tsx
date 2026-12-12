// Pantalla "Historial" de Zapallo: lista de partidas.
import { fechaCorta } from "../../comun/fechas";
import { plata } from "../../comun/numeros";
import { Cargando, FilaLink, useCarga } from "../../comun/ui";
import * as datos from "../datos";

export function HistorialZapallo() {
  const { datos: lista, error } = useCarga(datos.partidas, []);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Historial</h1>
          <p>Zapallo</p>
        </div>
        <div className="acciones">
          <a className="btn primary" href="#z-nueva">
            Nueva partida
          </a>
        </div>
      </div>
      <div className="card">
        <div className="card-head">
          <h2>Partidas</h2>
          <span className="sub">{lista ? `${lista.length} partida${lista.length === 1 ? "" : "s"}` : ""}</span>
        </div>
        {!lista ? (
          <Cargando error={error} />
        ) : lista.length === 0 ? (
          <div className="vacio">
            Todavía no hay partidas. <a href="#z-nueva">Cargar una</a>
          </div>
        ) : (
          <div className="tabla-wrap">
            <table className="lista-partidas">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Productor</th>
                  <th className="r">Costo bolsa</th>
                  <th className="r">Ganancia bolsa</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((p) => (
                  <FilaLink key={p.id} hash={`#z-historial-${p.id}`} etiqueta={`Partida de ${p.input.productor} del ${fechaCorta(p.input.fecha)}`}>
                    <td>{fechaCorta(p.input.fecha)}</td>
                    <td className="nombre">{p.input.productor}</td>
                    <td className="r">{plata(p.resultado.costoTotal, 0)}</td>
                    <td className={`r ${Number(p.resultado.gananciaBolsa ?? 0) < 0 ? "neg" : ""}`}>
                      {p.resultado.gananciaBolsa === null ? "—" : plata(p.resultado.gananciaBolsa, 0)}
                    </td>
                  </FilaLink>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
