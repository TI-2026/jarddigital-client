import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/context/useAuth";
import { Button } from "@/components/ui/button";
import {
  guardarPorcentajesComision,
  porcentajesComisionKey,
  reglasComisionBase,
  usePorcentajesComision,
  type PorcentajesComision,
} from "@/features/products/services/comisiones.service";

const CANALES = ["CALL", "CAMPO"] as const;

export function ComisionBasePorPlan() {
  const { user } = useAuth();
  const puedeEditar = user?.rol?.codigo === "DUENO";
  const { data, isPending, isError, refetch } = usePorcentajesComision();
  const [borrador, setBorrador] = useState<PorcentajesComision | null>(null);
  const queryClient = useQueryClient();
  const guardar = useMutation({
    mutationFn: guardarPorcentajesComision,
    onSuccess: async (datos) => {
      queryClient.setQueryData(porcentajesComisionKey, datos);
      setBorrador(null);
      await queryClient.invalidateQueries({ queryKey: ["productos"] });
      toast.success("Porcentajes guardados");
    },
    onError: () => toast.error("No se pudieron guardar los porcentajes"),
  });
  const valores = borrador ?? data;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (puedeEditar && borrador) guardar.mutate(borrador);
  }

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="text-base font-semibold">Comisión base por plan</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Porcentaje sobre el costo fijo con IGV. Aplica a instalaciones desde el 1 de diciembre de 2026.
      </p>
      {isPending && <p className="mt-3 text-sm">Cargando porcentajes…</p>}
      {isError && <Button type="button" variant="outline" onClick={() => void refetch()}>Reintentar carga</Button>}
      {valores && (
        <form onSubmit={submit} className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr><th className="p-2">Solución</th><th className="p-2">CALL (%)</th><th className="p-2">CAMPO (%)</th></tr></thead>
            <tbody>{reglasComisionBase.map(({ clave, nombre }) => (
              <tr key={clave} className="border-t border-border">
                <th scope="row" className="p-2 font-medium">{nombre}</th>
                {CANALES.map((canal) => (
                  <td key={canal} className="p-2">
                    <input aria-label={`${nombre} ${canal}`} type="number" min="0" max="100" step="0.01" required
                      readOnly={!puedeEditar} disabled={guardar.isPending}
                      className="w-24 rounded-md border border-input bg-background p-2"
                      value={valores[clave][canal]}
                      onChange={(event) => setBorrador({
                        ...valores, [clave]: { ...valores[clave], [canal]: event.target.value },
                      })} />
                  </td>
                ))}
              </tr>
            ))}</tbody>
          </table>
          {puedeEditar && <Button className="mt-3" type="submit" disabled={!borrador || guardar.isPending}>Guardar porcentajes</Button>}
        </form>
      )}
    </section>
  );
}
