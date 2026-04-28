// author: Javier Loncon Barria
// author: Vicente Renato Scheihing Rosas <vicente.scheihing@gmail.com>
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Header from "@/components/Layout/Header";
import { toast } from "sonner";
import { getAuthHeaders } from "@/lib/utils";
import { API_BASE_URL } from "@/lib/apiConfig";
import { apiRequest } from "@/lib/apiClient";
import { cleanRut, validateRut, formatRut } from "@/utils/rutValidation";

// --- MOCK DATA ---

type Curso = {
  codigo_curso: number;
  codigo_sence: number;
  nombre_curso: string;
  fecha_inicio: string;
  fecha_fin: string;
  razon_social: string;
  rut_empresa: string;
};

type Empresa = {
  rut_empresa: string;
  razon_social: string;
};

const RegisterParticipants = () => {
  const { rut_usuario } = useParams<{ rut_usuario: string }>();
  const isEditMode = Boolean(rut_usuario);
  const navigate = useNavigate();

  // NUEVO: Estado para guardar el RUT original en modo edición
  const [originalRut, setOriginalRut] = useState<string | null>(null);
  // NUEVO: Estado para guardar la clave original de la inscripción
  const [originalCodigoCurso, setOriginalCodigoCurso] = useState<number | null>(
    null
  );
  const [originalRutEmpresa, setOriginalRutEmpresa] = useState<string | null>(
    null
  );

  const [formData, setFormData] = useState({
    codigoCursoSearch: "",
    codigo_sence: "",
    codigo_curso: "",
    nombre_curso: "",
    fecha_inicio: "",
    fecha_fin: "",
    // NUEVO: Campo de búsqueda de empresa
    companySearch: "",
    razon_social: "",
    rut_empresa: "",
    rut_usuario: "",
    nombres: "",
    apellidos: "",
    correo: "",
    telefono: "",
    contrasena: "",
    confirmarContrasena: "",
    id_tipo_usuario: 3,
  });

  // --- Estados de Autocomplete (Curso) ---
  const [courseSearchResults, setCourseSearchResults] = useState<Curso[]>([]);
  const [isCourseLoading, setIsCourseLoading] = useState(false);
  const [showCourseResults, setShowCourseResults] = useState(false);
  const [debouncedCourseSearch, setDebouncedCourseSearch] = useState("");

  // --- NUEVO: Estados de Autocomplete (Empresa) ---
  const [companySearchResults, setCompanySearchResults] = useState<Empresa[]>([]);
  const [isCompanyLoading, setIsCompanyLoading] = useState(false);
  const [showCompanyResults, setShowCompanyResults] = useState(false);
  const [debouncedCompanySearch, setDebouncedCompanySearch] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  // --- EFECTO PARA CARGAR DATOS (Modificado) ---
  useEffect(() => {
    const loadParticipant = async () => {
      if (!isEditMode || !rut_usuario) {
        return;
      }

      console.log("Modo Edición para:", rut_usuario);

      try {
        const response = await apiRequest(
          `/inscripciones/participantes/?rut_usuario=${encodeURIComponent(
            rut_usuario
          )}`
        );

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            toast.error(
              "No autorizado para ver datos del participante. Inicie sesión nuevamente."
            );
          } else {
            toast.error(
              `Error al cargar datos del participante (código ${response.status}).`
            );
          }
          navigate("/listar-participantes");
          return;
        }

        const json = await response.json();
        const raw: any[] = Array.isArray(json)
          ? json
          : ((json as { results?: any[] }).results || []);

        if (raw.length === 0) {
          toast.error("No se encontró inscripción para este participante.");
          navigate("/listar-participantes");
          return;
        }

        const participantData = raw[0];

        // Guardar clave original de inscripción (antes de permitir cambios en el formulario)
        setOriginalRut(participantData.rut_usuario);
        setOriginalCodigoCurso(participantData.codigo_curso);
        setOriginalRutEmpresa(participantData.rut_empresa);

        const codigoCursoNum = Number(participantData.codigo_curso);
        const isIndividual =
          codigoCursoNum >= 1000000 && codigoCursoNum < 2000000;

        let finalRazonSocial: string;
        let finalRutEmpresa: string;

        if (isIndividual) {
          finalRazonSocial = "Empresa Particular";
          finalRutEmpresa = "11.111.111-1";
        } else {
          finalRazonSocial = participantData.razon_social || "";
          finalRutEmpresa = participantData.rut_empresa || "";
        }

        setFormData({
          // Datos del Curso
          codigoCursoSearch: String(participantData.codigo_curso),
          codigo_sence:
            participantData.codigo_sence !== null &&
            participantData.codigo_sence !== undefined
              ? String(participantData.codigo_sence)
              : "",
          codigo_curso: String(participantData.codigo_curso),
          nombre_curso: participantData.nombre_curso || "",
          fecha_inicio: participantData.fecha_inicio || "",
          fecha_fin: participantData.fecha_fin || "",

          // Datos de Empresa
          companySearch: finalRazonSocial,
          razon_social: finalRazonSocial,
          rut_empresa: finalRutEmpresa,

          // Datos del Participante
          rut_usuario: participantData.rut_usuario,
          nombres: participantData.nombres,
          apellidos: participantData.apellidos,
          correo: participantData.correo || "",
          telefono: participantData.telefono || "",
          contrasena: "",
          confirmarContrasena: "",
          id_tipo_usuario: 3,
        });
      } catch (error) {
        console.error("Error al cargar participante:", error);
        toast.error("Error de red al cargar los datos del participante.");
        navigate("/listar-participantes");
      }
    };

    loadParticipant();
  }, [isEditMode, rut_usuario, navigate]);

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });

    // Si es el campo RUT y no estamos en modo edición, buscar usuario existente
    if (name === "rut_usuario" && !isEditMode && value.length >= 9) {
      const rutValidation = validateRut(value);
      if (rutValidation.valid) {
        await fetchUserByRut(value);
      }
    }
  };

  // Nueva función para buscar usuario por RUT y autocompletar
  const fetchUserByRut = async (rut: string) => {
    try {
      const normalizedRut = formatRut(rut);
      const response = await apiRequest(
        `/usuarios/${encodeURIComponent(normalizedRut)}/`
      );

      if (response.ok) {
        const userData = await response.json();
        // Autocompletar solo si es tipo participante (id_tipo_usuario === 3)
        if (userData.id_tipo_usuario === 3) {
          setFormData((prev) => ({
            ...prev,
            nombres: userData.nombres || "",
            apellidos: userData.apellidos || "",
            correo: userData.correo || "",
            telefono: userData.telefono || "",
          }));
          toast.info("Participante encontrado. Datos autocompletados.");
        }
      }
      // Si no existe (404), no hacer nada, el usuario es nuevo
    } catch (error) {
      console.error("Error al buscar usuario:", error);
    }
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData({ ...formData, [name]: Number(value) });
  };

  // --- Lógica de Búsqueda de CURSO ---
  const handleCourseSearchChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const term = e.target.value;
    setFormData((prev) => ({ ...prev, codigoCursoSearch: term }));
    if (term.length > 2) {
      setShowCourseResults(true);
    } else {
      setShowCourseResults(false);
      setCourseSearchResults([]);
    }
  };

  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedCourseSearch(formData.codigoCursoSearch);
    }, 500);
    return () => clearTimeout(timerId);
  }, [formData.codigoCursoSearch]);

  useEffect(() => {
    if (debouncedCourseSearch.length <= 2) {
      setCourseSearchResults([]);
      return;
    }
    const fetchCourses = async () => {
      setIsCourseLoading(true);
      try {
        // OPTIMIZADO: Usar parámetro search en el backend
        const response = await apiRequest(
          `/curso-versiones/?search=${encodeURIComponent(
            debouncedCourseSearch
          )}`
        );

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            toast.error(
              "No autorizado para buscar cursos. Inicie sesión nuevamente."
            );
          } else {
            toast.error(
              `Error al buscar cursos (código ${response.status}).`
            );
          }
          setCourseSearchResults([]);
          return;
        }

        const json = await response.json();
        const rawCursos: any[] = Array.isArray(json)
          ? json
          : (json as { results?: any[] }).results || [];

        // Ya no necesita filtrar client-side, el backend lo hace
        const mapped: Curso[] = rawCursos.map((curso: any) => ({
          codigo_curso: curso.codigo_curso,
          codigo_sence: curso.codigo_sence,
          nombre_curso: curso.nombre_curso,
          fecha_inicio: curso.fecha_inicio || "",
          fecha_fin: curso.fecha_fin || "",
          razon_social: "",
          rut_empresa: "",
        }));

        setCourseSearchResults(mapped);
      } catch (error) {
        console.error("Error al buscar cursos:", error);
        toast.error("Error de red al buscar cursos.");
        setCourseSearchResults([]);
      } finally {
        setIsCourseLoading(false);
      }
    };
    fetchCourses();
  }, [debouncedCourseSearch]);

  // --- Lógica de Búsqueda de EMPRESA (NUEVO) ---
  const handleCompanySearchChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const term = e.target.value;
    // Sincronizar el input de búsqueda Y el campo de razón social
    setFormData((prev) => ({
      ...prev,
      companySearch: term,
      razon_social: term, // El usuario puede estar escribiendo manualmente
      rut_empresa: "", // Limpiar RUT si escribe manualmente
    }));

    if (term.length > 2) {
      setShowCompanyResults(true);
    } else {
      setShowCompanyResults(false);
      setCompanySearchResults([]);
    }
  };

  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedCompanySearch(formData.companySearch);
    }, 500);
    return () => clearTimeout(timerId);
  }, [formData.companySearch]);

  useEffect(() => {
    if (debouncedCompanySearch.length <= 2) {
      setCompanySearchResults([]);
      return;
    }
    const fetchCompanies = async () => {
      setIsCompanyLoading(true);
      try {
        // OPTIMIZADO: Usar parámetro search en el backend
        const response = await apiRequest(
          `/empresas/?search=${encodeURIComponent(
            debouncedCompanySearch
          )}`
        );

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            toast.error(
              "No autorizado para buscar empresas. Inicie sesión nuevamente."
            );
          } else {
            toast.error(
              `Error al buscar empresas (código ${response.status}).`
            );
          }
          setCompanySearchResults([]);
          return;
        }

        const json = await response.json();
        const empresas: Empresa[] = Array.isArray(json)
          ? json
          : (json as { results?: Empresa[] }).results || [];

        // Ya no necesita filtrar client-side, el backend lo hace
        setCompanySearchResults(empresas);
      } catch (error) {
        console.error("Error al buscar empresas:", error);
        toast.error("Error de red al buscar empresas.");
        setCompanySearchResults([]);
      } finally {
        setIsCompanyLoading(false);
      }
    };
    fetchCompanies();
  }, [debouncedCompanySearch]);

  // --- SELECCIÓN DE CURSO (Modificado) ---
  const handleCourseSelect = (course: Curso) => {
    const codigoCursoNum = Number(course.codigo_curso);
    const isIndividual =
      codigoCursoNum >= 1000000 && codigoCursoNum < 2000000;

    let finalRazonSocial = "";
    let finalRutEmpresa = "";
    let finalCompanySearch = "";

    // REGLA: Solo si es individual, autocompletar empresa.
    if (isIndividual) {
      finalRazonSocial = "Empresa Particular";
      finalRutEmpresa = "11.111.111-1";
      finalCompanySearch = "Empresa Particular";
      toast.info(
        "Curso individual seleccionado. Se asignará la 'Empresa Particular'."
      );
    } else {
      // Si no es individual, dejar los campos de empresa como estaban
      // (o vaciarlos si se prefiere, pero mantenerlos es mejor para edición)
      finalRazonSocial = formData.razon_social;
      finalRutEmpresa = formData.rut_empresa;
      finalCompanySearch = formData.companySearch;
    }

    setFormData((prev) => ({
      ...prev,
      // Datos del curso
      codigoCursoSearch: String(course.codigo_curso),
      codigo_sence: String(course.codigo_sence),
      codigo_curso: String(course.codigo_curso),
      nombre_curso: course.nombre_curso,
      fecha_inicio: course.fecha_inicio,
      fecha_fin: course.fecha_fin,
      // Datos de empresa (solo se actualizan si es individual)
      razon_social: finalRazonSocial,
      rut_empresa: finalRutEmpresa,
      companySearch: finalCompanySearch,
    }));
    setShowCourseResults(false);
    setCourseSearchResults([]);
  };

  // --- SELECCIÓN DE EMPRESA (NUEVO) ---
  const handleCompanySelect = (empresa: Empresa) => {
    setFormData((prev) => ({
      ...prev,
      companySearch: empresa.razon_social,
      razon_social: empresa.razon_social,
      rut_empresa: empresa.rut_empresa,
    }));
    setShowCompanyResults(false);
    setCompanySearchResults([]);
  };

  // --- SUBMIT (Modificado con validación) ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // (Validación de contraseña sin cambios)
    const { contrasena, confirmarContrasena } = formData;
    if (contrasena || confirmarContrasena) {
      if (contrasena !== confirmarContrasena) {
        toast.error("Las contraseñas no coinciden.");
        return;
      }
    }
    if (!isEditMode) {
      if (!contrasena || contrasena.length < 6) {
        toast.error("La contraseña es obligatoria (mín. 6 caracteres).");
        return;
      }
    }
    if (isEditMode && contrasena && contrasena.length < 6) {
      toast.error("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    // Validación básica de curso y empresa
    if (!formData.codigo_curso) {
      toast.error("Debe seleccionar un curso para la inscripción.");
      return;
    }
    if (!formData.rut_empresa) {
      toast.error("Debe seleccionar una empresa para la inscripción.");
      return;
    }

    const rutValidation = validateRut(formData.rut_usuario);
    if (!rutValidation.valid) {
      toast.error(rutValidation.message);
      return;
    }

    const normalizedRutUsuario = normalizeRutForApi(formData.rut_usuario);
    const normalizedRutEmpresa = normalizeRutForApi(formData.rut_empresa);

    const codigoCursoInt = parseInt(String(formData.codigo_curso), 10);
    if (Number.isNaN(codigoCursoInt)) {
      toast.error("El código de curso seleccionado no es válido.");
      return;
    }

    // Datos para la tabla 'usuario'
    const usuarioData: any = {
      rut_usuario: normalizedRutUsuario,
      contrasena: formData.contrasena,
      nombres: formData.nombres,
      apellidos: formData.apellidos,
      telefono: formData.telefono || "",
      correo: formData.correo || "",
      id_tipo_usuario: 3,
    };

    // Si no se envía contraseña en edición, la removemos
    if (isEditMode && (!usuarioData.contrasena || usuarioData.contrasena.length === 0)) {
      delete usuarioData.contrasena;
    }

    // Datos para la tabla 'inscripcion'
    const inscripcionData = {
      rut_usuario: normalizedRutUsuario,
      codigo_curso: codigoCursoInt,
      rut_empresa: normalizedRutEmpresa,
    };

    const headers = {
      ...getAuthHeaders(),
      "Content-Type": "application/json",
    };

    setIsSubmitting(true);

    try {
      if (isEditMode) {
        // --- LÓGICA DE ACTUALIZACIÓN (usuario e inscripción) ---
        const targetRut = originalRut
          ? normalizeRutForApi(originalRut)
          : normalizedRutUsuario;

        // 1) Actualizar datos del usuario
        const userResponse = await apiRequest(
          `/usuarios/${encodeURIComponent(targetRut)}/`,
          {
            method: "PATCH",
            withJson: true,
            body: JSON.stringify(usuarioData),
          }
        );

        if (!userResponse.ok) {
          if (userResponse.status === 401 || userResponse.status === 403) {
            toast.error(
              "No autorizado para actualizar el participante. Inicie sesión nuevamente."
            );
          } else if (userResponse.status === 404) {
            toast.error("El participante ya no existe.");
          } else {
            toast.error(
              `Error al actualizar el participante (código ${userResponse.status}).`
            );
          }
          return;
        }

        // 2) Actualizar la inscripción usando la clave compuesta original
        const pathRut = originalRut
          ? normalizeRutForApi(originalRut)
          : normalizedRutUsuario;
        const pathCodigoCurso = originalCodigoCurso ?? codigoCursoInt;
        const pathRutEmpresa = originalRutEmpresa
          ? normalizeRutForApi(originalRutEmpresa)
          : normalizedRutEmpresa;

        const inscripcionResponse = await apiRequest(
          `/inscripciones/${encodeURIComponent(
            pathRut
          )}/${pathCodigoCurso}/${encodeURIComponent(pathRutEmpresa)}/`,
          {
            method: "PATCH",
            withJson: true,
            body: JSON.stringify(inscripcionData),
          }
        );

        if (!inscripcionResponse.ok) {
          if (inscripcionResponse.status === 400) {
            toast.error(
              "Datos inválidos al actualizar la inscripción. Revise los campos obligatorios."
            );
          } else if (
            inscripcionResponse.status === 401 ||
            inscripcionResponse.status === 403
          ) {
            toast.error("No tiene permisos para actualizar inscripciones.");
          } else if (inscripcionResponse.status === 404) {
            toast.error("La inscripción ya no existe.");
          } else {
            toast.error(
              `Error al actualizar la inscripción (código ${inscripcionResponse.status}).`
            );
          }
          return;
        }

        toast.success("Participante e inscripción actualizados correctamente.");
        navigate("/listar-participantes");
      } else {
        // --- LÓGICA DE CREACIÓN ---
        // 1) Crear usuario participante
        const usuarioResponse = await apiRequest(`/usuarios/`, {
          method: "POST",
          withJson: true,
          body: JSON.stringify(usuarioData),
        });

        let usuarioCreado = false;

        if (!usuarioResponse.ok) {
          if (usuarioResponse.status === 401 || usuarioResponse.status === 403) {
            toast.error(
              "No autorizado para crear participantes. Inicie sesión nuevamente."
            );
            return;
          } else if (usuarioResponse.status === 400) {
            // Verificar si el error es por RUT duplicado
            const errorData = await usuarioResponse.json();
            if (errorData.rut_usuario && errorData.rut_usuario[0]?.includes("Ya existe")) {
              toast.info("El participante ya existe. Creando inscripción...");
              // Continuar con la inscripción sin abortar
            } else {
              toast.error(
                "Datos inválidos al crear el participante. Revise los campos obligatorios."
              );
              return;
            }
          } else {
            toast.error(
              `Error al crear el participante (código ${usuarioResponse.status}).`
            );
            return;
          }
        } else {
          usuarioCreado = true;
        }

        // 2) Crear inscripción
        const inscripcionResponse = await apiRequest(`/inscripciones/`, {
          method: "POST",
          withJson: true,
          body: JSON.stringify(inscripcionData),
        });

        if (!inscripcionResponse.ok) {
          // Intentar rollback del usuario creado
          try {
            if (usuarioCreado) {
              await apiRequest(
                `/usuarios/${encodeURIComponent(
                  normalizedRutUsuario
                )}/`,
                {
                  method: "DELETE",
                }
              );
            }
          } catch (rollbackError) {
            console.error(
              "Error al revertir creación de participante:",
              rollbackError
            );
          }

          if (inscripcionResponse.status === 400) {
            toast.error(
              "Datos inválidos al crear la inscripción. Revise los campos obligatorios."
            );
          } else if (
            inscripcionResponse.status === 401 ||
            inscripcionResponse.status === 403
          ) {
            toast.error("No tiene permisos para crear inscripciones.");
          } else {
            toast.error(
              `Error al crear la inscripción (código ${inscripcionResponse.status}).`
            );
          }
          return;
        }

        toast.success("Participante e inscripción creados correctamente.");
        navigate("/listar-participantes");
      }
    } catch (error) {
      console.error("Error al guardar participante/inscripción:", error);
      toast.error(
        "Error de red al guardar la información. Por favor, intente nuevamente."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBulkUpload = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Bulk upload");
  };

  const normalizeRutForApi = (rut: string) => {
    // Usar formatRut para que el RUT tenga el mismo formato que el backend guarda
    return formatRut(rut);
  };

  // REMOVIDO: searchSectionDisabled

  return (
    <div>
      <Header />
      <div className="container mx-auto px-3 py-4 sm:p-4">
        <Card>
          <CardHeader className="bg-primary text-primary-foreground rounded-t-lg">
            <CardTitle>
              {isEditMode
                ? "Editar Participante"
                : "Inscribir Nuevo Participante"}
            </CardTitle>
          </CardHeader>


          {/* --- INICIO: Banner de Modo Edición --- */}
          {isEditMode && (
            <div className="p-4 bg-yellow-100 border-b border-l-4 border-l-yellow-500 border-b-gray-200 text-yellow-800">
              <h3 className="font-bold">Modo de Edición (Admin)</h3>
              <p className="text-sm">
                Estás editando al participante con RUT original:{" "}
                <strong>{originalRut}</strong>
              </p>
            </div>
          )}
          {/* --- FIN: Banner de Modo Edición --- */}

          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* --- Sección de Búsqueda de Curso (AHORA HABILITADA EN EDIT) --- */}
              <fieldset
                // disabled y className removidos
                className="mb-4 relative"
              >
                <Label htmlFor="codigoCursoSearch">Buscar Código Curso</Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id="codigoCursoSearch"
                    name="codigoCursoSearch"
                    value={formData.codigoCursoSearch}
                    onChange={handleCourseSearchChange}
                    placeholder="Ingrese Código Curso o Nombre"
                    autoComplete="off"
                    className="w-full"
                    onFocus={() =>
                      formData.codigoCursoSearch.length > 2 &&
                      setShowCourseResults(true)
                    }
                    onBlur={() => {
                      setTimeout(() => setShowCourseResults(false), 150);
                    }}
                  />
                </div>


                {showCourseResults && (
                  <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg mt-1 max-h-60 overflow-y-auto">
                    {isCourseLoading ? (
                      <div className="p-4 text-center text-muted-foreground">
                        Buscando...
                      </div>
                    ) : courseSearchResults.length > 0 ? (
                      courseSearchResults.map((course) => (
                        <div
                          key={course.codigo_curso}
                          className="p-3 hover:bg-muted cursor-pointer"
                          onMouseDown={() => handleCourseSelect(course)}
                        >
                          <p className="font-semibold">
                            {course.nombre_curso}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Código: {course.codigo_curso}
                          </p>
                        </div>
                      ))
                    ) : (
                      <div className="p-4 text-center text-muted-foreground">
                        No se encontraron resultados.
                      </div>
                    )}
                  </div>
                )}
              </fieldset>

              {/* Campos del Curso (ReadOnly) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <Label htmlFor="codigo_sence">Código Sence</Label>
                  <Input
                    id="codigo_sence"
                    name="codigo_sence"
                    value={formData.codigo_sence}
                    readOnly
                    className="text-muted-foreground"
                  />
                </div>
                <div>
                  <Label htmlFor="codigo_curso">Código del Curso</Label>
                  <Input
                    id="codigo_curso"
                    name="codigo_curso"
                    value={formData.codigo_curso}
                    readOnly
                    className="text-muted-foreground"
                  />
                </div>
                <div>
                  <Label htmlFor="nombre_curso">Nombre del curso</Label>
                  <Input
                    id="nombre_curso"
                    name="nombre_curso"
                    value={formData.nombre_curso}
                    readOnly
                    className="text-muted-foreground"
                  />
                </div>
              </div>

              <hr className="my-4" />
              <h3 className="text-lg font-semibold mb-4">
                Datos del Participante (Tabla 'usuario')
              </h3>

              {/* Campos del Participante (RUT AHORA HABILITADO EN EDIT) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <Label htmlFor="rut_usuario">Rut Participante</Label>
                  <Input
                    id="rut_usuario"
                    name="rut_usuario"
                    value={formData.rut_usuario}
                    onChange={handleChange}
                    placeholder="11.111.111-1"
                    required
                    disabled={isEditMode}
                    className={isEditMode ? "bg-muted text-muted-foreground" : ""}
                  />
                </div>
                <div>
                  <Label htmlFor="nombres">Nombres</Label>
                  <Input
                    id="nombres"
                    name="nombres"
                    value={formData.nombres}
                    onChange={handleChange}
                    placeholder="Ej: Juan Carlos"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="apellidos">Apellidos</Label>
                  <Input
                    id="apellidos"
                    name="apellidos"
                    value={formData.apellidos}
                    onChange={handleChange}
                    placeholder="Ej: Martinez Pizarro"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <Label htmlFor="correo">Correo</Label>
                  <Input
                    id="correo"
                    name="correo"
                    type="email"
                    value={formData.correo}
                    onChange={handleChange}
                    placeholder="ejemplo@gmail.com"
                  />
                </div>
                <div>
                  <Label htmlFor="telefono">Teléfono</Label>
                  <Input
                    id="telefono"
                    name="telefono"
                    value={formData.telefono}
                    onChange={handleChange}
                    placeholder="+56912345678"
                  />
                </div>
              </div>

              {/* Sección de Contraseña (sin cambios) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <Label htmlFor="contrasena">
                    Clave{" "}
                    {isEditMode && (
                      <span className="text-xs text-muted-foreground">
                        (Dejar en blanco para no cambiar)
                      </span>
                    )}
                  </Label>
                  <Input
                    id="contrasena"
                    name="contrasena"
                    type="password"
                    value={formData.contrasena}
                    onChange={handleChange}
                    placeholder="syc + PrimerApellido + 123"
                    required={!isEditMode}
                  />
                </div>
                <div>
                  <Label htmlFor="confirmarContrasena">
                    Confirmar Clave{" "}
                    {isEditMode && (
                      <span className="text-xs text-muted-foreground">
                        (Dejar en blanco para no cambiar)
                      </span>
                    )}
                  </Label>
                  <Input
                    id="confirmarContrasena"
                    name="confirmarContrasena"
                    type="password"
                    value={formData.confirmarContrasena}
                    onChange={handleChange}
                    placeholder="Repetir clave"
                    required={!isEditMode}
                  />
                </div>
                <div>
                  <Label htmlFor="id_tipo_usuario">Tipo de Usuario</Label>
                  <Select
                    name="id_tipo_usuario"
                    value={String(formData.id_tipo_usuario)}
                    onValueChange={(value) =>
                      handleSelectChange("id_tipo_usuario", value)
                    }
                    disabled
                  >
                    <SelectTrigger
                      id="id_tipo_usuario"
                      className="text-muted-foreground"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="3">Participante</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <hr className="my-4" />
              <h3 className="text-lg font-semibold mb-4">
                Datos de Inscripción (Empresa)
              </h3>

              {/* --- NUEVO: Buscador de Empresa --- */}
              <fieldset className="mb-4 relative">
                <Label htmlFor="companySearch">Buscar Empresa</Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id="companySearch"
                    name="companySearch"
                    value={formData.companySearch}
                    onChange={handleCompanySearchChange}
                    placeholder="Ingrese RUT o Razón Social"
                    autoComplete="off"
                    className="w-full"
                    onFocus={() =>
                      formData.companySearch.length > 2 &&
                      setShowCompanyResults(true)
                    }
                    onBlur={() => {
                      setTimeout(() => setShowCompanyResults(false), 150);
                    }}
                  />
                </div>
                {showCompanyResults && (
                  <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg mt-1 max-h-60 overflow-y-auto">
                    {isCompanyLoading ? (
                      <div className="p-4 text-center text-muted-foreground">
                        Buscando...
                      </div>
                    ) : companySearchResults.length > 0 ? (
                      companySearchResults.map((empresa) => (
                        <div
                          key={empresa.rut_empresa}
                          className="p-3 hover:bg-muted cursor-pointer"
                          onMouseDown={() => handleCompanySelect(empresa)}
                        >
                          <p className="font-semibold">
                            {empresa.razon_social}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            RUT: {empresa.rut_empresa}
                          </p>
                        </div>
                      ))
                    ) : (
                      <div className="p-4 text-center text-muted-foreground">
                        No se encontraron resultados.
                      </div>
                    )}
                  </div>
                )}
              </fieldset>
              
              {/* --- Campos de Empresa (AHORA EDITABLES) --- */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <Label htmlFor="razon_social">Empresa</Label>
                  <Input
                    id="razon_social"
                    name="razon_social"
                    value={formData.razon_social}
                    onChange={handleChange} // Ahora editable
                    placeholder="Razón Social"
                    // readOnly y className removidos
                  />
                </div>
                <div>
                  <Label htmlFor="rut_empresa">RUT Empresa (Inscripción)</Label>
                  <Input
                    id="rut_empresa"
                    name="rut_empresa"
                    value={formData.rut_empresa}
                    onChange={handleChange} // Ahora editable
                    placeholder="RUT"
                    // readOnly y className removidos
                  />
                </div>
              </div>

              {/* --- Fechas (siguen siendo de solo lectura desde el curso) --- */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <Label htmlFor="fecha_inicio">Fecha de inicio (Curso)</Label>
                  <Input
                    id="fecha_inicio"
                    name="fecha_inicio"
                    type="date"
                    value={formData.fecha_inicio}
                    readOnly
                    className="text-muted-foreground"
                  />
                </div>
                <div>
                  <Label htmlFor="fecha_fin">Fecha de termino (Curso)</Label>
                  <Input
                    id="fecha_fin"
                    name="fecha_fin"
                    type="date"
                    value={formData.fecha_fin}
                    readOnly
                    className="text-muted-foreground"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
                <Button type="submit" disabled={isSubmitting} className="flex-1">
                  {isSubmitting
                    ? "Guardando..."
                    : isEditMode
                    ? "Actualizar Participante"
                    : "Inscribir Participante"}
                </Button>
                
                {/* Botón de Historial - Solo visible en modo edición */}
                {isEditMode && formData.rut_usuario && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate(`/historial-participante/${formData.rut_usuario}`)}
                    className="flex items-center gap-2"
                  >
                    <History className="w-4 h-4" />
                    Ver Historial
                  </Button>
                )}
              </div>
            </form>


            {/* (Subida Masiva sin cambios) */}
            {!isEditMode && (
              <div className="mt-8 pt-8 border-t">
                <h3 className="text-lg font-semibold mb-4">Subida Masiva (.csv)</h3>
                <form onSubmit={handleBulkUpload} className="space-y-4">
                  <Input
                    type="file"
                    accept=".csv"
                    name="fileContacts"
                    required
                  />
                  <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
                    <Button type="submit" className="w-full sm:w-auto">
                      Registrar Excel
                    </Button>
                    <Button type="button" variant="outline" className="w-full sm:w-auto">
                      Plantilla de Ejemplo
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default RegisterParticipants;