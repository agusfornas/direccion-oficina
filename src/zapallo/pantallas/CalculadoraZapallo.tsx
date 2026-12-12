// Calculadora de Zapallo (12/12/2026). Mismo diseño que la de Lavadero: "Datos de la cuenta"
// compartidos (tu precio de venta, descarte, tu ganancia y, opcional, lo que pide el productor)
// y dos herramientas, cada una en su pantalla:
//   #z-calculadora-pagar   cuánto podés pagar por kg (la cuenta al revés)
//   #z-calculadora-venta   a cuánto vender la bolsa con lo que pide el productor
// Los datos son solo para la calculadora: Configuración no cambia.
import { useEffect, useMemo, useState } from "react";
import { IconoBilletera, IconoCalculadora, IconoDatos } from "../../comun/IconosCalculadora";
import { leerEscrito, numeroFijo, plata, type Decimal } from "../../comun/numeros";
import { Campo, Cargando, mensajeDe, Numero, useHash } from "../../comun/ui";
import { cuantoPuedoPagar, gananciaDe, precioVentaMinimo } from "../calculo";
import * as datos from "../datos";
import type { ConfigZapallo } from "../tipos";

export function CalculadoraZapallo() {
  const [config, setConfig] = useState<ConfigZapallo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [venta, setVenta] = useState("");
  const [descarte, setDescarte] = useState<string | null>(null);
  const [ganancia, setGanancia] = useState<string | null>(null);
  const [pide, setPide] = useState("");
  // Arranca abierto (hace falta cargar tu precio de venta); se cierra con "Listo".
  const [editando, setEditando] = useState(true);
  const hash = useHash();
  const resto = hash.replace(/^#\/?z-calculadora-?/, "");
  const sub = resto === "pagar" || resto === "venta" ? resto : "";

  useEffect(() => {
    datos
      .configActual()
      .then((v) => setConfig(v.config))
      .catch((e) => setError(mensajeDe(e)));
  }, []);

  const descUsado = descarte ?? config?.descartePct ?? "";
  const ganUsada = ganancia ?? (config ? gananciaDe(config) : "");
  const pagar = useMemo(
    () => (config ? cuantoPuedoPagar(config, venta, descUsado, ganUsada, pide) : null),
    [config, venta, descUsado, ganUsada, pide],
  );
  const minimo = useMemo(() => (config ? precioVentaMinimo(config, pide, descUsado, ganUsada) : null), [config, pide, descUsado, ganUsada]);
  if (!config) return <Cargando error={error} />;

  const $ = (v: Decimal | string | number, dec = 2) => plata(v.toString(), dec);
  const pct = (v: string) => `${numeroFijo(leerEscrito(v)?.toString() ?? "0", 1).replace(/,0$/, "")} %`;
  const ventaNum = leerEscrito(venta);
  const pideNum = leerEscrito(pide);
  const resumen = [
    ventaNum && ventaNum.gt(0) ? `vendés a ${$(ventaNum, 0)} la bolsa` : "sin precio de venta",
    `descarte ${pct(descUsado)}`,
    `ganancia ${pct(ganUsada)} de la venta`,
    pideNum && pideNum.gt(0) ? `pide ${$(pideNum)}/kg` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const campos = (
    <div className="grid g2 mt">
      <Campo label="Tu precio de venta" ayuda="Por bolsa.">
        {(id) => <Numero id={id} value={venta} onChange={setVenta} pre="$" suf="/bolsa" placeholder="0" />}
      </Campo>
      <Campo label="Descarte" ayuda={`En Configuración: ${pct(config.descartePct)}.`}>
        {(id) => <Numero id={id} value={descUsado} onChange={setDescarte} suf="%" />}
      </Campo>
      <Campo label="Tu ganancia" ayuda={`% de la venta. En Configuración: ${pct(gananciaDe(config))}.`}>
        {(id) => <Numero id={id} value={ganUsada} onChange={setGanancia} suf="% de la venta" />}
      </Campo>
      <Campo label="Precio que pide el productor" ayuda="Opcional.">
        {(id) => <Numero id={id} value={pide} onChange={setPide} pre="$" suf="/kg" placeholder="0" />}
      </Campo>
    </div>
  );
  const kg = numeroFijo(config.kgBolsa, 0);

  if (sub === "")
    return (
      <>
        <div className="page-head">
          <div>
            <h1>Calculadora de Zapallo</h1>
            <p>Con tu precio de venta y tus costos de Configuración, cuánto podés pagar el kilo guardando tu ganancia.</p>
          </div>
        </div>
        <div className="calc-datos">
          <div className="calc-datos-head">
            <IconoDatos />
            <h2>Datos de la cuenta</h2>
            <span className="calc-compartidos">Compartidos</span>
          </div>
          <p className="calc-datos-resumen">{resumen}</p>
          <p className="calc-datos-nota">Los cambios son solo para la calculadora: Configuración no cambia.</p>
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
          <a className="calc-herramienta" href="#z-calculadora-pagar">
            <IconoBilletera />
            <span className="tx">
              <span className="t">Cuánto puedo pagar</span>
              <span className="d">Precio máximo por kg al productor.</span>
            </span>
            <span className="ch" aria-hidden="true">
              ›
            </span>
          </a>
          <a className="calc-herramienta" href="#z-calculadora-venta">
            <IconoCalculadora />
            <span className="tx">
              <span className="t">Precio de venta</span>
              <span className="d">A cuánto vender con lo que pide.</span>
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
          <h1>{sub === "pagar" ? "Cuánto puedo pagar" : "Precio de venta"}</h1>
          <p>
            {resumen} · <a href="#z-calculadora">Cambiar datos</a>
          </p>
        </div>
      </div>

      {sub === "pagar" &&
        (!pagar ? (
          <div className="aviso info">
            Cargá tu precio de venta por bolsa en <a href="#z-calculadora">Datos de la cuenta</a>.
          </div>
        ) : (
          <>
            <div className="card">
              <div className="calc-head">
                <h2>Precio máximo por kg</h2>
                <span className="sub">Lo más que le podés pagar al productor</span>
              </div>
              <div className="calc-grande">
                {$(pagar.maximoKg)} <small>/ kg</small>
              </div>
              <p className="calc-nota2">{`Cubre todos los costos y tu ${pct(ganUsada)} de la venta (${$(pagar.ganancia, 0)} por bolsa).`}</p>
              {pagar.alcanza !== null && (
                <div className="calc-pide">
                  <div className="lbl">{`Precio que pide: ${$(pagar.pide!)} /kg`}</div>
                  {pagar.alcanza ? (
                    <>
                      <p className="calc-si">Sí, lo podés pagar.</p>
                      <p className="calc-nota2">{`Te quedan ${$(pagar.sobraKg!)} más por kilo (${$(pagar.sobraBolsa!, 0)} por bolsa), además de tu ${pct(ganUsada)}.`}</p>
                    </>
                  ) : (
                    <>
                      <p className="calc-no">No lo podés pagar con ese precio de venta.</p>
                      <p className="calc-nota2">{`Para pagarle ${$(pagar.pide!)} guardando tu ${pct(ganUsada)}, tendrías que vender la bolsa a ${$(pagar.ventaNecesaria!, 0)}.`}</p>
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="card">
              <details>
                <summary>Cómo se calcula</summary>
                <div className="resumen-cuerpo calc-como">
                  <ul>
                    <li>{`Tu ganancia: ${pct(ganUsada)} de ${$(pagar.venta, 0)} = ${$(pagar.ganancia)}`}</li>
                    <li>{`Gastos de la bolsa (mano de obra, bolsa, flete, carga, descarga y juntada): ${$(pagar.gastos)}`}</li>
                    <li>{`Queda para el zapallo: ${$(pagar.venta, 0)} − ${$(pagar.gastos)} − ${$(pagar.ganancia)} = ${$(pagar.queda)}`}</li>
                    <li>{`Kilos que pagás por bolsa, con el descarte: ${kg} kg × ${numeroFijo(String(1 + Number(leerEscrito(descUsado) ?? 0) / 100), 2)} = ${numeroFijo(pagar.kgPagados.toString(), 2)} kg`}</li>
                    <li>
                      {`${$(pagar.queda)} ÷ ${numeroFijo(pagar.kgPagados.toString(), 2)} kg = `}
                      <b>{`${$(pagar.maximoKg)} por kilo`}</b>
                    </li>
                  </ul>
                </div>
              </details>
            </div>
          </>
        ))}

      {sub === "venta" &&
        (!minimo ? (
          <div className="aviso info">
            Cargá el precio que pide el productor en <a href="#z-calculadora">Datos de la cuenta</a>.
          </div>
        ) : (
          <>
            <div className="card">
              <div className="calc-head">
                <h2>Precio de venta mínimo</h2>
                <span className="sub">{`Pagando ${$(pideNum!)} el kilo y guardando tu ${pct(ganUsada)}`}</span>
              </div>
              <div className="calc-grande">
                {$(minimo.minimo, 0)} <small>/ bolsa</small>
              </div>
              <p className="calc-nota2">{`La bolsa terminada te cuesta ${$(minimo.costo)}; tu ganancia sería ${$(minimo.ganancia, 0)}.`}</p>
              {ventaNum && ventaNum.gt(0) && (
                <div className="pv-lista mt">
                  <div className="pv-fila">
                    <div>
                      <div className="pv-nom">Tu precio de venta</div>
                      <div className="pv-hoy">{`Hoy ${$(ventaNum, 0)}`}</div>
                    </div>
                    <div className="pv-der">
                      <div className="pv-min">{`Mín. ${$(minimo.minimo, 0)}`}</div>
                      {(() => {
                        const dif = ventaNum.minus(minimo.minimo);
                        return dif.abs().lt(0.5) ? (
                          <div className="pv-dif">Justo</div>
                        ) : (
                          <div className={`pv-dif ${dif.gt(0) ? "ok" : "mal"}`}>{`${dif.gt(0) ? "Te sobran" : "Te faltan"} ${$(dif.abs(), 0)}`}</div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="card">
              <details>
                <summary>Cómo se calcula</summary>
                <div className="resumen-cuerpo calc-como">
                  <ul>
                    <li>{`Zapallo: ${$(pideNum!)} + ${pct(descUsado)} = ${$(minimo.r.precioConDescarte)} × ${kg} kg = ${$(minimo.r.zapalloBolsa)}`}</li>
                    <li>{`Gastos de la bolsa: ${$(minimo.r.gastos)}`}</li>
                    <li>{`Costo de la bolsa: ${$(minimo.costo)}`}</li>
                    <li>
                      {`Precio mínimo: ${$(minimo.costo)} ÷ (1 − ${pct(ganUsada)}) = `}
                      <b>{$(minimo.minimo)}</b>
                    </li>
                  </ul>
                </div>
              </details>
            </div>
          </>
        ))}
    </>
  );
}
