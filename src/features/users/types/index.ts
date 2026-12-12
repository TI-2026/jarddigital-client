import type { RoleCode } from "@/features/auth/types";

export type { RoleCode };

export interface Role {
  id: number;
  codigo: RoleCode;
  nombre: string;
  nivel_jerarquia: number;
  activo: boolean;
}

export interface UserWorkspace {
  id_modalidad_sede: number;
  id_sucursal: number;
  nombre_sucursal: string;
  id_modalidad: number;
  nombre_modalidad: string;
  etiqueta: string;
}

export interface PerfilLaboral {
  sueldo_base_part_time: string;
  fecha_inicio_contrato: string | null;
  fecha_cese?: string | null;
}

export interface User {
  id: number;
  username: string;
  nombre_completo: string;
  email: string;
  dni?: string | null;
  celular?: string | null;
  id_rol: number;
  rol?: Role;
  sucursales: UserWorkspace[];
  activo: boolean;
  perfil_laboral?: PerfilLaboral | null;
}

export interface CreateUserPayload {
  username: string;
  nombre_completo: string;
  email: string;
  password: string;
  dni?: string | null;
  id_rol: number;
  celular?: string | null;
  ids_modalidades_sede?: number[];
  activo?: boolean;
  perfil_laboral?: PerfilLaboral | null;
}

export interface UpdateUserPayload {
  username?: string;
  nombre_completo?: string;
  email?: string;
  password?: string;
  dni?: string | null;
  id_rol?: number;
  celular?: string | null;
  ids_modalidades_sede?: number[];
  activo?: boolean;
  perfil_laboral?: PerfilLaboral | null;
}

export interface SupervisorAssignmentPayload {
  id_supervisor: number;
  id_modalidad_sede: number;
  fecha_inicio: string;
  activo: boolean;
}

export interface UserFilters {
  search?: string;
  id_rol?: number;
  id_modalidad_sede?: number;
  activo?: boolean;
}

export interface WorkspaceOption {
  id: number;
  etiqueta: string;
}
