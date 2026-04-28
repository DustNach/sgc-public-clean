// author: Javier Loncon Barria
// author: Vicente Renato Scheihing Rosas <vicente.scheihing@gmail.com>
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Layout/Header";
import Footer from "@/components/Layout/Footer";
import { getAuthHeaders } from "@/lib/utils";
import { validateRut, formatRut } from "@/utils/rutValidation";
import { toast } from "sonner";
import { useParams, useNavigate } from "react-router-dom"; // Importar useNavigate
import { API_BASE_URL } from "@/lib/apiConfig";
import { apiRequest } from "@/lib/apiClient";

// Esquema de validación - Todos los campos opcionales para permitir guardado independiente
const empresaSchema = z.object({
  // --- Campos de 'empresa' ---
  rut_empresa: z.string().optional(),
  razon_social: z.string().optional(),
  cliente_id: z.coerce.number().optional(),

  // --- Campos de 'usuario' (representante) - Ahora opcionales ---
  rut_usuario: z.string().optional(),
  contrasena: z.string().optional().refine(val => {
    if (val && val.length > 0 && val.length < 6) return false;
    return true;
  }, { message: "La contraseña debe tener al menos 6 caracteres" }),
  nombres: z.string().optional(),
  apellidos: z.string().optional(),
  telefono: z.string().max(20).optional(),
  correo: z.string().email("Correo inválido").max(100).optional(),
  id_tipo_usuario: z.coerce.number().optional(),
});

type EmpresaForm = z.infer<typeof empresaSchema>;

