import { Link } from "react-router-dom";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/axios";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

export interface SeleccionRetencion {
  recibo: number;
  etiqueta: string;
  origen?: number | null;
  asesor?: number;
}

interface FilaRecibo {
  id: number;
  codigo_sot: string;
  cliente_nombre: string;
  fecha_real_inst: string;
  id_asesor__nombre_completo: string;
  pagado: boolean;
  tiene_recibo: boolean;
  seguimiento_id?: number | null;
}

interface PaginaRecibos {
  count: number;
  next: string | null;
  results: FilaRecibo[];
}

export function RetencionDetalleDialog({ seleccion, anio, mes, periodo, usuarioId, enlaceEdicion, onClose }: {
  seleccion: SeleccionRetencion;
  anio: number;
  mes: number;
  periodo: string;
  usuarioId?: number;
  enlaceEdicion?: (seguimientoId: number) => string;
  onClose: () => void;
}) {
  const [page, setPage] = useState(1);
  const params = {
    anio, mes, recibo: seleccion.recibo, page,
    id_modalidad_sede: seleccion.origen === null ? undefined : seleccion.origen,
    sin_origen: seleccion.origen === null ? true : undefined,
    id_asesor: seleccion.asesor,
  };
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["analytics", "retencion-detalle", usuarioId, params],
    queryFn: async ({ signal }) => {
      const respuesta = await api.get<PaginaRecibos>("/analytics/retencion-detalle/", { params, signal });
      return respuesta.data;
    },
  });
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Detalle R{seleccion.recibo} · {seleccion.etiqueta}</DialogTitle>
          <DialogDescription>Instalaciones de {periodo} · Consulta de pagos</DialogDescription>
        </DialogHeader>
        {isPending && <p role="status">Cargando ventas…</p>}
        {isError && (
          <div role="alert" className="text-sm">
            No se pudo cargar el detalle.{" "}
            <button type="button" className="text-primary underline" onClick={() => void refetch()}>Reintentar</button>
          </div>
        )}
        {data && (
          <>
            <p className="text-sm text-muted-foreground">{data.count} ventas</p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead><tr>
                  <th className="p-2">SOT</th>
                  <th className="p-2">Cliente</th>
                  <th className="p-2">Asesor</th>
                  <th className="p-2">Instalación</th>
                  <th className="p-2">Estado R{seleccion.recibo}</th>
                  {enlaceEdicion && <th className="p-2">Acción</th>}
                </tr></thead>
                <tbody>{data.results.map((fila) => (
                  <tr key={fila.id} className="border-t border-border">
                    <td className="p-2">{fila.codigo_sot}</td>
                    <td className="p-2">{fila.cliente_nombre}</td>
                    <td className="p-2">{fila.id_asesor__nombre_completo}</td>
                    <td className="p-2">{new Date(fila.fecha_real_inst).toLocaleDateString("es-PE", { timeZone: "America/Lima" })}</td>
                    <td className={fila.pagado ? "p-2 text-emerald-600 dark:text-emerald-400" : "p-2 text-muted-foreground"}>
                      {fila.pagado ? "Pagado" : fila.tiene_recibo ? "Sin pago registrado" : "Sin recibo registrado"}
                    </td>
                  {enlaceEdicion && (
                    <td className="whitespace-nowrap p-2">
                      {fila.seguimiento_id ? (
                        <Link to={enlaceEdicion(fila.seguimiento_id)} className="font-medium text-primary underline-offset-2 hover:underline"
                          aria-label={`Editar seguimiento de la venta ${fila.codigo_sot}`}>
                          Editar seguimiento
                        </Link>
                      ) : <span className="text-muted-foreground">Sin seguimiento activo</span>}
                    </td>
                  )}
                  </tr>
                ))}</tbody>
              </table>
              {data.count === 0 && <p className="p-2 text-sm text-muted-foreground">No hay ventas para esta selección.</p>}
            </div>
            {(page > 1 || data.next) && (
              <div className="flex items-center justify-end gap-3 text-sm">
                <button type="button" className="text-primary disabled:text-muted-foreground" disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</button>
                <span>Página {page}</span>
                <button type="button" className="text-primary disabled:text-muted-foreground" disabled={!data.next} onClick={() => setPage(page + 1)}>Siguiente</button>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
