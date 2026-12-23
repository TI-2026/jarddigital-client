import { useId } from "react";

export function JardDigitalLogo() {
  const id = useId();
  const fondo = `${id}-fondo`;
  const textoClaro = `${id}-texto-claro`;
  const regionJard = `${id}-region-jard`;

  return (
    <svg
      role="img"
      aria-label="JARD Digital"
      viewBox="248 263 1064 459"
      className="h-[52px] w-auto max-w-full shrink-0"
    >
      <defs>
        <filter id={fondo} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="
            1 0 0 0 0
            0 1 0 0 0
            0 0 1 0 0
            -1.1 -2.1 -0.8 0 3.85" />
        </filter>
        <filter id={textoClaro} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="
            0 0 0 0 0.97
            0 0 0 0 0.98
            0 0 0 0 0.99
            -1.1 -2.1 -0.8 0 3.85" />
        </filter>
        <clipPath id={regionJard}>
          <rect x="720" y="347" width="590" height="188" />
        </clipPath>
      </defs>
      <image href="/images/login.jpeg" width="1536" height="1024" filter={`url(#${fondo})`} />
      <g className="hidden dark:block" clipPath={`url(#${regionJard})`}>
        <image href="/images/login.jpeg" width="1536" height="1024" filter={`url(#${textoClaro})`} />
      </g>
    </svg>
  );
}
