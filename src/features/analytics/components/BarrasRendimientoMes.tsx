import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, ChevronDown, Loader2, TrendingUp } from "lucide-react";
import { useBarrasRendimientoMes } from "../hooks/useAnalytics";
import { ESTADO_SOT_OPTIONS, type EstadoSOT } from "../types/analytics.types";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/axios";
import { useAuth } from "@/features/auth/context/useAuth";

const MESES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

interface GrupoRendimiento {
  id: number;
  id_sucursal: number;
  nombre_sucursal: string;
  id_modalidad: number;
  nombre_modalidad: string;
  grupo: number;
}

const selectClass = "h-9 rounded-lg border border-border bg-background px-3 text-[13px]";

export const BarrasRendimientoMes = () => {
  const { user } = useAuth();
  const puedeVerFiltrosSede =
    user?.rol?.codigo !== "SUPERVISOR" && user?.rol?.codigo !== "ASESOR";

  const hoy = new Date();
  const [anio, setAnio] = useState(hoy.getFullYear());
  const [mes, setMes] = useState(hoy.getMonth() + 1);
  const [estadoSot, setEstadoSot] = useState<EstadoSOT>("ATENDIDO");
  const [sede, setSede] = useState("");
  const [modalidad, setModalidad] = useState("");
  const [grupo, setGrupo] = useState("");

  const opciones = useQuery({
    queryKey: ["core", "grupos-rendimiento"],
    enabled: puedeVerFiltrosSede,
    queryFn: async () => {
      const { data } = await api.get<GrupoRendimiento[]>("/core/sucursales-modalidades/");
      return data;
    },
  });
  const grupos = opciones.data ?? [];
  const sedes = new Map(grupos.map((item) => [item.id_sucursal, item.nombre_sucursal]));
  const gruposSede = grupos.filter((item) => String(item.id_sucursal) === sede);
  const modalidades = new Map(gruposSede.map((item) => [item.id_modalidad, item.nombre_modalidad]));
  const gruposModalidad = gruposSede
    .filter((item) => String(item.id_modalidad) === modalidad)
    .sort((a, b) => a.grupo - b.grupo);

  const { data, isLoading, isFetching, isPlaceholderData, isError } = useBarrasRendimientoMes({
    anio,
    mes,
    estado_sot: estadoSot,
    filtro_activo: "todos",
    id_sucursal: sede ? Number(sede) : undefined,
    id_modalidad: modalidad ? Number(modalidad) : undefined,
    id_grupo: grupo ? Number(grupo) : undefined,
  });

  const dataFiltrada = useMemo(
    () => isPlaceholderData ? [] : data ?? [],
    [data, isPlaceholderData],
  );

  // Total de ventas según filtro
  const totalVentas = useMemo(() => {
    return dataFiltrada.reduce((acc, f) => acc + f.total_ventas, 0);
  }, [dataFiltrada]);

  // Datos con porcentaje calculado
  const dataChart = useMemo(() => {
    return dataFiltrada
      .filter((f) => f.total_ventas > 0)
      .sort((a, b) => b.total_ventas - a.total_ventas)
      .map((f) => ({
        ...f,
        etiquetaAsesor: f.asesor_activo === false ? `${f.asesor_nombre} (Inactivo)` : f.asesor_nombre,
        porcentaje: f.total_ventas > 0 ? Math.round((f.total_pagadas / f.total_ventas) * 100) : 0,
      }));
  }, [dataFiltrada]);

  const gruposGrafico = [
    { estado: "activos", color: "#3b82f6", filas: dataChart.filter((f) => f.asesor_activo !== false) },
    { estado: "inactivos", color: "#d95757", filas: dataChart.filter((f) => f.asesor_activo === false) },
  ].filter(({ filas }) => filas.length > 0);
  const maxVentasGrafico = dataChart[0]?.total_ventas ?? 0;
  const anchoNombres = dataChart.some((f) => f.asesor_activo === false) ? 205 : 150;

  // Asesores con cero ventas
  const dataCero = useMemo(() => {
    return dataFiltrada.filter((f) => f.total_ventas === 0);
  }, [dataFiltrada]);

  // Custom label para mostrar instaladas / pagadas al lado de cada barra
  const renderBarLabel = (props: any, filas: typeof dataChart) => {
    const { x, y, width, height, value, index } = props;
    const item = filas[index];
    if (!item) return null;
    return (
      <text
        x={x + width + 6}
        y={y + height / 2}
        className="fill-foreground dark:fill-white"
        fontSize={11}
        fontWeight={600}
        dominantBaseline="central"
      >
        {value} / {item.total_pagadas} ({item.porcentaje}%)
      </text>
    );
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
        <div className="flex items-center gap-2">
          <BarChart3 size={16} className="text-primary" />
          <h3 className="text-[14px] font-semibold text-foreground">
            Rendimiento por Asesor — {MESES[mes - 1]} {anio}
          </h3>
          {isFetching && !isLoading && (
            <Loader2 size={13} className="animate-spin text-muted-foreground" />
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {puedeVerFiltrosSede && (
            <>
              <select aria-label="Sede" className={selectClass} value={sede}
                disabled={opciones.isPending || opciones.isError}
                onChange={(e) => {
                  setSede(e.target.value);
                  setModalidad("");
                  setGrupo("");
                }}>
                <option value="">Todas las sedes</option>
                {[...sedes].map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
              </select>
              {sede && (
                <select aria-label="Modalidad" className={selectClass} value={modalidad}
                  onChange={(e) => {
                    setModalidad(e.target.value);
                    setGrupo("");
                  }}>
                  <option value="">Todas las modalidades</option>
                  {[...modalidades].map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
                </select>
              )}
              {modalidad && (
                <select aria-label="Grupo" className={selectClass} value={grupo}
                  onChange={(e) => setGrupo(e.target.value)}>
                  <option value="">Todos los grupos</option>
                  {gruposModalidad.map((item) => <option key={item.id} value={item.id}>Grupo {item.grupo}</option>)}
                </select>
              )}
              {opciones.isError && <span role="alert">No se pudieron cargar las sedes y grupos.</span>}
            </>
          )}

          <div className="relative">
            <select
              value={mes}
              onChange={(e) => setMes(Number(e.target.value))}
              className="h-9 pl-3 pr-8 rounded-lg border border-border bg-background text-[13px] font-medium appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              {MESES.map((m, i) => (
                <option key={i} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
            <ChevronDown
              size={13}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
            />
          </div>
          <div className="relative">
            <input
              type="number"
              min={2020}
              max={hoy.getFullYear() + 1}
              value={anio}
              onChange={(e) => setAnio(Number(e.target.value))}
              className="h-9 w-20 px-3 rounded-lg border border-border bg-background text-[13px] font-medium focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          <div className="relative">
            <select
              value={estadoSot}
              onChange={(e) => setEstadoSot(e.target.value as EstadoSOT)}
              className="h-9 pl-3 pr-8 rounded-lg border border-border bg-background text-[13px] font-medium appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              {ESTADO_SOT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={13}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
            />
          </div>
        </div>
      </div>

      {isError && <p role="alert">No se pudo cargar el rendimiento.</p>}
      {/* Card con total de ventas */}
      {!isLoading && dataFiltrada.length > 0 && (
        <div className="flex items-center gap-2 mb-3 px-1">
          <div className="flex items-center gap-1.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 px-3 py-1.5 rounded-lg">
            <TrendingUp size={14} />
            <span className="text-[12px] font-bold">
              {totalVentas} ventas totales
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground">
            {dataFiltrada.length} asesor(es)
          </span>
        </div>
      )}

      {isLoading || isPlaceholderData ? (
        <div className="flex items-center justify-center h-72">
          <Loader2 size={20} className="animate-spin text-muted-foreground" />
        </div>
      ) : !dataFiltrada || dataFiltrada.length === 0 ? (
        <div className="flex items-center justify-center h-72 text-[13px] text-muted-foreground">
          Sin ventas registradas para este mes.
        </div>
      ) : (
        <div>
          {gruposGrafico.map(({ estado, color, filas }, index) => (
            <div key={estado}>
              {index > 0 && <div className="mb-1 border-t border-border" />}
              {estado === "inactivos" && (
                <p className="px-2 pt-2 text-xs font-semibold text-muted-foreground">Inactivos</p>
              )}
              <ResponsiveContainer width="100%" height={Math.max(96, filas.length * 36 + 28)}>
                <BarChart data={filas} layout="vertical" margin={{ left: 8, right: 72 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-border" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    domain={[0, maxVentasGrafico]}
                    hide={index < gruposGrafico.length - 1}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="etiquetaAsesor"
                    width={anchoNombres}
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                  />
                  <Bar dataKey="total_ventas" fill={color} radius={[0, 4, 4, 0]} barSize={18}>
                    <LabelList dataKey="total_ventas" content={(props) => renderBarLabel(props, filas)} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ))}
        </div>
      )}

      {/* Footer de asesores con 0 ventas */}
      {!isLoading && dataCero.length > 0 && (
        <div className="mt-4 pt-3 border-t border-border">
          <p className="text-[11px] font-mono text-muted-foreground uppercase tracking-widest mb-2 font-semibold flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-destructive/60" />
            Asesores con 0 ventas ({dataCero.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {dataCero.map((f, i) => (
              <span
                key={i}
                className="text-[11px] bg-muted/50 text-foreground/70 px-2 py-1 rounded-md border border-border"
              >
                {f.asesor_nombre}{f.asesor_activo === false && " (Inactivo)"}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
