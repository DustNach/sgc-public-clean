// author: Javier Loncon Barria
// author: Vicente Renato Scheihing Rosas <vicente.scheihing@gmail.com>
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Footer from "@/components/Layout/Footer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Header from "@/components/Layout/Header";
import { validateRut, formatRut } from "@/utils/rutValidation";
import { toast } from "sonner";
import { useParams } from "react-router-dom";
import { getAuthHeaders } from "@/lib/utils";
import { API_BASE_URL } from "@/lib/apiConfig";
import { apiRequest } from "@/lib/apiClient";

// --- CAMBIO: Esquema de validación actualizado ---
const usuarioSchema = z
  .object({
    rut_usuario: z.string().min(1, "RUT del usuario es requerido"),
    
    // Validar longitud si se provee
    contrasena: z.string().optional().refine(val => {
        if (val && val.length > 0 && val.length < 6) return false;
        return true;
    }, { message: "Debe tener al menos 6 caracteres" }),

    // Nuevo campo
    confirmarContrasena: z.string().optional(),

    nombres: z.string().min(1, "Nombre es requerido").max(100),
    apellidos: z.string().min(1, "Apellido es requerido").max(100),
    telefono: z.string().max(20).optional(),
    correo: z.string().email("Correo inválido").max(100).optional(),
    id_tipo_usuario: z.coerce.number().min(1, "Debe seleccionar un tipo"),
  })
  // Refine para comparar ambas contraseñas
  .refine(
    (data) => {
      // Si se está escribiendo una contraseña, deben coincidir
      if (data.contrasena || data.confirmarContrasena) {
        return data.contrasena === data.confirmarContrasena;
      }
      // Si ambas están vacías (ej: modo edición sin cambiar clave), es válido
      return true;
    },
    {
      message: "Las contraseñas no coinciden",
      path: ["confirmarContrasena"], // Mostrar el error en el segundo campo
    }
  );

type UsuarioForm = z.infer<typeof usuarioSchema>;

