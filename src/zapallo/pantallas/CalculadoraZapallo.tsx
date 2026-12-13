// Calculadora de Zapallo (12/12/2026). Arriba "Datos de la cuenta" compartidos: kg por bolsa,
// descarte, precio de venta por bolsa (13/12/2026; no está en Configuración, arranca vacío) y flete (vienen de Configuración; se pueden cambiar solo para simular). Herramientas:
//   #z-calculadora-evaluacion Evaluación de partida: con el precio que pide y los kg de descarte
//                             reales, cuánto podés pagar por kg mirando la partida entera
//   #z-calculadora-maximo     Precio máximo al productor: cuánto podés pagar por kg según tu
//                             precio de venta, tus costos y tu ganancia (% de la venta)
import { useEffect, useMemo, useState } from "react";
import { IconoBilletera, IconoDatos, IconoDescarte } from "../../comun/IconosCalculadora";
import { leerEscrito, numeroFijo, numeroOCero, plata, type Decimal } from "../../comun/numeros";
import { Campo, Cargando, mensajeDe, Numero, useHash } from "../../comun/ui";
import { calcularZapallo, cuantoPuedoPagar, evaluarPartida, gananciaDe } from "../calculo";
import * as datos from "../datos";
import type { ConfigZapallo } from "../tipos";

