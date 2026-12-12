// Pantalla "Configuración" de Zapallo. Cada partida guarda una copia de la configuración
// con la que se cargó: cambiar algo acá no toca las partidas viejas.
import { useEffect, useMemo, useState } from "react";
import { ErrorApp } from "../../comun/servidor";
import { avisar, Campo, Cargando, mensajeDe, Numero } from "../../comun/ui";
import { gananciaDe } from "../calculo";
import * as datos from "../datos";
import type { ConfigZapallo, VersionConfigZapallo } from "../tipos";
import { limpiarConfigZapallo, validarConfigZapallo } from "../validar";

export function ConfiguracionZapallo() {
  const [guardada, setGuardada] = useState<VersionConfigZapallo | null>(null);
  const [form, setForm] = useState<ConfigZapallo | null>(null);
  const [erroresServidor, setErroresServidor] = useState<Record<string, string>>({});
  const [listo, setListo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cargar = () =>
    datos
      .configActual()
      .then((v) => {
        setGuardada(v);
        setForm({ ...v.config, gananciaPct: gananciaDe(v.config) });
      })
      .catch((e) => setError(mensajeDe(e)));
  useEffect(() => {
    cargar();
  }, []);
  const errores = useMemo(() => (form ? { ...validarConfigZapallo(limpiarConfigZapallo(form)), ...erroresServidor } : {}), [form, erroresServidor]);
  if (!form || !guardada) return <Cargando error={error} />;

  const hayCambios =
    JSON.stringify(limpiarConfigZapallo(form)) !== JSON.stringify(limpiarConfigZapallo({ ...guardada.config, gananciaPct: gananciaDe(guardada.config) }));
  const poner = (campo: keyof ConfigZapallo, v: string) => {
    setForm((f) => ({ ...f!, [campo]: v }));
    setErroresServidor({});
    setListo("");
  };
  const guardar = async () => {
    if (Object.keys(errores).length) {
      avisar("Revisá los campos marcados.");
      return;
    }
    setGuardando(true);
    try {
      await datos.guardarConfig(form, guardada.version);
      avisar("Configuración guardada");
      await cargar();
      setListo(`Guardado a las ${new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false })}`);
    } catch (e) {
      if (e instanceof ErrorApp) setErroresServidor(e.errores);
      avisar(mensajeDe(e));
    } finally {
      setGuardando(false);
    }
  };
  const campo = (k: keyof ConfigZapallo, label: string, pre: string | undefined, suf: string, ayuda?: string) => (
    <Campo label={label} ayuda={ayuda} error={errores[k]}>
      {(id) => <Numero id={id} value={form[k] ?? ""} onChange={(v) => poner(k, v)} pre={pre} suf={suf} invalido={!!errores[k]} />}
    </Campo>
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Configuración</h1>
          <p>Zapallo · versión vigente: {guardada.version}</p>
        </div>
        <div className="acciones">
          <button className="btn" disabled={!hayCambios || guardando} onClick={() => setForm({ ...guardada.config, gananciaPct: gananciaDe(guardada.config) })}>
            Descartar cambios
          </button>
          <button className="btn primary" disabled={!hayCambios || guardando} onClick={guardar}>
            {guardando ? "Guardando…" : hayCambios ? "Guardar" : "Guardado"}
          </button>
        </div>
      </div>
      {listo && (
        <div className="aviso ok mb" role="status">
          {listo}. Las partidas nuevas usan esta configuración.
        </div>
      )}
      <div className="grid g2">
        <div className="card" style={{ margin: 0 }}>
          <div className="card-head">
            <h2>Bolsa y descarte</h2>
          </div>
          <div className="grid">
            {campo("kgBolsa", "Kg por bolsa", undefined, "kg")}
            {campo("descartePct", "Descarte", undefined, "%", "Se suma al precio que pide el productor.")}
            {campo("manoObra", "Mano de obra", "$", "/bolsa")}
            {campo("costoBolsa", "Costo de la bolsa", "$", "/bolsa")}
            {campo("gananciaPct", "Tu ganancia", undefined, "% de la venta", "La usa la Calculadora para decirte cuánto podés pagar. Como en Lavadero.")}
          </div>
        </div>
        <div className="card" style={{ margin: 0 }}>
          <div className="card-head">
            <h2>Flete y trabajo por kilo</h2>
          </div>
          <div className="grid">
            {campo("precioFlete", "Precio del flete", "$", "/viaje")}
            {campo("kgViaje", "Kg del viaje", undefined, "kg", "Reparte el flete y da las bolsas de la partida.")}
            {campo("cargaKg", "Carga", "$", "/kg")}
            {campo("descargaKg", "Descarga", "$", "/kg")}
            {campo("juntadaKg", "Juntada", "$", "/kg", "Juntar el zapallo en el campo para subirlo al camión.")}
          </div>
        </div>
      </div>
      <p className="muted mt">Cada partida guarda la configuración con la que se cargó: si cambiás algo acá, las partidas viejas no cambian.</p>
    </>
  );
}
