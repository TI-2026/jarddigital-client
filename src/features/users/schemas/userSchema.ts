import { z } from "zod";

export const userFormSchema = z.object({
  nombre_completo: z
    .string()
    .min(3, "Debe tener al menos 3 caracteres")
    .max(255, "Demasiado largo"),

  username: z
    .string()
    .min(4, "Mínimo 4 caracteres")
    .max(150, "Demasiado largo")
    .regex(/^[a-zA-Z0-9@.+\-_]+$/, "Solo letras, números y @.+-_"),

  email: z.string().email("Correo electrónico inválido"),

  dni: z
    .string()
    .refine(
      (val) => val === "" || /^\d{8}$/.test(val),
      "El DNI debe tener exactamente 8 dígitos numéricos",
    )
    .optional()
    .nullable(),

  // Acepta vacío (usuarios existentes sin celular) o formato peruano válido.
  // Si está vacío se envía null al backend para no pisar con string vacío.
  celular: z
    .string()
    .refine(
      (val) => val === "" || /^9\d{8}$/.test(val),
      "Debe empezar con 9 y tener exactamente 9 dígitos",
    ),
  password: z.string().optional(),

  id_rol: z
    .number({ message: "Selecciona un rol" })
    .min(1, "Selecciona un rol"),

  activo: z.boolean(),

  sueldo_base_part_time: z
    .string()
    .optional()
    .refine(
      (val) => !val || (!isNaN(Number(val)) && Number(val) >= 0),
      "Debe ser un monto numérico positivo",
    ),
  fecha_inicio_contrato: z.string().optional(),
  fecha_cese: z.string().optional(),
}).refine(
  ({ fecha_inicio_contrato, fecha_cese }) =>
    !fecha_inicio_contrato || !fecha_cese || fecha_cese >= fecha_inicio_contrato,
  { path: ["fecha_cese"], message: "El cese debe ser igual o posterior al ingreso." },
);

export type UserFormValues = z.infer<typeof userFormSchema>;