export function CalculadoraZapallo() {
  const [config, setConfig] = useState<ConfigZapallo | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Datos compartidos. null = el de Configuración.
  const [kgBolsa, setKgBolsa] = useState<string | null>(null);
  const [descarte, setDescarte] = useState<string | null>(null);
  const [flete, setFlete] = useState<string | null>(null);
  const [kgViaje, setKgViaje] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [venta, setVenta] = useState("");
  // Precio máximo al productor (la ganancia la usa también Evaluación de partida)
  const [ganancia, setGanancia] = useState<string | null>(null);
  // Evaluación de partida
  const [pide, setPide] = useState("");
  const [descKg, setDescKg] = useState("");
  const hash = useHash();
  const resto = hash.replace(/^#\/?z-calculadora-?/, "");
  const sub = resto === "evaluacion" || resto === "maximo" ? resto : "";

  useEffect(() => {
    datos
      .configActual()
      .then((v) => setConfig(v.config))
      .catch((e) => setError(mensajeDe(e)));
  }, []);

  const kgUsado = kgBolsa ?? config?.kgBolsa ?? "";
  const descUsado = descarte ?? config?.descartePct ?? "";
  const fleteUsado = flete ?? config?.precioFlete ?? "";
  const kgViajeUsado = kgViaje ?? config?.kgViaje ?? "";
  const ganUsada = ganancia ?? (config ? gananciaDe(config) : "");
  // La configuración con los datos de la cuenta (solo para la calculadora).
  const cfg = useMemo(() => {
    if (!config) return null;
    const n = (t: string, original: string) => leerEscrito(t)?.toString() ?? original;
    return {
      ...config,
      kgBolsa: n(kgUsado, config.kgBolsa),
      precioFlete: n(fleteUsado, config.precioFlete),
      kgViaje: n(kgViajeUsado, config.kgViaje),
    };
  }, [config, kgUsado, fleteUsado, kgViajeUsado]);
  const maximo = useMemo(() => (cfg ? cuantoPuedoPagar(cfg, venta, descUsado, ganUsada, "") : null), [cfg, venta, descUsado, ganUsada]);
  const evaluacion = useMemo(() => (cfg ? evaluarPartida(cfg, pide, descKg, venta, ganUsada) : null), [cfg, pide, descKg, venta, ganUsada]);
  if (!config || !cfg) return <Cargando error={error} />;

  const $ = (v: Decimal | string | number, dec = 2) => plata(v.toString(), dec);
  const num = (t: string, dec = 1) => numeroFijo(leerEscrito(t)?.toString() ?? "0", dec).replace(/,0+$/, "");
  const ventaNum = leerEscrito(venta);
  const resumen =
    `${num(kgUsado)} kg por bolsa · ${num(descUsado)} % descarte · ` +
    (ventaNum?.gt(0) ? `Venta ${plata(ventaNum.toString(), 0)} por bolsa · ` : "") +
    `Flete ${plata(cfg.precioFlete, 0)}`;
  const faltaVenta = (
    <div className="aviso info">
      {"Cargá el precio de venta por bolsa en "}
      <a href="#z-calculadora" onClick={() => setEditando(true)}>
        Datos de la cuenta
      </a>
      .
    </div>
  );
  const descKgNum = leerEscrito(descKg);
  const ingresadosNum = leerEscrito(kgViajeUsado);
  const errorDescKg =
    descKg.trim() === ""
      ? undefined
      : descKgNum === null || descKgNum.lt(0)
        ? "Kilos inválidos."
        : ingresadosNum && descKgNum.gt(ingresadosNum)
          ? `No puede ser más que los ${num(kgViajeUsado, 0)} kg ingresados.`
          : undefined;
  const campos = (
    <div className="grid g2 mt">
      <Campo label="Kg por bolsa">{(id) => <Numero id={id} value={kgUsado} onChange={setKgBolsa} suf="kg" />}</Campo>
      <Campo label="Descarte">{(id) => <Numero id={id} value={descUsado} onChange={setDescarte} suf="%" />}</Campo>
      <Campo label="Precio de venta por bolsa">{(id) => <Numero id={id} value={venta} onChange={setVenta} pre="$" suf="/bolsa" placeholder="0" />}</Campo>
      <Campo label="Flete del viaje">{(id) => <Numero id={id} value={fleteUsado} onChange={setFlete} pre="$" suf="/viaje" />}</Campo>
      <Campo label="Kg del viaje" ayuda="Kilos que ingresan por viaje.">
        {(id) => <Numero id={id} value={kgViajeUsado} onChange={setKgViaje} suf="kg" />}
      </Campo>
    </div>
  );

  if (sub === "")
    return (
      <>
        <div className="page-head">
          <div>
            <h1>Calculadora</h1>
          </div>
        </div>
        <div className="calc-datos">
          <div className="calc-datos-head">
            <IconoDatos />
            <h2>Datos de la cuenta</h2>
            <span className="calc-compartidos">Compartidos</span>
          </div>
          <p className="calc-datos-resumen">{resumen}</p>
          <p className="calc-datos-nota">Valores de Configuración. Podés editarlos para tus simulaciones: Configuración no cambia.</p>
          {editando ? (
            <>
              {campos}
              <button type="button" className="btn primary mt" onClick={() => setEditando(false)}>
                Listo
              </button>
            </>
          ) : (
            <button type="button" className="btn calc-editar" onClick={() => setEditando(true)}>
              Editar datos
            </button>
          )}
        </div>
        <div className="inicio-cap calc-cap">Herramientas</div>
        <div className="calc-herramientas">
          <a className="calc-herramienta" href="#z-calculadora-evaluacion">
            <IconoDescarte />
            <span className="tx">
              <span className="t">Evaluación de partida</span>
              <span className="d">Ingresás el precio solicitado y los kilos de descarte para calcular cuánto podés pagar.</span>
            </span>
            <span className="ch" aria-hidden="true">
              ›
            </span>
          </a>
          <a className="calc-herramienta" href="#z-calculadora-maximo">
            <IconoBilletera />
            <span className="tx">
              <span className="t">Precio máximo al productor</span>
              <span className="d">Cuánto podés pagar según ventas y costos.</span>
            </span>
            <span className="ch" aria-hidden="true">
              ›
            </span>
          </a>
        </div>
      </>
    );

  return (
    <>
      <div className="page-head">
        <div>
          <a href="#z-calculadora" className="btn sm ghost" style={{ marginLeft: -10 }}>
            ← Calculadora
          </a>
          <h1>{sub === "evaluacion" ? "Evaluación de partida" : "Precio máximo al productor"}</h1>
          <p>
            {resumen} · <a href="#z-calculadora">Cambiar datos</a>
          </p>
        </div>
      </div>

      {sub === "evaluacion" && (
        <>
          <div className="card">
            <div className="grid g2">
              <Campo label="Precio solicitado" ayuda="Lo que pide el productor por kg.">
                {(id) => <Numero id={id} value={pide} onChange={setPide} pre="$" suf="/kg" placeholder="0" />}
              </Campo>
              <Campo label="Kilos de descarte" ayuda={`De ${num(kgViajeUsado, 0)} kg ingresados.`} error={errorDescKg}>
                {(id) => <Numero id={id} value={descKg} onChange={setDescKg} suf="kg" placeholder="0" invalido={!!errorDescKg} />}
              </Campo>
            </div>
          </div>
          {!ventaNum?.gt(0) ? (
            faltaVenta
          ) : !evaluacion ? (
            !errorDescKg && <div className="aviso info">Cargá los kilos de descarte.</div>
          ) : (
            <>
              <div className="card">
                <div className="calc-head">
                  <h2>Precio máximo al productor</h2>
                  <span className="sub">{`Conservando tu ${num(ganUsada)}\u00a0% de ganancia`}</span>
                </div>
                <div className="calc-grande">
                  {$(evaluacion.maximoKg.gt(0) ? evaluacion.maximoKg : 0)} <small>/ kg</small>
                </div>
                {!evaluacion.maximoKg.gt(0) && <p className="calc-no mt-s">Con este descarte la partida no cubre los costos.</p>}
                {evaluacion.diferencia &&
                  evaluacion.maximoKg.gt(0) &&
                  (evaluacion.diferencia.gt(0) ? (
                    <p className="calc-no mt-s">{`Pide ${$(evaluacion.pide!)}: debería bajar ${$(evaluacion.diferencia)} por kg.`}</p>
                  ) : (
                    <p className="calc-si mt-s">{`Podés pagar los ${$(evaluacion.pide!)} que pide (sobran ${$(evaluacion.diferencia.neg())} por kg).`}</p>
                  ))}
                <div className="kpis mt">
                  <div className="kpi">
                    <div className="t">Descarte real</div>
                    <div className="v">{`${numeroFijo(evaluacion.descartePct.toString(), 1).replace(/,0$/, "")}\u00a0%`}</div>
                  </div>
                  <div className="kpi">
                    <div className="t">Kg aprovechables</div>
                    <div className="v">{numeroFijo(evaluacion.aprovechables.toString(), 0)}</div>
                  </div>
                  <div className="kpi">
                    <div className="t">Bolsas</div>
                    <div className="v">{numeroFijo(evaluacion.bolsas.toString(), 0)}</div>
                  </div>
                  <div className="kpi">
                    <div className="t">Precio solicitado</div>
                    <div className="v">{evaluacion.pide ? $(evaluacion.pide) : "—"}</div>
                  </div>
                </div>
              </div>
              <div className="card">
                <details>
                  <summary>Cómo se calcula</summary>
                  <div className="resumen-cuerpo calc-como">
                    <p>
                      <b>1. Lo que sale de la partida</b>
                    </p>
                    <ul>
                      <li>{`${numeroFijo(evaluacion.ingresados.toString(), 0)} kg ingresados − ${numeroFijo(evaluacion.descartados.toString(), 0)} kg de descarte = ${numeroFijo(evaluacion.aprovechables.toString(), 0)} kg aprovechables`}</li>
                      <li>{`${numeroFijo(evaluacion.aprovechables.toString(), 0)} kg ÷ ${num(kgUsado, 2)} kg = ${numeroFijo(evaluacion.bolsas.toString(), 0)} bolsas enteras`}</li>
                      <li>{`${numeroFijo(evaluacion.bolsas.toString(), 0)} bolsas × ${$(evaluacion.venta, 0)} = ${$(evaluacion.ingresos, 0)} de venta`}</li>
                    </ul>
                    <p>
                      <b>2. Gastos de la partida</b>
                    </p>
                    <ul>
                      <li>{`Mano de obra: ${$(cfg.manoObra, 0)} × ${numeroFijo(evaluacion.bolsas.toString(), 0)} bolsas = ${$(evaluacion.manoObra, 0)}`}</li>
                      <li>{`Bolsas: ${$(cfg.costoBolsa, 0)} × ${numeroFijo(evaluacion.bolsas.toString(), 0)} = ${$(evaluacion.costoBolsas, 0)}`}</li>
                      <li>{`Flete del viaje: ${$(evaluacion.flete, 0)}`}</li>
                      <li>{`Carga: ${$(cfg.cargaKg, 0)} × ${numeroFijo(evaluacion.ingresados.toString(), 0)} kg ingresados = ${$(evaluacion.carga, 0)}`}</li>
                      <li>{`Descarga: ${$(cfg.descargaKg, 0)} × ${numeroFijo(evaluacion.ingresados.toString(), 0)} kg = ${$(evaluacion.descarga, 0)}`}</li>
                      <li>{`Juntada: ${$(cfg.juntadaKg, 0)} × ${numeroFijo(evaluacion.ingresados.toString(), 0)} kg = ${$(evaluacion.juntada, 0)}`}</li>
                      <li>
                        <b>{`Total de gastos: ${$(evaluacion.gastos, 0)}`}</b>
                      </li>
                    </ul>
                    <p>
                      <b>3. Tu ganancia</b>
                    </p>
                    <ul>
                      <li>{`${num(ganUsada)}\u00a0% de ${$(evaluacion.ingresos, 0)} = ${$(evaluacion.ganancia, 0)}`}</li>
                    </ul>
                    <p>
                      <b>4. Precio máximo por kilo</b>
                    </p>
                    <ul>
                      <li>{`${$(evaluacion.ingresos, 0)} − ${$(evaluacion.gastos, 0)} − ${$(evaluacion.ganancia, 0)} = ${$(evaluacion.queda, 0)} para pagar el zapallo`}</li>
                      <li>
                        {`${$(evaluacion.queda, 0)} ÷ ${numeroFijo(evaluacion.ingresados.toString(), 0)} kg ingresados = `}
                        <b>{`${$(evaluacion.maximoKg)} por kilo`}</b>
                      </li>
                    </ul>
                  </div>
                </details>
              </div>
            </>
          )}
        </>
      )}

      {sub === "maximo" && (
        <>
          <div className="card">
            <div className="grid g2">
              <Campo label="Tu ganancia" ayuda={`% de la venta. En Configuración: ${num(gananciaDe(config))} %.`}>
                {(id) => <Numero id={id} value={ganUsada} onChange={setGanancia} suf="% de la venta" />}
              </Campo>
            </div>
          </div>
          {!maximo ? (
            ventaNum?.gt(0) ? (
              <div className="aviso info">Revisá tu ganancia.</div>
            ) : (
              faltaVenta
            )
          ) : (
            <>
              <div className="card">
                <div className="calc-head">
                  <h2>Precio máximo por kg</h2>
                  <span className="sub">Lo más que le podés pagar al productor</span>
                </div>
                <div className="calc-grande">
                  {$(maximo.maximoKg)} <small>/ kg</small>
                </div>
                <p className="calc-nota2">{`Cubre todos los costos y tu ${num(ganUsada)} % de la venta (${$(maximo.ganancia, 0)} por bolsa).`}</p>
              </div>
            </>
          )}
          <ComoCalculaMaximo cfg={cfg} descarte={descUsado} ganancia={ganUsada} maximo={maximo} />
        </>
      )}
    </>
  );
}

/** "Cómo se calcula" del Precio máximo: siempre a la vista; con los números si ya cargaste la venta. */
function ComoCalculaMaximo({
  cfg,
  descarte,
  ganancia,
  maximo,
}: {
  cfg: ConfigZapallo;
  descarte: string;
  ganancia: string;
  maximo: ReturnType<typeof cuantoPuedoPagar>;
}) {
  const d = leerEscrito(descarte)?.toString() ?? "0";
  const r = calcularZapallo(
    {
      productor: "",
      fecha: "",
      precioPide: "0",
      precioVenta: "",
      descartePct: d,
      notas: "",
    },
    cfg,
  );
  const $ = (v: Decimal | string, dec = 2) => plata(v.toString(), dec);
  const n = (v: Decimal | string, dec = 2) => numeroFijo(v.toString(), dec).replace(/,0+$/, "");
  const kg = n(r.kgBolsa);
  const kgPagados = numeroOCero(r.kgBolsa).times(numeroOCero(d).div(100).plus(1));
  const gan = n(leerEscrito(ganancia)?.toString() ?? "0");
  return (
    <div className="card">
      <details>
        <summary>Cómo se calcula</summary>
        <div className="resumen-cuerpo calc-como">
          <p>
            <b>1. Kilos que pagás por bolsa</b>
          </p>
          <ul>
            <li>{`${kg} kg de la bolsa + ${n(d)} % de descarte: ${kg} × ${numeroFijo(numeroOCero(d).div(100).plus(1).toString(), 2)} = ${numeroFijo(kgPagados.toString(), 2)} kg`}</li>
          </ul>
          <p>
            <b>2. Gastos por bolsa</b>
          </p>
          <ul>
            <li>{`Mano de obra: ${$(r.manoObra)}`}</li>
            <li>{`Bolsa: ${$(r.costoBolsa)}`}</li>
            <li>{`Flete: ${$(cfg.precioFlete, 0)} ÷ ${n(cfg.kgViaje, 0)} kg × ${kg} kg = ${$(r.flete)}`}</li>
            <li>{`Carga: ${$(cfg.cargaKg)} × ${kg} kg = ${$(r.carga)}`}</li>
            <li>{`Descarga: ${$(cfg.descargaKg)} × ${kg} kg = ${$(r.descarga)}`}</li>
            <li>{`Juntada: ${$(cfg.juntadaKg)} × ${kg} kg = ${$(r.juntada)}`}</li>
            <li>
              <b>{`Total de gastos: ${$(r.gastos)}`}</b>
            </li>
          </ul>
          <p>
            <b>3. Tu ganancia</b>
          </p>
          <ul>
            <li>{maximo ? `${gan} % de ${$(maximo.venta, 0)} = ${$(maximo.ganancia)}` : `${gan} % de tu precio de venta.`}</li>
          </ul>
          <p>
            <b>4. Lo que queda para el zapallo</b>
          </p>
          <ul>
            <li>
              {maximo
                ? `${$(maximo.venta, 0)} − ${$(maximo.gastos)} − ${$(maximo.ganancia)} = ${$(maximo.queda)}`
                : `Precio de venta − ${$(r.gastos)} de gastos − tu ganancia.`}
            </li>
          </ul>
          <p>
            <b>5. Precio máximo por kilo</b>
          </p>
          <ul>
            <li>
              {maximo ? (
                <>
                  {`${$(maximo.queda)} ÷ ${numeroFijo(maximo.kgPagados.toString(), 2)} kg = `}
                  <b>{`${$(maximo.maximoKg)} por kilo`}</b>
                </>
              ) : (
                `Lo que queda ÷ ${numeroFijo(kgPagados.toString(), 2)} kg.`
              )}
            </li>
          </ul>
          {!maximo && <p>Cargá tu precio de venta y la cuenta aparece con tus números.</p>}
        </div>
      </details>
    </div>
  );
}
