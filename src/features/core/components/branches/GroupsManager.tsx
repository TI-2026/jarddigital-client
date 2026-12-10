import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { api } from "@/api/axios";
import { coreService } from "../../services/coreService";

interface GroupOption {
  id: number;
  etiqueta: string;
}

export function GroupsManager() {
  const [sede, setSede] = useState("");
  const [modalidad, setModalidad] = useState("");
  const [grupo, setGrupo] = useState("");
  const queryClient = useQueryClient();
  const branches = useQuery({ queryKey: ["grupos", "sedes"], queryFn: coreService.getBranches });
  const modalities = useQuery({ queryKey: ["grupos", "modalidades"], queryFn: coreService.getModalities });
  const groups = useQuery({
    queryKey: ["grupos", "lista"],
    queryFn: async () => {
      const { data } = await api.get<GroupOption[] | { results: GroupOption[] }>("/core/sucursales-modalidades/");
      return Array.isArray(data) ? data : data.results;
    },
  });
  const create = useMutation({
    mutationFn: () => api.post("/core/sucursales-modalidades/", {
      id_sucursal: Number(sede),
      id_modalidad: Number(modalidad),
      grupo: Number(grupo),
    }),
    onSuccess: async () => {
      setGrupo("");
      await queryClient.invalidateQueries();
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    create.mutate();
  }

  const error = isAxiosError(create.error) ? create.error.response?.data : undefined;
  const fieldClass = "block w-full rounded-lg border bg-background px-3 py-2";

  return (
    <section className="space-y-5 rounded-2xl border bg-card p-5">
      <h2 className="text-lg font-semibold">Grupos por sede</h2>
      <form className="flex flex-wrap items-end gap-3" onSubmit={submit}>
        <label>Sede
          <select required className={fieldClass} value={sede} onChange={(e) => setSede(e.target.value)}>
            <option value="">Seleccionar sede</option>
            {branches.data?.filter((item) => item.activo).map((item) => (
              <option key={item.id} value={item.id}>{item.nombre}</option>
            ))}
          </select>
        </label>
        <label>Modalidad
          <select required className={fieldClass} value={modalidad} onChange={(e) => setModalidad(e.target.value)}>
            <option value="">Seleccionar modalidad</option>
            {modalities.data?.filter((item) => item.activo && ["CALL", "CAMPO"].includes(item.codigo)).map((item) => (
              <option key={item.id} value={item.id}>{item.nombre}</option>
            ))}
          </select>
        </label>
        <label>Número de grupo
          <input required className={fieldClass} type="number" min="1" step="1"
            value={grupo} onChange={(e) => setGrupo(e.target.value)} />
        </label>
        <button type="submit" disabled={create.isPending} className="rounded-lg bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">
          {create.isPending ? "Guardando…" : "Crear grupo"}
        </button>
      </form>
      {create.isError && <p role="alert" className="text-destructive">{error?.grupo?.[0] ?? error?.detail ?? "No se pudo crear el grupo."}</p>}
      {create.isSuccess && <p role="status">Grupo creado.</p>}
      {(branches.isError || modalities.isError || groups.isError) && <p role="alert">No se pudo cargar la configuración de grupos.</p>}
      {groups.isPending && <p>Cargando grupos…</p>}
      <ul className="divide-y">
        {groups.data?.map((item) => <li key={item.id} className="py-2">{item.etiqueta}</li>)}
      </ul>
    </section>
  );
}
