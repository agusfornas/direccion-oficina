// Íconos de las calculadoras (Lavadero y Zapallo): azules, de línea fina.
const icono = {
  width: 26,
  height: 26,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  className: "calc-ic",
};
export const IconoDatos = () => (
  <svg {...icono}>
    <path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" />
    <path d="M15 4v4M9 10v4M17 16v4" />
  </svg>
);
export const IconoBilletera = () => (
  <svg {...icono}>
    <rect x="3" y="6" width="18" height="14" rx="2.5" />
    <path d="M3 9.5h15M21 12h-4a2 2 0 0 0 0 4h4" />
  </svg>
);
export const IconoEtiqueta = () => (
  <svg {...icono}>
    <path d="M3 12.5V5a2 2 0 0 1 2-2h7.5L21 11.5 12.5 20z" />
    <circle cx="8" cy="8" r="1.4" />
  </svg>
);
export const IconoCalculadora = () => (
  <svg {...icono}>
    <rect x="5" y="3" width="14" height="18" rx="2.5" />
    <path d="M8 7h8M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h.01M15.5 18h.01" />
  </svg>
);
export const IconoDescarte = () => (
  <svg {...icono}>
    <path d="M3 7l6 6 4-4 8 8" />
    <path d="M21 11v6h-6" />
  </svg>
);
