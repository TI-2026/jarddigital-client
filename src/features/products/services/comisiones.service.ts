import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/axios";

export const reglasComisionBase = [
  { clave: "1_PLAY", nombre: "1 PLAY" },
  { clave: "2_PLAY_REGULAR", nombre: "2 PLAY sin Alto Valor" },
  { clave: "2_PLAY_ALTO_VALOR", nombre: "2 PLAY con Alto Valor" },
  { clave: "3_PLAY", nombre: "3 PLAY" },
] as const;

type Regla = (typeof reglasComisionBase)[number]["clave"];
export type CanalComision = "CALL" | "CAMPO";
export type PorcentajesComision = Record<Regla, Record<CanalComision, string>>;

const url = "/sales/productos/porcentajes-comision/";
export const porcentajesComisionKey = ["productos", "porcentajes-comision"] as const;

export function usePorcentajesComision(enabled = true) {
  return useQuery({
    queryKey: porcentajesComisionKey,
    enabled,
    queryFn: async () => (await api.get<PorcentajesComision>(url)).data,
  });
}

export async function guardarPorcentajesComision(porcentajes: PorcentajesComision) {
  return (await api.put<PorcentajesComision>(url, porcentajes)).data;
}

export function previsualizarComision(
  porcentajes: PorcentajesComision | undefined,
  tipo: string,
  altoValor: boolean,
  costo: string,
  canal: CanalComision,
) {
  const solucion = tipo.toUpperCase().replace(/\s/g, "");
  const clave = solucion === "2PLAY"
    ? (altoValor ? "2_PLAY_ALTO_VALOR" : "2_PLAY_REGULAR")
    : ({ "1PLAY": "1_PLAY", "3PLAY": "3_PLAY" } as const)[solucion as "1PLAY" | "3PLAY"];
  if (!porcentajes || !clave || !costo || !Number.isFinite(Number(costo)) || Number(costo) < 0) return "";
  const centimos = Math.round(Number(costo) * 100);
  const puntosBase = Math.round(Number(porcentajes[clave][canal]) * 100);
  return (Math.round(centimos * puntosBase / 10_000) / 100).toFixed(2);
}
