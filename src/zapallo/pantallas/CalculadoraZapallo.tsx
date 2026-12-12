// Calculadora de Zapallo (12/12/2026). Arriba "Datos de la cuenta" compartidos: kg por bolsa,
// descarte y flete (vienen de Configuración; se pueden cambiar solo para simular). Herramientas:
//   #z-calculadora-evaluacion Evaluación de partida: con el precio que pide y el % de descarte de
//                             la partida, cuánto te sube el costo y cuánto conviene pagar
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
  // Precio máximo al productor
  const [venta, setVenta] = useState("");
  const [ganancia, setGanancia] = useState<string | null>(null);
  // Evaluación de partida
  const [pide, setPide] = useState("");
  const [descPartida, setDescPartida] = useState("");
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
  const evaluacion = useMemo(() => (cfg ? evaluarPartida(cfg, pide, descPartida, descUsado) : null), [cfg, pide, descPartida, descUsado]);
  if (!config || !cfg) return <Cargando error={error} />;

  const $ = (v: Decimal | string | number, dec = 2) => plata(v.toString(), dec);
  const num = (t: string, dec = 1) => numeroFijo(leerEscrito(t)?.toString() ?? "0", dec).replace(/,0+$/, "");
  const resumen = `${num(kgUsado)} kg por bolsa · ${num(descUsado)} % descarte · Flete ${plata(cfg.precioFlete, 0)}`;
  const campos = (
    <div className="grid g2 mt">
      <Campo label="Kg por bolsa">{(id) => <Numero id={id} value={kgUsado} onChange={setKgBolsa} suf="kg" />}</Campo>
      <Campo label="Descarte">{(id) => <Numero id={id} value={descUsado} onChange={setDescarte} suf="%" />}</Campo>
      <Campo label="Flete del viaje">{(id) => <Numero id={id} value={fleteUsado} onChange={setFlete} pre="$" suf="/viaje" />}</Campo>
      <Campo label="Kg del viaje" ayuda="Para repartir el flete por kilo.">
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
              <span className="d">Ingresás el precio solicitado y el porcentaje de descarte para calcular el impacto en tus costos y el precio recomendado.</span>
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
              <Campo label="Descarte de la partida" ayuda={`Normal: ${num(descUsado)} %.`}>
                {(id) => <Numero id={id} value={descPartida} onChange={setDescPartida} suf="%" placeholder="0" />}
              </Campo>
            </div>
          </div>
          {!evaluacion ? (
            <div className="aviso info">Cargá el precio solicitado y el descarte de la partida.</div>
          ) : (
            <>
              <div className="card">
                <div className="calc-head">
                  <h2>Precio recomendado</h2>
                  <span className="sub">Lo que le pagás al productor por kg</span>
                </div>
                <div className="calc-grande">
                  {$(evaluacion.recomendado)} <small>/ kg</small>
                </div>
                <p className="calc-nota2">
                  {evaluacion.baja
                    ? `Con ${num(descPartida)} % de descarte necesitás ${numeroFijo(evaluacion.kgBolsa.times(evaluacion.descartePct.div(100).plus(1)).toString(), 1)} kg para hacer una bolsa de ${num(kgUsado)} kg (con ${num(descUsado)} %: ${numeroFijo(evaluacion.kgBolsa.times(evaluacion.normalPct.div(100).plus(1)).toString(), 1)} kg).`
                    : "Descarte dentro del rango normal. Sin penalización por descarte."}
                </p>
                {!evaluacion.baja && <p className="calc-nota2 muted">El precio de compra queda sujeto a tu negociación.</p>}
              </div>
              <div className="card">
                <div className="calc-head">
                  <h2>Impacto en tus costos</h2>
                  <span className="sub">{`Pagando los ${$(evaluacion.pide)} que pide`}</span>
                </div>
                <div className="kpis mt">
                  <div className="kpi">
                    <div className="t">{`Bolsa con ${num(descUsado)} %`}</div>
                    <div className="v">{$(evaluacion.costoNormal, 0)}</div>
                  </div>
                  <div className="kpi">
                    <div className="t">{`Bolsa con ${num(descPartida)} %`}</div>
                    <div className="v">{$(evaluacion.costoPartida, 0)}</div>
                  </div>
                </div>
                <p className="calc-nota2">
                  {evaluacion.impactoBolsa.gt(0)
                    ? `Cada bolsa te cuesta ${$(evaluacion.impactoBolsa, 0)} más. En un viaje (${numeroFijo(evaluacion.bolsas.toString(), 0)} bolsas): ${$(evaluacion.impactoViaje, 0)} más.`
                    : evaluacion.impactoBolsa.lt(0)
                      ? `Cada bolsa te cuesta ${$(evaluacion.impactoBolsa.neg(), 0)} menos. En un viaje (${numeroFijo(evaluacion.bolsas.toString(), 0)} bolsas): ${$(evaluacion.impactoViaje.neg(), 0)} menos.`
                      : "El costo no cambia."}
                </p>
              </div>
              <div className="card">
                <details>
                  <summary>Cómo se calcula</summary>
                  <div className="resumen-cuerpo calc-como">
                    <p>
                      <b>1. Kilos que pagás por bolsa</b>
                    </p>
                    <ul>
                      <li>{`Normal: ${num(kgUsado, 2)} kg × ${numeroFijo(evaluacion.normalPct.div(100).plus(1).toString(), 2)} = ${numeroFijo(evaluacion.kgBolsa.times(evaluacion.normalPct.div(100).plus(1)).toString(), 2)} kg`}</li>
                      <li>{`Esta partida: ${num(kgUsado, 2)} kg × ${numeroFijo(evaluacion.descartePct.div(100).plus(1).toString(), 2)} = ${numeroFijo(evaluacion.kgBolsa.times(evaluacion.descartePct.div(100).plus(1)).toString(), 2)} kg`}</li>
                    </ul>
                    <p>
                      <b>2. Costo de la bolsa</b>
                    </p>
                    <ul>
                      <li>{`Normal: ${$(evaluacion.normal.zapalloBolsa)} de zapallo + ${$(evaluacion.normal.gastos)} de gastos = ${$(evaluacion.costoNormal)}`}</li>
                      <li>{`Esta partida: ${$(evaluacion.partida.zapalloBolsa)} de zapallo + ${$(evaluacion.partida.gastos)} de gastos = ${$(evaluacion.costoPartida)}`}</li>
                      <li>{`Diferencia: ${$(evaluacion.impactoBolsa)} por bolsa × ${numeroFijo(evaluacion.bolsas.toString(), 0)} bolsas = ${$(evaluacion.impactoViaje)} por viaje`}</li>
                    </ul>
                    <p>
                      <b>3. Precio recomendado</b>
                    </p>
                    <ul>
                      <li>
                        {evaluacion.baja ? (
                          <>
                            {`${$(evaluacion.pide)} × ${numeroFijo(evaluacion.normalPct.div(100).plus(1).toString(), 2)} ÷ ${numeroFijo(evaluacion.descartePct.div(100).plus(1).toString(), 2)} = `}
                            <b>{`${$(evaluacion.recomendado)} por kilo`}</b>
                          </>
                        ) : (
                          `El descarte no supera el normal: se paga lo que pide, ${$(evaluacion.pide)} por kilo.`
                        )}
                      </li>
                      {evaluacion.baja && <li>Así pagás por la bolsa lo mismo que con el descarte normal.</li>}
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
              <Campo label="Tu precio de venta" ayuda="Por bolsa.">
                {(id) => <Numero id={id} value={venta} onChange={setVenta} pre="$" suf="/bolsa" placeholder="0" />}
              </Campo>
              <Campo label="Tu ganancia" ayuda={`% de la venta. En Configuración: ${num(gananciaDe(config))} %.`}>
                {(id) => <Numero id={id} value={ganUsada} onChange={setGanancia} suf="% de la venta" />}
              </Campo>
            </div>
          </div>
          {!maximo ? (
            <div className="aviso info">Cargá tu precio de venta por bolsa.</div>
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
  const r = calcularZapallo({ productor: "", fecha: "", precioPide: "0", precioVenta: "", descartePct: d, notas: "" }, cfg);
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
