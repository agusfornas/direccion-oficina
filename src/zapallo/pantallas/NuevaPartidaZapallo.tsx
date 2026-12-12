// Pantalla "Nueva partida" de Zapallo: productor, fecha, precio que pide y tu precio de
// venta. El resultado se calcula en vivo con la configuración vigente.
import { useEffect, useMemo, useState } from "react";
import { CampoFecha } from "../../comun/CampoFecha";
import { ErrorApp } from "../../comun/servidor";
import { avisar, Campo, Cargando, ir, mensajeDe, Numero } from "../../comun/ui";
import { calcularZapallo, partidaZapalloVacia } from "../calculo";
import * as datos from "../datos";
import type { ConfigZapallo, EntradaZapallo } from "../tipos";
import { limpiarPartidaZapallo, validarPartidaZapallo } from "../validar";
import { ResultadoZapallo } from "./ResultadoZapallo";

export function NuevaPartidaZapallo() {
  const [cfg, setCfg] = useState<ConfigZapallo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<EntradaZapallo>(partidaZapalloVacia);
  const [intento, setIntento] = useState(false);
  const [erroresServidor, setErroresServidor] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    datos
      .configActual()
      .then((v) => {
        setCfg(v.config);
        // El descarte viene con el de Configuración; se cambia solo para esta partida.
        setForm((f) => (f.descartePct ? f : { ...f, descartePct: v.config.descartePct }));
      })
      .catch((e) => setError(mensajeDe(e)));
  }, []);

  const limpia = useMemo(() => limpiarPartidaZapallo(form), [form]);
  const errores = useMemo(() => validarPartidaZapallo(limpia), [limpia]);
  const marcados = intento ? { ...errores, ...erroresServidor } : erroresServidor;
  const resultado = useMemo(() => (cfg ? calcularZapallo(limpia, cfg) : null), [limpia, cfg]);
  if (!cfg || !resultado) return <Cargando error={error} />;

  const poner = (campo: keyof EntradaZapallo, v: string) => {
    setForm((f) => ({ ...f, [campo]: v }));
    setErroresServidor({});
  };
  const guardar = async () => {
    setIntento(true);
    if (Object.keys(errores).length) {
      avisar("Revisá los campos marcados.");
      return;
    }
    setGuardando(true);
    try {
      const p = await datos.crearPartida(form);
      avisar("Partida guardada");
      ir(`#z-historial-${p.id}`);
    } catch (e) {
      if (e instanceof ErrorApp) setErroresServidor(e.errores);
      avisar(mensajeDe(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Nueva partida</h1>
        </div>
        <div className="acciones">
          <button
            className="btn"
            onClick={() => {
              setForm({ ...partidaZapalloVacia(), descartePct: cfg.descartePct });
              setIntento(false);
            }}
          >
            Limpiar
          </button>
          <button className="btn primary" onClick={guardar} disabled={guardando}>
            {guardando ? "Guardando…" : "Guardar partida"}
          </button>
        </div>
      </div>
      <div className="card">
        <div className="card-head">
          <h2>Datos de la partida</h2>
        </div>
        <div className="grid g2">
          <Campo label="Productor" error={marcados.productor}>
            {(id) => (
              <input
                id={id}
                type="text"
                value={form.productor}
                onChange={(e) => poner("productor", e.target.value)}
                placeholder="Nombre del productor"
                className={marcados.productor ? "invalido" : ""}
              />
            )}
          </Campo>
          <Campo label="Fecha" error={marcados.fecha}>
            {(id) => <CampoFecha id={id} value={form.fecha} onChange={(v) => poner("fecha", v)} invalido={!!marcados.fecha} />}
          </Campo>
          <Campo label="Precio que pide el productor" error={marcados.precioPide}>
            {(id) => (
              <Numero id={id} value={form.precioPide} onChange={(v) => poner("precioPide", v)} pre="$" suf="/kg" invalido={!!marcados.precioPide} />
            )}
          </Campo>
          <Campo label="Descarte" ayuda={`Solo para esta partida. En Configuración: ${cfg.descartePct} %.`} error={marcados.descartePct}>
            {(id) => (
              <Numero id={id} value={form.descartePct ?? ""} onChange={(v) => poner("descartePct", v)} suf="%" invalido={!!marcados.descartePct} />
            )}
          </Campo>
          <Campo label="Tu precio de venta" ayuda="Por bolsa. Con esto se calcula la ganancia." error={marcados.precioVenta}>
            {(id) => (
              <Numero id={id} value={form.precioVenta} onChange={(v) => poner("precioVenta", v)} pre="$" suf="/bolsa" invalido={!!marcados.precioVenta} />
            )}
          </Campo>
        </div>
        <div className="mt">
          <Campo label="Notas">
            {(id) => <textarea id={id} value={form.notas} onChange={(e) => poner("notas", e.target.value)} placeholder="Opcional" />}
          </Campo>
        </div>
      </div>
      <ResultadoZapallo r={resultado} e={limpia} c={cfg} />
    </>
  );
}