const RegistrarEmpresa = () => {
  const { rut_empresa, rut_usuario } = useParams<{
    rut_empresa: string;
    rut_usuario: string;
  }>();
  const navigate = useNavigate(); // Hook para navegar

  // Determinar el modo de operación
  const isEditEmpresaMode = Boolean(rut_empresa); // Edita SÓLO Empresa
  const isEditUsuarioMode = Boolean(rut_usuario) && !isEditEmpresaMode; // Edita SÓLO Usuario
  const isCreateMode = !isEditEmpresaMode && !isEditUsuarioMode; // Crea AMBOS

  const [empresaRutValidation, setEmpresaRutValidation] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);

  const [usuarioRutValidation, setUsuarioRutValidation] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);

  const [clientes, setClientes] = useState<Array<{ cliente_id: number; nombre_cliente: string }>>([]);
  const [nuevoCliente, setNuevoCliente] = useState("");
  const [creandoCliente, setCreandoCliente] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    getValues,
    formState: { errors },
  } = useForm<EmpresaForm>({
    resolver: zodResolver(empresaSchema),
    // CORREGIDO: Aplicar regla "Cliente Fijo" en Modo Creación
    defaultValues: {
      id_tipo_usuario: isCreateMode ? 2 : undefined,
    },
  });

  const idTipoUsuarioValue = watch("id_tipo_usuario");
  const clienteIdValue = watch("cliente_id");

  // useEffect para cargar clientes
  useEffect(() => {
    const fetchClientes = async () => {
      try {
        const response = await apiRequest('/clientes/');
        if (response.ok) {
          const data = await response.json();
          // El endpoint usa paginación: { count, results: [...] }
          const lista = Array.isArray(data) ? data : (data.results ?? []);
          setClientes(lista);
        }
      } catch (error) {
        console.error("Error al cargar clientes:", error);
      }
    };
    fetchClientes();
  }, []);

  // useEffect para cargar datos
  useEffect(() => {
    const fetchData = async () => {
      if (!isEditEmpresaMode && !isEditUsuarioMode) {
        return;
      }

      try {
        if (isEditEmpresaMode && rut_empresa) {
          // --- MODO 1: Editar SÓLO Empresa ---
          const empresaResponse = await apiRequest(
            `/empresas/${encodeURIComponent(rut_empresa)}/`
          );

          if (!empresaResponse.ok) {
            if (empresaResponse.status === 401 || empresaResponse.status === 403) {
              toast.error(
                "No autorizado para ver esta empresa. Inicie sesión nuevamente."
              );
            } else if (empresaResponse.status === 404) {
              toast.error("La empresa seleccionada no existe.");
            } else {
              toast.error(
                `Error al cargar empresa (código ${empresaResponse.status}).`
              );
            }
            navigate("/listar-empresas");
            return;
          }

          const empresa = await empresaResponse.json();

          setValue("rut_empresa", empresa.rut_empresa);
          setValue("razon_social", empresa.razon_social);
          if (empresa.cliente_id) {
            setValue("cliente_id", empresa.cliente_id);
          }

          if (empresa.rut_usuario_representante) {
            const usuarioResponse = await apiRequest(
              `/usuarios/${encodeURIComponent(
                empresa.rut_usuario_representante
              )}/`
            );

            if (usuarioResponse.ok) {
              const usuario = await usuarioResponse.json();
              setValue("rut_usuario", usuario.rut_usuario);
              setValue("nombres", usuario.nombres);
              setValue("apellidos", usuario.apellidos);
              setValue("telefono", usuario.telefono || "");
              setValue("correo", usuario.correo || "");
              setValue("id_tipo_usuario", usuario.id_tipo_usuario);
            }
          }
        } else if (isEditUsuarioMode && rut_usuario) {
          // --- MODO 2: Editar SÓLO Usuario (Admin o Cliente) ---
          const usuarioResponse = await apiRequest(
            `/usuarios/${encodeURIComponent(rut_usuario)}/`
          );

          if (!usuarioResponse.ok) {
            if (usuarioResponse.status === 401 || usuarioResponse.status === 403) {
              toast.error(
                "No autorizado para ver este usuario. Inicie sesión nuevamente."
              );
            } else if (usuarioResponse.status === 404) {
              toast.error("El usuario seleccionado no existe.");
            } else {
              toast.error(
                `Error al cargar usuario (código ${usuarioResponse.status}).`
              );
            }
            navigate("/listar-empresas");
            return;
          }

          const usuario = await usuarioResponse.json();

          setValue("rut_usuario", usuario.rut_usuario);
          setValue("nombres", usuario.nombres);
          setValue("apellidos", usuario.apellidos);
          setValue("telefono", usuario.telefono || "");
          setValue("correo", usuario.correo || "");
          setValue("id_tipo_usuario", usuario.id_tipo_usuario);
        }
      } catch (error) {
        console.error("Error al cargar datos de empresa/usuario:", error);
        toast.error("Error de red al cargar los datos de empresa/usuario.");
        navigate("/listar-empresas"); // Redirigir si no se encuentra o falla
      }
    };

    fetchData();
  }, [
    rut_empresa,
    rut_usuario,
    setValue,
    isEditEmpresaMode,
    isEditUsuarioMode,
    navigate, // Añadir navigate a las dependencias
  ]);

  // Handlers de RUT (sin cambios)
  const handleRutEmpresaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formattedRut = formatRut(e.target.value);
    e.target.value = formattedRut;
    setValue("rut_empresa", formattedRut);
    const validation = validateRut(formattedRut);
    if (!validation.valid && formattedRut.length > 0) {
      setEmpresaRutValidation(validation);
    } else {
      setEmpresaRutValidation(null);
    }
  };
  const handleRutUsuarioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formattedRut = formatRut(e.target.value);
    e.target.value = formattedRut;
    setValue("rut_usuario", formattedRut);
    const validation = validateRut(formattedRut);
    if (!validation.valid && formattedRut.length > 0) {
      setUsuarioRutValidation(validation);
    } else {
      setUsuarioRutValidation(null);
    }
  };

  const handleCrearCliente = async () => {
    if (!nuevoCliente.trim()) {
      toast.error("El nombre del cliente es obligatorio");
      return;
    }
    setCreandoCliente(true);
    try {
      const response = await apiRequest('/clientes/', {
        method: 'POST',
        withJson: true,
        body: JSON.stringify({ nombre_cliente: nuevoCliente.trim() }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        toast.error(errorData.detail || "Error al crear el cliente");
        return;
      }
      const nuevoClienteData = await response.json();
      setClientes([...clientes, nuevoClienteData]);
      setValue("cliente_id", nuevoClienteData.cliente_id);
      setNuevoCliente("");
      toast.success(`Cliente "${nuevoClienteData.nombre_cliente}" creado correctamente`);
    } catch (error) {
      console.error("Error al crear cliente:", error);
      toast.error("Error de red al crear el cliente");
    } finally {
      setCreandoCliente(false);
    }
  };

  // Función para guardar solo la empresa
  const handleGuardarEmpresa = async (data: EmpresaForm) => {
    // Validar campos de empresa
    if (!data.rut_empresa || !data.razon_social) {
      toast.error("RUT de Empresa y Razón Social son obligatorios");
      return;
    }
    
    const empresaValidation = validateRut(data.rut_empresa);
    if (!empresaValidation.valid) {
      toast.error(`RUT Empresa: ${empresaValidation.message}`);
      return;
    }

    try {
      const empresaPayload = {
        rut_empresa: data.rut_empresa,
        razon_social: data.razon_social,
        // Incluir cliente_id (puede ser null para "sin cliente")
        ...(data.cliente_id !== undefined && { 
          cliente_id: data.cliente_id === 0 ? null : data.cliente_id 
        }),
      };

      const empresaResponse = await apiRequest(`/empresas/`, {
        method: "POST",
        withJson: true,
        body: JSON.stringify(empresaPayload),
      });

      if (!empresaResponse.ok) {
        const errorData = await empresaResponse.json().catch(() => ({}));
        toast.error(errorData.detail || "Error al crear la empresa");
        return;
      }

      toast.success("Empresa creada correctamente");
      navigate("/listar-empresas");
    } catch (error) {
      console.error("Error al guardar empresa:", error);
      toast.error("Error de red al guardar la empresa");
    }
  };

  // Función para guardar empresa Y representante juntos
  const handleGuardarAmbos = async (data: EmpresaForm) => {
    // Validar campos de empresa
    if (!data.rut_empresa || !data.razon_social) {
      toast.error("RUT de Empresa y Razón Social son obligatorios");
      return;
    }
    
    const empresaValidation = validateRut(data.rut_empresa);
    if (!empresaValidation.valid) {
      toast.error(`RUT Empresa: ${empresaValidation.message}`);
      return;
    }

    // Validar campos de representante
    if (!data.rut_usuario || !data.nombres || !data.apellidos) {
      toast.error("RUT, Nombres y Apellidos del representante son obligatorios");
      return;
    }

    if (!data.contrasena || data.contrasena.length < 6) {
      toast.error("La contraseña es obligatoria (mín. 6 caracteres)");
      return;
    }

    const usuarioValidation = validateRut(data.rut_usuario);
    if (!usuarioValidation.valid) {
      toast.error(`RUT Representante: ${usuarioValidation.message}`);
      return;
    }

    try {
      // 1. Crear representante primero
      const usuarioPayload = {
        rut_usuario: data.rut_usuario,
        contrasena: data.contrasena,
        nombres: data.nombres,
        apellidos: data.apellidos,
        telefono: data.telefono || "",
        correo: data.correo || "",
        id_tipo_usuario: 2,
      };

      const usuarioResponse = await apiRequest(`/usuarios/`, {
        method: "POST",
        withJson: true,
        body: JSON.stringify(usuarioPayload),
      });

      if (!usuarioResponse.ok) {
        const errorData = await usuarioResponse.json().catch(() => ({}));
        toast.error(errorData.detail || "Error al crear el representante");
        return;
      }

      // 2. Crear empresa vinculada al representante
      const empresaPayload = {
        rut_empresa: data.rut_empresa,
        razon_social: data.razon_social,
        rut_usuario_representante: data.rut_usuario,
        // Incluir cliente_id (puede ser null para "sin cliente")
        ...(data.cliente_id !== undefined && { 
          cliente_id: data.cliente_id === 0 ? null : data.cliente_id 
        }),
      };

      const empresaResponse = await apiRequest(`/empresas/`, {
        method: "POST",
        withJson: true,
        body: JSON.stringify(empresaPayload),
      });

      if (!empresaResponse.ok) {
        // Rollback: eliminar el usuario creado
        try {
          await apiRequest(
            `/usuarios/${encodeURIComponent(data.rut_usuario)}/`,
            { method: "DELETE" }
          );
        } catch (rollbackError) {
          console.error("Error al revertir creación de usuario:", rollbackError);
        }
        
        const errorData = await empresaResponse.json().catch(() => ({}));
        toast.error(errorData.detail || "Error al crear la empresa");
        return;
      }

      toast.success("Empresa y representante creados correctamente");
      navigate("/listar-empresas");
    } catch (error) {
      console.error("Error al guardar empresa y representante:", error);
      toast.error("Error de red al guardar");
    }
  };

  // Función para guardar solo el representante
  const handleGuardarRepresentante = async (data: EmpresaForm) => {
    // Validar campos de representante
    if (!data.rut_usuario || !data.nombres || !data.apellidos) {
      toast.error("RUT, Nombres y Apellidos del representante son obligatorios");
      return;
    }

    if (!data.contrasena || data.contrasena.length < 6) {
      toast.error("La contraseña es obligatoria (mín. 6 caracteres)");
      return;
    }

    const usuarioValidation = validateRut(data.rut_usuario);
    if (!usuarioValidation.valid) {
      toast.error(`RUT Representante: ${usuarioValidation.message}`);
      return;
    }

    try {
      const usuarioPayload = {
        rut_usuario: data.rut_usuario,
        contrasena: data.contrasena,
        nombres: data.nombres,
        apellidos: data.apellidos,
        telefono: data.telefono || "",
        correo: data.correo || "",
        id_tipo_usuario: 2,
      };

      const usuarioResponse = await apiRequest(`/usuarios/`, {
        method: "POST",
        withJson: true,
        body: JSON.stringify(usuarioPayload),
      });

      if (!usuarioResponse.ok) {
        const errorData = await usuarioResponse.json().catch(() => ({}));
        toast.error(errorData.detail || "Error al crear el representante");
        return;
      }

      toast.success("Representante creado correctamente");
      navigate("/listar-empresas");
    } catch (error) {
      console.error("Error al guardar representante:", error);
      toast.error("Error de red al guardar el representante");
    }
  };

  const onSubmit = async (data: EmpresaForm) => {
    // Validaciones para modo edición
    if (isEditEmpresaMode || isEditUsuarioMode) {
      // Mantener validaciones existentes para edición
    }
    try {
      if (isEditEmpresaMode && rut_empresa) {
        // --- MODO EDICIÓN EMPRESA ---
        // Actualizar datos de la empresa
        const empresaPayload: any = {
          rut_empresa: data.rut_empresa,
          razon_social: data.razon_social,
        };
        
        // Agregar cliente_id si está presente (puede ser null o 0 para "sin cliente")
        if (data.cliente_id !== undefined) {
          empresaPayload.cliente_id = data.cliente_id === 0 ? null : data.cliente_id;
        }

        // Siempre vincular el representante si se proporcionó un RUT
        if (data.rut_usuario) {
          empresaPayload.rut_usuario_representante = data.rut_usuario;
        }

        const empresaResponse = await apiRequest(
          `/empresas/${encodeURIComponent(rut_empresa)}/`,
          {
            method: "PATCH",
            withJson: true,
            body: JSON.stringify(empresaPayload),
          }
        );

        if (!empresaResponse.ok) {
          if (empresaResponse.status === 400) {
            toast.error(
              "Datos inválidos al actualizar la empresa. Revise los campos obligatorios."
            );
          } else if (empresaResponse.status === 401 || empresaResponse.status === 403) {
            toast.error("No tiene permisos para actualizar esta empresa.");
          } else if (empresaResponse.status === 404) {
            toast.error("La empresa ya no existe.");
          } else {
            toast.error(
              `Error al actualizar empresa (código ${empresaResponse.status}).`
            );
          }
          return;
        }

        // Actualizar datos del representante si se proporcionaron
        if (data.rut_usuario) {
          const usuarioPayload: any = {
            rut_usuario: data.rut_usuario,
            nombres: data.nombres,
            apellidos: data.apellidos,
            telefono: data.telefono || "",
            correo: data.correo || "",
            id_tipo_usuario: 2,
          };

          // Solo incluir contraseña si se proporcionó
          if (data.contrasena && data.contrasena.length > 0) {
            usuarioPayload.contrasena = data.contrasena;
          }

          // Intentar actualizar primero
          let usuarioResponse = await apiRequest(
            `/usuarios/${data.rut_usuario}/`,
            {
              method: "PATCH",
              withJson: true,
              body: JSON.stringify(usuarioPayload),
            }
          );

          // Si el usuario no existe (404), crearlo
          if (usuarioResponse.status === 404) {
            usuarioResponse = await apiRequest(`/usuarios/`, {
              method: "POST",
              withJson: true,
              body: JSON.stringify(usuarioPayload),
            });
          }

          if (!usuarioResponse.ok) {
            toast.warning(
              "Empresa actualizada, pero hubo un error al guardar el representante."
            );
          }
        }

        toast.success("Empresa y representante actualizados correctamente");
        navigate("/listar-empresas");

      } else if (isEditUsuarioMode && rut_usuario) {
        // --- MODO EDICIÓN USUARIO ---
        const usuarioPayload: any = {
          rut_usuario: data.rut_usuario,
          nombres: data.nombres,
          apellidos: data.apellidos,
          telefono: data.telefono || "",
          correo: data.correo || "",
          id_tipo_usuario: 2,
        };

        if (data.contrasena && data.contrasena.length > 0) {
          usuarioPayload.contrasena = data.contrasena;
        }

        const response = await apiRequest(
          `/usuarios/${encodeURIComponent(rut_usuario)}/`,
          {
            method: "PATCH",
            withJson: true,
            body: JSON.stringify(usuarioPayload),
          }
        );

        if (!response.ok) {
          if (response.status === 400) {
            toast.error(
              "Datos inválidos al actualizar el usuario. Revise los campos obligatorios."
            );
          } else if (response.status === 401 || response.status === 403) {
            toast.error("No tiene permisos para actualizar este usuario.");
          } else if (response.status === 404) {
            toast.error("El usuario ya no existe.");
          } else {
            toast.error(
              `Error al actualizar usuario (código ${response.status}).`
            );
          }
          return;
        }

        toast.success("Usuario actualizado correctamente");
        navigate("/listar-empresas");

      } else {
        // --- MODO CREAR ---
        const usuarioPayload = {
          rut_usuario: data.rut_usuario,
          contrasena: data.contrasena,
          nombres: data.nombres,
          apellidos: data.apellidos,
          telefono: data.telefono || "",
          correo: data.correo || "",
          id_tipo_usuario: 2,
        };
        const empresaPayload = {
          rut_empresa: data.rut_empresa,
          razon_social: data.razon_social,
          rut_usuario_representante: data.rut_usuario, // Enlazar al crear
          // Incluir cliente_id (puede ser null para "sin cliente")
          ...(data.cliente_id !== undefined && { 
            cliente_id: data.cliente_id === 0 ? null : data.cliente_id 
          }),
        };

        let usuarioCreado = false;

        const usuarioResponse = await apiRequest(`/usuarios/`, {
          method: "POST",
          withJson: true,
          body: JSON.stringify(usuarioPayload),
        });

        if (!usuarioResponse.ok) {
          if (usuarioResponse.status === 400) {
            toast.error(
              "Datos inválidos al crear el usuario representante. Revise los campos obligatorios."
            );
          } else if (
            usuarioResponse.status === 401 ||
            usuarioResponse.status === 403
          ) {
            toast.error(
              "No tiene permisos para crear usuarios representantes."
            );
          } else {
            toast.error(
              `Error al crear usuario representante (código ${usuarioResponse.status}).`
            );
          }
          return;
        }

        usuarioCreado = true;

        const empresaResponse = await apiRequest(`/empresas/`, {
          method: "POST",
          withJson: true,
          body: JSON.stringify(empresaPayload),
        });

        if (!empresaResponse.ok) {
          try {
            if (usuarioCreado) {
              await apiRequest(
                `/usuarios/${encodeURIComponent(
                  data.rut_usuario
                )}/`,
                {
                  method: "DELETE",
                }
              );
            }
          } catch (rollbackError) {
            console.error(
              "Error al revertir creación de usuario representante:",
              rollbackError
            );
          }

          if (empresaResponse.status === 400) {
            toast.error(
              "Datos inválidos al crear la empresa. Revise los campos obligatorios."
            );
          } else if (
            empresaResponse.status === 401 ||
            empresaResponse.status === 403
          ) {
            toast.error("No tiene permisos para crear empresas.");
          } else {
            toast.error(
              `Error al crear empresa (código ${empresaResponse.status}).`
            );
          }
          return;
        }

        toast.success("Empresa y representante creados correctamente");
        navigate("/listar-empresas");
      }
    } catch (error) {
      console.error("Error al guardar empresa/usuario:", error);
      toast.error(
        "Error de red al guardar la información. Por favor, intente nuevamente."
      );
    }
  };

  return (
    <div>
      <Header />
      <div className="container mx-auto p-4">
        {/* --- Banners de Modo Edición --- */}
        {isEditEmpresaMode && (
          <div className="mb-6 p-4 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 rounded">
            <h3 className="font-bold">Modo Edición (Empresa)</h3>
            <p>
              Estás editando la empresa: <strong>{rut_empresa}</strong>. Puedes
              editar tanto los datos de la empresa como del representante.
            </p>
          </div>
        )}
        {isEditUsuarioMode && (
          <div className="mb-6 p-4 bg-blue-100 border-l-4 border-blue-500 text-blue-700 rounded">
            <h3 className="font-bold">Modo Edición (Usuario)</h3>
            <p>
              Estás editando al usuario: <strong>{rut_usuario}</strong>. Los
              datos de la empresa están ocultos.
            </p>
          </div>
        )}

        <Card>
          <CardHeader className="bg-primary text-primary-foreground">
            <CardTitle>
              {isEditEmpresaMode && "Editar Empresa"}
              {isEditUsuarioMode && "Editar Datos de Usuario"}
              {isCreateMode && "Registrar Nueva Empresa y Representante"}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* --- Ocultar si solo editamos usuario --- */}
              {!isEditUsuarioMode && (
                <fieldset
                  className="space-y-4 p-4 border rounded-md"
                  // Habilitado en Creación y Edición de Empresa
                  disabled={false} 
                >
                  <h3 className="text-lg font-medium">Datos de la Empresa</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="rut_empresa">RUT Empresa *</Label>
                      <Input
                        id="rut_empresa"
                        {...register("rut_empresa")}
                        onChange={handleRutEmpresaChange}
                        placeholder="12.345.678-9"
                        className={errors.rut_empresa ? "border-destructive" : ""}
                        disabled={false}
                      />
                      {/* ... (mensajes de error) ... */}
                    </div>

                    <div>
                      <Label htmlFor="razon_social">
                        Razón Social (Empresa) *
                      </Label>
                      <Input
                        id="razon_social"
                        {...register("razon_social")}
                        placeholder="Empresa X Ltda."
                        className={
                          errors.razon_social ? "border-destructive" : ""
                        }
                        disabled={false} // Editable
                      />
                      {/* ... (mensajes de error) ... */}
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    <Label htmlFor="cliente_id">Cliente</Label>
                    <Select
                      key={clienteIdValue}
                      value={clienteIdValue ? String(clienteIdValue) : ""}
                      onValueChange={(value) =>
                        setValue("cliente_id", Number(value), {
                          shouldValidate: true,
                        })
                      }
                    >
                      <SelectTrigger
                        id="cliente_id"
                        className={errors.cliente_id ? "border-destructive" : ""}
                      >
                        <SelectValue placeholder="Seleccione un cliente..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">Sin cliente asignado</SelectItem>
                        {clientes.map((cliente) => (
                          <SelectItem
                            key={cliente.cliente_id}
                            value={String(cliente.cliente_id)}
                          >
                            {cliente.nombre_cliente}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Nombre del nuevo cliente"
                        value={nuevoCliente}
                        onChange={(e) => setNuevoCliente(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCrearCliente();
                          }
                        }}
                      />
                      <Button
                        type="button"
                        onClick={handleCrearCliente}
                        disabled={creandoCliente || !nuevoCliente.trim()}
                        variant="outline"
                      >
                        {creandoCliente ? "Creando..." : "+ Crear"}
                      </Button>
                    </div>
                  </div>
                </fieldset>
              )}

              {/* --- SECCIÓN REPRESENTANTE (USUARIO) --- */}
              <fieldset
                // Habilitado en todos los modos para permitir edición
                disabled={false}
                className="space-y-4 p-4 border rounded-md"
              >
                <h3 className="text-lg font-medium">
                  Datos del {isEditUsuarioMode ? "Usuario" : "Representante"}
                </h3>

                <div className="mb-4">
                  <Label htmlFor="rut_usuario">
                    RUT {isEditUsuarioMode ? "Usuario" : "Representante"} *
                  </Label>
                  <Input
                    id="rut_usuario"
                    {...register("rut_usuario")}
                    onChange={handleRutUsuarioChange}
                    placeholder="9.876.543-K"
                    className={errors.rut_usuario ? "border-destructive" : ""}
                    disabled={false}
                  />
                  {/* ... (mensajes de error) ... */}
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
                    {/* ... (mensajes de error) ... */}
                  </div>
                  <div>
                    <Label htmlFor="apellidos">Apellidos *</Label>
                    <Input
                      id="apellidos"
                      {...register("apellidos")}
                      placeholder="Pérez"
                      className={errors.apellidos ? "border-destructive" : ""}
                    />
                    {/* ... (mensajes de error) ... */}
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
                    {/* ... (mensajes de error) ... */}
                  </div>
                  <div>
                    <Label htmlFor="telefono">Teléfono</Label>
                    <Input
                      id="telefono"
                      {...register("telefono")}
                      placeholder="+56912345678"
                      className={errors.telefono ? "border-destructive" : ""}
                    />
                    {/* ... (mensajes de error) ... */}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="contrasena">
                      Clave:{" "}
                      {!isCreateMode
                        ? "(Dejar en blanco para no cambiar)"
                        : "(Mínimo 6 caracteres)"}
                    </Label>
                    <Input
                      id="contrasena"
                      type="password"
                      {...register("contrasena")}
                      placeholder={
                        !isCreateMode ? "(Sin cambios)" : "******"
                      }
                      className={
                        errors.contrasena ? "border-destructive" : ""
                      }
                    />
                    {/* ... (mensajes de error) ... */}
                  </div>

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
                      // CORREGIDO: Deshabilitado en Creación y Edición de Usuario
                      disabled={isCreateMode || isEditUsuarioMode}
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
                        {/* CORREGIDO: Ocultar "Participante" */}
                        <SelectItem value="1">Administrador</SelectItem>
                        <SelectItem value="2">Cliente / Empresa</SelectItem>
                      </SelectContent>
                    </Select>
                    {/* ... (mensajes de error) ... */}
                  </div>
                </div>
              </fieldset>

              {isCreateMode ? (
                <div className="flex flex-col gap-3">
                  <div className="flex gap-3">
                    <Button 
                      type="button" 
                      onClick={() => handleGuardarEmpresa(getValues())}
                      variant="outline"
                      className="flex-1"
                    >
                      Guardar Solo Empresa
                    </Button>
                    <Button 
                      type="button" 
                      onClick={() => handleGuardarRepresentante(getValues())}
                      variant="outline"
                      className="flex-1"
                    >
                      Guardar Solo Representante
                    </Button>
                  </div>
                  <Button 
                    type="button" 
                    onClick={() => handleGuardarAmbos(getValues())}
                    variant="default"
                    className="w-full"
                  >
                    Guardar Empresa y Representante
                  </Button>
                </div>
              ) : (
                <Button type="submit">
                  Actualizar
                </Button>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  );
};

export default RegistrarEmpresa;