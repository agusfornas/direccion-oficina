// Detalle de una partida de Zapallo guardada: muestra el resultado con la configuración
// con la que se calculó (aunque después cambien los precios) y permite eliminarla.
import { fechaCorta } from "../../comun/fechas";
import { BotonEliminar, Cargando, ir, avisar, useCarga } from "../../comun/ui";
import * as datos from "../datos";
import { ResultadoZapallo } from "./ResultadoZapallo";

export function DetallePartidaZapallo({ id }: { id: number }) {
  // Se envuelve para distinguir "cargando" (sin respuesta) de "no existe" (respuesta vacía).
  const { datos: res, error } = useCarga(async () => ({ p: await datos.partida(id) }), [id]);
  if (!res) return <Cargando error={error} />;
  const p = res.p;
  if (!p)
    return (
      <div className="vacio">
        La partida no existe. <a href="#z-historial">Volver al historial</a>
      </div>
    );
  return (
    <>
      <div className="page-head">
        <div>
          <a href="#z-historial" className="btn sm ghost" style={{ marginLeft: -10 }}>
            ← Historial
          </a>
          <h1>{p.input.productor}</h1>
          <p>
            Partida {String(p.numero).padStart(4, "0")} · {fechaCorta(p.input.fecha)} · configuración v{p.configVersion}
          </p>
        </div>
        <div className="acciones">
          <BotonEliminar
            onEliminar={async () => {
              await datos.eliminarPartida(p.id, p.rev);
              avisar("Partida eliminada");
              ir("#z-historial");
            }}
          />
        </div>
      </div>
      {p.input.notas && <div className="aviso info mb">{p.input.notas}</div>}
      <ResultadoZapallo r={p.resultado} e={p.input} c={p.config} />
    </>
  );
}