const RegistrarAdmin = () => {
  const { rut_usuario } = useParams<{ rut_usuario: string }>();

  const isEditMode = Boolean(rut_usuario);
  const isCreateMode = !isEditMode;

  const [usuarioRutValidation, setUsuarioRutValidation] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<UsuarioForm>({
    resolver: zodResolver(usuarioSchema),
    defaultValues: {
      id_tipo_usuario: 1,
    },
  });

  const idTipoUsuarioValue = watch("id_tipo_usuario");

  useEffect(() => {
    if (!isEditMode || !rut_usuario) {
      return;
    }

    const fetchUsuario = async () => {
      try {
        const response = await apiRequest(
          `/usuarios/${encodeURIComponent(rut_usuario)}/`
        );

        if (!response.ok) {
          if (response.status === 404) {
            toast.error("Error: Usuario no encontrado");
          } else if (response.status === 401 || response.status === 403) {
            toast.error(
              "No autorizado para ver el usuario. Inicie sesión nuevamente."
            );
          } else {
            toast.error(
              `Error al obtener datos del usuario (código ${response.status}).`
            );
          }
          return;
        }

        const usuario = await response.json();
        setValue("rut_usuario", usuario.rut_usuario);
        setValue("nombres", usuario.nombres);
        setValue("apellidos", usuario.apellidos);
        setValue("telefono", usuario.telefono || "");
        setValue("correo", usuario.correo || "");
        setValue("id_tipo_usuario", usuario.id_tipo_usuario);
      } catch (error) {
        console.error("Error al obtener usuario:", error);
        toast.error("Error de red al obtener el usuario.");
      }
    };

    fetchUsuario();
  }, [rut_usuario, setValue, isEditMode]);

  const handleRutUsuarioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formattedRut = formatRut(e.target.value);
    setValue("rut_usuario", formattedRut, { shouldValidate: true });

    const validation = validateRut(formattedRut);
    setUsuarioRutValidation(validation.valid ? null : validation);
  };

  const onSubmit = async (data: UsuarioForm) => {
    const usuarioValidation = validateRut(data.rut_usuario);
    if (!usuarioValidation.valid) {
      toast.error(`RUT Usuario: ${usuarioValidation.message}`);
      return;
    }

    // --- Lógica de envío ---
    const usuarioData = {
      rut_usuario: data.rut_usuario,
      contrasena: data.contrasena,
      nombres: data.nombres,
      apellidos: data.apellidos,
      telefono: data.telefono,
      correo: data.correo,
      id_tipo_usuario: data.id_tipo_usuario || 1,
    };

    // Si no se provee contraseña, no se envía
    // (El schema ya validó que si se proveyó, ambas coinciden)
    if (!data.contrasena || data.contrasena.length === 0) {
      delete (usuarioData as any).contrasena;
    }

    try {
      if (isEditMode && rut_usuario) {
        // --- MODO EDICIÓN USUARIO ---
        const response = await apiRequest(
          `/usuarios/${encodeURIComponent(rut_usuario)}/`,
          {
            method: "PATCH",
            withJson: true,
            body: JSON.stringify(usuarioData),
          }
        );

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            toast.error(
              "No autorizado para actualizar el usuario. Inicie sesión nuevamente."
            );
          } else {
            toast.error(
              `Error al actualizar el usuario (código ${response.status}).`
            );
          }
          return;
        }

        toast.success("Usuario actualizado");
      } else {
        // --- MODO CREAR ---
        // Validar contraseña obligatoria en creación (el schema permite vacío para modo edición)
        if (!data.contrasena || data.contrasena.length < 6) {
          toast.error("La contraseña es obligatoria (mín. 6 caracteres)");
          return;
        }

        const response = await apiRequest(`/usuarios/`, {
          method: "POST",
          withJson: true,
          body: JSON.stringify(usuarioData),
        });

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            toast.error(
              "No autorizado para crear usuarios. Inicie sesión nuevamente."
            );
          } else if (response.status === 400) {
            const errorData = await response.json().catch(() => ({}));
            const errorMsg = errorData.rut_usuario?.[0] || errorData.detail || `Error al crear el usuario (código ${response.status}).`;
            toast.error(errorMsg);
          } else {
            toast.error(
              `Error al crear el usuario (código ${response.status}).`
            );
          }
          return;
        }

        toast.success("Usuario (Admin) creado");
      }
    } catch (error) {
      console.error("Error al guardar usuario:", error);
      toast.error("Error de red al guardar el usuario.");
    }
  };

  return (
    <div>
      <Header />
      <div className="container mx-auto p-4">
        {isEditMode && (
          <div className="mb-6 p-4 bg-blue-100 border-l-4 border-blue-500 text-blue-700 rounded">
            <h3 className="font-bold">Modo Edición (Usuario)</h3>
            <p>
              Estás editando al usuario: <strong>{rut_usuario}</strong>
            </p>
          </div>
        )}

        <Card>
          <CardHeader className="bg-primary text-primary-foreground">
            <CardTitle>
              {isEditMode && "Editar Datos de Usuario"}
              {isCreateMode && "Registrar Nuevo Usuario (Admin)"}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="space-y-4 p-4 border rounded-md">
                <h3 className="text-lg font-medium">Datos del Usuario</h3>

                <div className="mb-4">
                  <Label htmlFor="rut_usuario">RUT Usuario *</Label>
                  <Input
                    id="rut_usuario"
                    {...register("rut_usuario")}
                    onChange={handleRutUsuarioChange}
                    placeholder="9.876.543-K"
                    className={errors.rut_usuario ? "border-destructive" : ""}
                    disabled={isEditMode}
                  />
                  {errors.rut_usuario && (
                    <p className="text-sm text-destructive mt-1">
                      {errors.rut_usuario.message}
                    </p>
                  )}
                  {usuarioRutValidation && (
                    <Alert variant="destructive" className="mt-2">
                      <AlertDescription>
                        {usuarioRutValidation.message}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="nombres">Nombres *</Label>
                    <Input
                      id="nombres"
                      {...register("nombres")}
                      placeholder="Juan"
                      className={errors.nombres ? "border-destructive" : ""}
                    />
                    {errors.nombres && (
                      <p className="text-sm text-destructive mt-1">
                        {errors.nombres.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="apellidos">Apellidos *</Label>
                    <Input
                      id="apellidos"
                      {...register("apellidos")}
                      placeholder="Pérez"
                      className={errors.apellidos ? "border-destructive" : ""}
                    />
                    {errors.apellidos && (
                      <p className="text-sm text-destructive mt-1">
                        {errors.apellidos.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="correo">Correo</Label>
                    <Input
                      id="correo"
                      type="email"
                      {...register("correo")}
                      placeholder="correo@ejemplo.cl"
                      className={errors.correo ? "border-destructive" : ""}
                    />
                    {errors.correo && (
                      <p className="text-sm text-destructive mt-1">
                        {errors.correo.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="telefono">Teléfono</Label>
                    <Input
                      id="telefono"
                      {...register("telefono")}
                      placeholder="+56912345678"
                      className={errors.telefono ? "border-destructive" : ""}
                    />
                    {errors.telefono && (
                      <p className="text-sm text-destructive mt-1">
                        {errors.telefono.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="contrasena">
                      Clave:{" "}
                      {isEditMode
                        ? "(Dejar en blanco para no cambiar)"
                        : "(Mínimo 6 caracteres)"}
                    </Label>
                    <Input
                      id="contrasena"
                      type="password"
                      {...register("contrasena")}
                      placeholder={isEditMode ? "(Sin cambios)" : "******"}
                      className={errors.contrasena ? "border-destructive" : ""}
                    />
                    {errors.contrasena && (
                      <p className="text-sm text-destructive mt-1">
                        {errors.contrasena.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="confirmarContrasena">
                      Confirmar Clave {isEditMode ? "" : "*"}
                    </Label>
                    <Input
                      id="confirmarContrasena"
                      type="password"
                      {...register("confirmarContrasena")}
                      placeholder={isEditMode ? "(Sin cambios)" : "******"}
                      className={
                        errors.confirmarContrasena ? "border-destructive" : ""
                      }
                    />
                    {errors.confirmarContrasena && (
                      <p className="text-sm text-destructive mt-1">
                        {errors.confirmarContrasena.message}
                      </p>
                    )}
                  </div>
                </div>
                {/* --- FIN CAMBIO --- */}


                <div>
                  <Label htmlFor="id_tipo_usuario">Tipo de Usuario *</Label>
                  <Select
                    key={idTipoUsuarioValue}
                    value={
                      idTipoUsuarioValue ? String(idTipoUsuarioValue) : ""
                    }
                    onValueChange={(value) =>
                      setValue("id_tipo_usuario", Number(value), {
                        shouldValidate: true,
                      })
                    }
                  >
                    <SelectTrigger
                      id="id_tipo_usuario_trigger"
                      className={
                        errors.id_tipo_usuario ? "border-destructive" : ""
                      }
                    >
                      <SelectValue placeholder="Seleccione un tipo..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Administrador</SelectItem>
                      <SelectItem value="2">Cliente / Empresa</SelectItem>
                      <SelectItem value="3">Participante</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.id_tipo_usuario && (
                    <p className="text-sm text-destructive mt-1">
                      {errors.id_tipo_usuario.message}
                    </p>
                  )}
                </div>
              </div>

              <Button type="submit">
                {isCreateMode ? "Registrar Usuario" : "Actualizar"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  );
};

export default RegistrarAdmin;