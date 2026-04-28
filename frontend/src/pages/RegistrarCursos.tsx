// author: Javier Loncon Barria
// author: Vicente Renato Scheihing Rosas <vicente.scheihing@gmail.com>
// Updated: 2026-01-23 - Removed mock data, added dynamic API loading
// Updated: 2026-02-18 - Fixed autocomplete UX issues
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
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
import Footer from "@/components/Layout/Footer";
import { toast } from "sonner";
import { cn, getAuthHeaders } from "@/lib/utils";
import { API_BASE_URL } from "@/lib/apiConfig";
import { apiRequest } from "@/lib/apiClient";
import { CourseType, getCourseTypeFromCodigo } from "@/utils/course";

interface Categoria {
  categoria_id: number;
  nombre_categoria: string;
}

interface CourseCatalog {
  codigo_sence: number;
  nombre_curso: string;
  categoria_id: number;
}

interface CourseVersion extends CourseCatalog {
  codigo_curso: number;
  modalidad: string;
  fecha_inicio: string;
  fecha_fin: string;
}

const RegistrarCurso = () => {
  const { codigo_curso: codigoCursoFromUrl } = useParams<{
    codigo_curso: string;
  }>();
  const isEditMode = Boolean(codigoCursoFromUrl);
  const navigate = useNavigate();

  const [courseType, setCourseType] = useState<CourseType | "">("");
  const [formData, setFormData] = useState({
    codigo_sence: "",
    codigo_curso: "",
    nombre_curso: "",
    modalidad: "E-Learning Sincrónico",
    categoria_id: "",
    fecha_inicio: "",
    fecha_fin: "",
  });

  const [nameSuggestions, setNameSuggestions] = useState<CourseCatalog[]>([]);
  const [senceSuggestions, setSenceSuggestions] = useState<CourseCatalog[]>([]);
  const [allCategorias, setAllCategorias] = useState<Categoria[]>([]);
  const [allCourseCatalogs, setAllCourseCatalogs] = useState<CourseCatalog[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  
  // Refs para manejo de dropdown
  const nameDropdownRef = useRef<HTMLDivElement>(null);
  const senceDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [categoriasRes, cursosRes] = await Promise.all([
          apiRequest(`/categorias/`),
          apiRequest(`/cursos/`)
        ]);

        if (categoriasRes.ok) {
          const categoriasData = await categoriasRes.json();
          // El endpoint puede devolver paginación: { count, results: [...] }
          const lista = Array.isArray(categoriasData)
            ? categoriasData
            : (categoriasData.results ?? []);
          setAllCategorias(lista);
        } else {
          toast.error("Error al cargar categorías");
        }

        if (cursosRes.ok) {
          const cursosData = await cursosRes.json();
          setAllCourseCatalogs(cursosData.results || cursosData);
        } else {
          toast.error("Error al cargar catálogo de cursos");
        }
      } catch (error) {
        console.error("Error cargando datos iniciales:", error);
        toast.error("Error de red al cargar datos iniciales");
      } finally {
        setIsLoadingData(false);
      }
    };

    loadInitialData();
  }, []);

  useEffect(() => {
    const loadCourse = async () => {
      if (!isEditMode || !codigoCursoFromUrl) return;

      try {
        const response = await apiRequest(
          `/curso-versiones/${codigoCursoFromUrl}/`
        );

        if (!response.ok) {
          if (response.status === 404) {
            toast.error("Error: No se encontró la versión del curso.");
          } else if (response.status === 401 || response.status === 403) {
            toast.error("No autorizado para editar este curso.");
          } else {
            toast.error(
              `Error al cargar datos del curso (código ${response.status}).`
            );
          }
          navigate("/listar-cursos");
          return;
        }

        const courseData: CourseVersion & {
          categoria_nombre?: string;
        } = await response.json();

        const detectedType: CourseType = getCourseTypeFromCodigo(
          courseData.codigo_curso
        );

        const matchedCategoria = allCategorias.find(
          (cat) => cat.nombre_categoria === courseData.categoria_nombre
        );

        setCourseType(detectedType);
        setFormData({
          codigo_sence: String(courseData.codigo_sence),
          codigo_curso: String(courseData.codigo_curso),
          nombre_curso: courseData.nombre_curso,
          modalidad: courseData.modalidad,
          categoria_id: matchedCategoria
            ? String(matchedCategoria.categoria_id)
            : "",
          fecha_inicio: courseData.fecha_inicio,
          fecha_fin: courseData.fecha_fin,
        });
      } catch (error) {
        console.error("Error al cargar curso:", error);
        toast.error("Error de red al cargar los datos del curso.");
        navigate("/listar-cursos");
      }
    };

    loadCourse();
  }, [isEditMode, codigoCursoFromUrl, navigate, allCategorias]);

  // Cerrar dropdown al hacer click fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        nameDropdownRef.current &&
        !nameDropdownRef.current.contains(event.target as Node)
      ) {
        setNameSuggestions([]);
      }
      if (
        senceDropdownRef.current &&
        !senceDropdownRef.current.contains(event.target as Node)
      ) {
        setSenceSuggestions([]);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced search para mejor rendimiento
  const debouncedSearch = useCallback(
    (() => {
      let timeoutId: number;
      return (searchTerm: string, searchType: "name" | "sence") => {
        clearTimeout(timeoutId);
        timeoutId = window.setTimeout(() => {
          if (searchTerm.length <= 2) {
            setNameSuggestions([]);
            setSenceSuggestions([]);
            return;
          }

          if (searchType === "name") {
            const filtered = allCourseCatalogs
              .filter((course) =>
                course.nombre_curso.toLowerCase().includes(searchTerm.toLowerCase())
              )
              .slice(0, 10); // Limitar a 10 sugerencias
            setNameSuggestions(filtered);
            setSenceSuggestions([]);
          } else {
            const filtered = allCourseCatalogs
              .filter((course) =>
                course.codigo_sence.toString().includes(searchTerm)
              )
              .slice(0, 10);
            setSenceSuggestions(filtered);
            setNameSuggestions([]);
          }
        }, 300); // 300ms debounce
      };
    })(),
    [allCourseCatalogs]
  );

  // --- CAMBIO: handleChange actualizado con debounce ---
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    if (isEditMode) {
      setFormData((prev) => ({ ...prev, [name]: value }));
      return;
    }

    if (name === "nombre_curso") {
      setFormData((prev) => ({
        ...prev,
        nombre_curso: value,
      }));
      debouncedSearch(value, "name");
    } else if (name === "codigo_sence") {
      setFormData((prev) => ({
        ...prev,
        codigo_sence: value,
      }));
      debouncedSearch(value, "sence");
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  // Manejar teclas especiales (ESC para cerrar)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setNameSuggestions([]);
      setSenceSuggestions([]);
    }
  };

  const handleSelectChange = (
    name: "modalidad" | "categoria_id",
    value: string
  ) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // --- CAMBIO: handleCourseTypeChange (limpia ambos) ---
  const handleCourseTypeChange = (value: string) => {
    setFormData({
      codigo_sence: "",
      codigo_curso: "",
      nombre_curso: "",
      modalidad: "E-Learning Sincrónico",
      categoria_id: "",
      fecha_inicio: "",
      fecha_fin: "",
    });
    setNameSuggestions([]);
    setSenceSuggestions([]);
    setCourseType(value as CourseType);
  };

  // --- CAMBIO: handleSuggestionClick (rellena campos) ---
  const handleSuggestionClick = (course: CourseCatalog) => {
    setFormData((prev) => ({
      ...prev,
      nombre_curso: course.nombre_curso,
      codigo_sence: String(course.codigo_sence),
      categoria_id: String(course.categoria_id),
      codigo_curso: "", // Aún debe ser ingresado
    }));
    setNameSuggestions([]);
    setSenceSuggestions([]);
  };

  // Función de validación del formulario
  const validateForm = (): boolean => {
    // Validar tipo de curso seleccionado
    if (!isEditMode && !courseType) {
      toast.error("Debe seleccionar un tipo de curso");
      return false;
    }

    // Validar nombre del curso
    if (!formData.nombre_curso.trim()) {
      toast.error("El nombre del curso es obligatorio");
      return false;
    }
    if (formData.nombre_curso.trim().length < 3) {
      toast.error("El nombre del curso debe tener al menos 3 caracteres");
      return false;
    }

    // Validar código SENCE para cursos SENCE
    if (courseType === "sence" && !isEditMode) {
      if (!formData.codigo_sence) {
        toast.error("El código SENCE es obligatorio para cursos SENCE");
        return false;
      }
      const codigoSenceNum = parseInt(formData.codigo_sence);
      if (isNaN(codigoSenceNum) || codigoSenceNum <= 0) {
        toast.error("El código SENCE debe ser un número válido mayor a 0");
        return false;
      }
      if (formData.codigo_sence.length < 8 || formData.codigo_sence.length > 12) {
        toast.error("El código SENCE debe tener entre 8 y 12 dígitos");
        return false;
      }
    }

    // Validar categoría
    if (!formData.categoria_id) {
      toast.error("Debe seleccionar una categoría");
      return false;
    }

    // Validar modalidad
    if (!formData.modalidad) {
      toast.error("Debe seleccionar una modalidad");
      return false;
    }

    // Validar fechas
    if (!formData.fecha_inicio) {
      toast.error("La fecha de inicio es obligatoria");
      return false;
    }
    if (!formData.fecha_fin) {
      toast.error("La fecha de término es obligatoria");
      return false;
    }

    // Validar que fecha fin sea posterior a fecha inicio
    const fechaInicio = new Date(formData.fecha_inicio);
    const fechaFin = new Date(formData.fecha_fin);
    if (fechaFin <= fechaInicio) {
      toast.error("La fecha de término debe ser posterior a la fecha de inicio");
      return false;
    }

    // Validar que las fechas no sean muy antiguas (más de 10 años atrás)
    const haceUnDecada = new Date();
    haceUnDecada.setFullYear(haceUnDecada.getFullYear() - 10);
    if (fechaInicio < haceUnDecada) {
      toast.error("La fecha de inicio no puede ser de hace más de 10 años");
      return false;
    }

    // Validar código de curso para cursos SENCE en modo creación
    if (courseType === "sence" && !isEditMode && formData.codigo_curso) {
      const codigoCursoNum = parseInt(formData.codigo_curso);
      if (isNaN(codigoCursoNum) || codigoCursoNum <= 0) {
        toast.error("El código de curso debe ser un número válido mayor a 0");
        return false;
      }
    }

    return true;
  };

  // --- (handleSubmit sin cambios) ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validar formulario antes de enviar
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      if (isEditMode) {
        // --- LÓGICA DE ACTUALIZACIÓN ---
        const cursoData = {
          codigo_sence: parseInt(formData.codigo_sence),
          nombre_curso: formData.nombre_curso,
          modalidad: formData.modalidad,
          categoria_id: parseInt(formData.categoria_id),
        };
        const versionCursoData = {
          codigo_curso: parseInt(formData.codigo_curso),
          codigo_sence: parseInt(formData.codigo_sence),
          fecha_inicio: formData.fecha_inicio,
          fecha_fin: formData.fecha_fin,
        };
        const submissionData = {
          courseType: courseType,
          isNewCourse: false,
          versionCursoData,
          cursoData,
        };
        const response = await apiRequest(
          `/actualizar-version-curso/${formData.codigo_curso}/`,
          {
            method: "PUT",
            withJson: true,
            body: JSON.stringify(submissionData),
          }
        );

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            toast.error("No autorizado para actualizar este curso.");
          } else if (response.status === 404) {
            toast.error("La versión de curso ya no existe.");
          } else {
            toast.error(
              `Error al actualizar el curso (código ${response.status}).`
            );
          }
          return;
        }

        toast.success("Curso actualizado exitosamente");
        navigate("/listar-cursos");
      } else {
        // --- LÓGICA DE CREACIÓN ---
        // Verificar si el curso existe en el catálogo
        const cursoExistente = formData.codigo_sence
          ? allCourseCatalogs.find(
              (c) => c.codigo_sence === parseInt(formData.codigo_sence)
            )
          : null;
        
        const isNewCourse = !cursoExistente;
        const finalCourseType = isNewCourse ? courseType : "sence";

        const versionCursoData = {
          codigo_curso:
            finalCourseType === "sence" && formData.codigo_curso
              ? parseInt(formData.codigo_curso)
              : undefined,
          codigo_sence: !isNewCourse
            ? parseInt(formData.codigo_sence)
            : undefined,
          fecha_inicio: formData.fecha_inicio,
          fecha_fin: formData.fecha_fin,
        };
        const cursoData = isNewCourse
          ? {
            codigo_sence:
              finalCourseType === "sence" && formData.codigo_sence
                ? parseInt(formData.codigo_sence)
                : undefined,
            nombre_curso: formData.nombre_curso,
            modalidad: formData.modalidad,
            categoria_id: parseInt(formData.categoria_id),
          }
          : undefined;

        const submissionData = {
          courseType: finalCourseType,
          isNewCourse,
          versionCursoData,
          cursoData,
        };
        const response = await apiRequest(
          `/registrar-nuevo-curso/`,
          {
            method: "POST",
            withJson: true,
            body: JSON.stringify(submissionData),
          }
        );

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            toast.error("No autorizado para crear cursos.");
          } else {
            toast.error(
              `Error al registrar el curso (código ${response.status}).`
            );
          }
          return;
        }

        const responseData: { codigo_curso: number } = await response.json();
        toast.success(
          `¡Curso creado! Nuevo Código Curso: ${responseData.codigo_curso}`
        );
        navigate("/listar-cursos");
      }
    } catch (error) {
      console.error("Error al enviar:", error);
      toast.error("Error al registrar el curso. Revisa la consola.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingData) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <div className="container mx-auto p-4 flex-grow flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Cargando datos...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      {/* AGREGADO: flex-grow para empujar el footer */}
      <div className="container mx-auto p-4 flex-grow">
        <Card>
          <CardHeader className="bg-primary text-primary-foreground">
            <CardTitle>
              {isEditMode ? "Editar Curso" : "Registrar Nuevo Curso y Versión"}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* (Banner de Modo Edición sin cambios) */}
              {isEditMode && (
                <div className="mb-6 p-4 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 rounded">
                  <h3 className="font-bold">Modo de Edición (Admin)</h3>
                  <p>
                    Estás editando el curso:{" "}
                    <strong>{formData.nombre_curso}</strong> (Cód. Curso:{" "}
                    {formData.codigo_curso})
                  </p>
                </div>
              )}

              {/* (Selección de Tipo de Curso sin cambios) */}
              {!isEditMode && (
                <fieldset disabled={isSubmitting}>
                  <h3 className="text-lg font-semibold mb-4">
                    1. Tipo de Curso
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <Label htmlFor="courseType">
                        Seleccione el tipo de curso
                      </Label>
                      <Select
                        name="courseType"
                        value={courseType}
                        onValueChange={handleCourseTypeChange}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger id="courseType">
                          <SelectValue placeholder="Seleccione un tipo..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="sence">
                            Curso SENCE (con código)
                          </SelectItem>
                          <SelectItem value="no_sence_empresa">
                            Curso Empresa (Sin SENCE)
                          </SelectItem>
                          <SelectItem value="individual">
                            Curso Individual (Particular)
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </fieldset>
              )}

              {/* Mostrar si 'courseType' está seteado O si es modo edición */}
              {(courseType || isEditMode) && (
                <fieldset disabled={isSubmitting}>
                  {/* --- DATOS PRINCIPALES --- */}
                  <fieldset>
                    <h3 className="text-lg font-semibold mb-4">
                      {isEditMode ? "Datos Principales" : "2. Datos Principales"}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      {/* (Banner informativo sin cambios) */}
                      {!isEditMode &&
                        (courseType === "individual" ||
                          courseType === "no_sence_empresa") && (
                          <div className="p-3 bg-blue-100 text-blue-800 border-l-4 border-blue-500 rounded-md md:col-span-2">
                            Si el curso no es SENCE, los campos de Nombre del
                            Curso y Categoría deben se completaran automaticamente con el codigo 1.000.000 para Individuales y 2.000.000 para Empresas.
                          </div>
                        )}

                      {/* --- CAMPO NOMBRE (Con autocompletado mejorado) --- */}
                      <div className="md:col-span-2 relative">
                        <Label htmlFor="nombre_curso">Nombre del Curso</Label>
                        <Input
                          id="nombre_curso"
                          name="nombre_curso"
                          value={formData.nombre_curso}
                          onChange={handleChange}
                          onKeyDown={handleKeyDown}
                          placeholder="Escriba el nombre del curso (puede ser nuevo o existente)"
                          required
                          autoComplete="off"
                          disabled={isSubmitting}
                          aria-autocomplete="list"
                          aria-expanded={nameSuggestions.length > 0}
                        />
                        {/* Ayuda contextual */}
                        <p className="text-xs text-muted-foreground mt-1">
                          💡 Escriba libremente para crear un curso nuevo, o seleccione uno existente de las sugerencias
                        </p>
                        
                        {/* Dropdown de sugerencias mejorado */}
                        {nameSuggestions.length > 0 && !isEditMode && (
                          <div
                            ref={nameDropdownRef}
                            className="absolute z-50 w-full bg-card border rounded-md shadow-lg mt-1 max-h-80 overflow-hidden"
                          >
                            {/* Opción para crear nuevo */}
                            <div
                              className="p-3 bg-primary/10 border-b font-medium cursor-pointer hover:bg-primary/20 transition-colors"
                              onClick={() => setNameSuggestions([])}
                            >
                              ✨ Crear nuevo curso: <strong>"{formData.nombre_curso}"</strong>
                            </div>
                            
                            {/* Separador */}
                            <div className="text-xs text-muted-foreground px-3 py-2 bg-muted/50 border-b">
                              O seleccione uno existente:
                            </div>
                            
                            {/* Lista de sugerencias */}
                            <div className="max-h-60 overflow-y-auto">
                              {nameSuggestions.map((course) => (
                                <div
                                  key={course.codigo_sence}
                                  className="p-3 hover:bg-muted cursor-pointer transition-colors border-b last:border-b-0"
                                  onClick={() => handleSuggestionClick(course)}
                                >
                                  <div className="font-medium">{course.nombre_curso}</div>
                                  <div className="text-xs text-muted-foreground mt-1">
                                    SENCE: {course.codigo_sence}
                                  </div>
                                </div>
                              ))}
                            </div>
                            
                            {/* Footer con info adicional */}
                            <div className="text-xs text-center p-2 bg-muted/30 text-muted-foreground border-t">
                              Mostrando {nameSuggestions.length} resultado{nameSuggestions.length !== 1 ? 's' : ''} • Presione ESC para cerrar
                            </div>
                          </div>
                        )}
                      </div>

                      {/* --- Mostrar campos de ID SENCE (SOLO EN MODO CREACIÓN) --- */}
                      {courseType === "sence" && !isEditMode && (
                        <>
                          {/* --- CAMPO SENCE (Con autocompletado mejorado) --- */}
                          <div className="relative">
                            <Label htmlFor="codigo_sence">
                              Código Sence
                            </Label>
                            <Input
                              id="codigo_sence"
                              name="codigo_sence"
                              type="number"
                              value={formData.codigo_sence}
                              onChange={handleChange}
                              onKeyDown={handleKeyDown}
                              placeholder="Escriba para buscar o ingresar nuevo"
                              required
                              autoComplete="off"
                              disabled={isSubmitting}
                              aria-autocomplete="list"
                              aria-expanded={senceSuggestions.length > 0}
                            />
                            
                            {/* Dropdown de sugerencias mejorado */}
                            {senceSuggestions.length > 0 && !isEditMode && (
                              <div
                                ref={senceDropdownRef}
                                className="absolute z-50 w-full bg-card border rounded-md shadow-lg mt-1 max-h-80 overflow-hidden"
                              >
                                {/* Opción para crear nuevo */}
                                <div
                                  className="p-3 bg-primary/10 border-b font-medium cursor-pointer hover:bg-primary/20 transition-colors"
                                  onClick={() => setSenceSuggestions([])}
                                >
                                  ✨ Usar código nuevo: <strong>{formData.codigo_sence}</strong>
                                </div>
                                
                                {/* Separador */}
                                <div className="text-xs text-muted-foreground px-3 py-2 bg-muted/50 border-b">
                                  O seleccione uno existente:
                                </div>
                                
                                {/* Lista de sugerencias */}
                                <div className="max-h-60 overflow-y-auto">
                                  {senceSuggestions.map((course) => (
                                    <div
                                      key={course.codigo_sence}
                                      className="p-3 hover:bg-muted cursor-pointer transition-colors border-b last:border-b-0"
                                      onClick={() => handleSuggestionClick(course)}
                                    >
                                      <div className="font-medium">{course.codigo_sence}</div>
                                      <div className="text-xs text-muted-foreground mt-1">
                                        {course.nombre_curso}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                                
                                {/* Footer */}
                                <div className="text-xs text-center p-2 bg-muted/30 text-muted-foreground border-t">
                                  {senceSuggestions.length} resultado{senceSuggestions.length !== 1 ? 's' : ''} • ESC para cerrar
                                </div>
                              </div>
                            )}
                          </div>
                          <div>
                            <Label htmlFor="codigo_curso">
                              Código Curso (Versión)
                            </Label>
                            <Input
                              id="codigo_curso"
                              name="codigo_curso"
                              type="number"
                              value={formData.codigo_curso}
                              onChange={handleChange}
                              placeholder="ID único de esta versión"
                              required
                              disabled={isSubmitting} // Editable
                            />
                          </div>
                        </>
                      )}

                      {/* (Campos ID en Modo Edición) */}
                      {isEditMode && (
                        <>
                          <div>
                            <Label htmlFor="codigo_sence">
                              Código Sence
                            </Label>
                            <Input
                              id="codigo_sence"
                              name="codigo_sence"
                              type="number"
                              value={formData.codigo_sence}
                              onChange={handleChange}
                              required
                              disabled={isSubmitting} // Editable
                              className={cn(courseType !== 'sence' && "text-muted-foreground")}
                            />
                          </div>
                          <div>
                            <Label htmlFor="codigo_curso">
                              Código Curso (Versión)
                            </Label>
                            <Input
                              id="codigo_curso"
                              name="codigo_curso"
                              type="number"
                              value={formData.codigo_curso}
                              onChange={handleChange}
                              required
                              disabled={isSubmitting} // Editable
                              className={cn(courseType !== 'sence' && "text-muted-foreground")}
                            />
                          </div>
                        </>
                      )}
                      {/* --- ================== FIN DE LA CORRECCIÓN ================== --- */}


                      {/* --- CAMBIO: Lógica 'disabled' actualizada --- */}
                      <div>
                        <Label htmlFor="modalidad">Modalidad</Label>
                        <Select
                          name="modalidad"
                          value={formData.modalidad}
                          onValueChange={(value) =>
                            handleSelectChange("modalidad", value)
                          }
                          disabled={isSubmitting}
                        >
                          {/* ... (SelectItems) ... */}
                          <SelectTrigger id="modalidad">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="E-Learning Sincrónico">
                              E-Learning Sincrónico
                            </SelectItem>
                            <SelectItem value="E-Learning Asincrónico">
                              E-Learning Asincrónico
                            </SelectItem>
                            <SelectItem value="Curso Presencial">
                              Curso Presencial
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="categoria_id">Categoría</Label>
                        <Select
                          name="categoria_id"
                          value={formData.categoria_id}
                          onValueChange={(value) =>
                            handleSelectChange("categoria_id", value)
                          }
                          disabled={isSubmitting}
                        >
                          <SelectTrigger id="categoria_id">
                            <SelectValue placeholder="Seleccione una categoría..." />
                          </SelectTrigger>
                          <SelectContent>
                            {allCategorias.map((cat) => (
                              <SelectItem
                                key={cat.categoria_id}
                                value={String(cat.categoria_id)}
                              >
                                {cat.nombre_categoria}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </fieldset>

                  <hr />

                  {/* (Fechas de la Versión sin cambios) */}
                  <fieldset>
                    <h3 className="text-lg font-semibold mb-4">
                      {isEditMode
                        ? "Fechas de la Versión"
                        : "3. Fechas de la Versión"}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <Label htmlFor="fecha_inicio">
                          Fecha de inicio (Versión)
                        </Label>
                        <Input
                          id="fecha_inicio"
                          name="fecha_inicio"
                          type="date"
                          value={formData.fecha_inicio}
                          onChange={handleChange}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="fecha_fin">
                          Fecha de término (Versión)
                        </Label>
                        <Input
                          id="fecha_fin"
                          name="fecha_fin"
                          type="date"
                          value={formData.fecha_fin}
                          onChange={handleChange}
                          required
                        />
                      </div>
                    </div>
                  </fieldset>

                  {/* (Botón de Submit sin cambios) */}
                  <Button
                    type="submit"
                    className="w-full md:w-auto"
                    disabled={isSubmitting}
                  >
                    {isSubmitting
                      ? "Registrando..."
                      : isEditMode
                        ? "Actualizar Curso"
                        : "Registrar Nueva Versión"}
                  </Button>
                </fieldset>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  );
};

export default RegistrarCurso;