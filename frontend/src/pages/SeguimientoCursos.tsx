// author: Javier Loncon Barria
import React, { useState, useEffect, useRef, useCallback } from "react";

import { useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import Header from "@/components/Layout/Header";
import StepProgressBar from "@/components/ui/step-progress-bar";
import SeguimientoDatosEmpresa from "@/components/seguimiento/SeguimientoDatosEmpresa";
import SeguimientoOrdenCompra from "@/components/seguimiento/SeguimientoOrdenCompra";
import SeguimientoDatosSence from "@/components/seguimiento/SeguimientoDatosSence";
import SeguimientoDeclaracionJurada from "@/components/seguimiento/SeguimientoDeclaracionJurada";
import SeguimientoPagoFinalizacion from "@/components/seguimiento/SeguimientoPagoFinalizacion";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/apiClient";
import { getAuthHeaders } from "@/lib/utils";
import { API_BASE_URL } from "@/lib/apiConfig";
import { cleanRut, validateRut, formatRut } from "@/utils/rutValidation";
import { Upload, Eye, Trash2 } from "lucide-react";

import {
  getPaymentStatusFromAmounts,
  CourseStatus,
  PaymentStatus,
  isCursoActivo,
  isCursoFinalizado,
} from "@/utils/course";
import {
  FormDataState,
  generateGlosa,
  buildRegistroPayloadFromFormData,
} from "@/utils/seguimientoRegistro";

// Asegúrate de que la importación de tu DB simulada sea correcta
// --- Simulación de Datos de BD (Empresas y Participantes) ---
type Empresa = {
  rut_empresa: string;
  razon_social: string;
};

type Participante = {
  rut_usuario: string;
  nombres: string;
  apellidos: string;
  id_tipo_usuario: number;
};

// --- NUEVO: Tipo para Cursos ---
type CursoBD = {
  codigo_sence: string;
  nombre_curso: string;
  modalidad:
    | "E-Learning Sincrónico"
    | "E-Learning Asincrónico"
    | "Curso Presencial";
};

type SearchResult = {
  rut: string;
  nombre: string;
};

type RegistroDocumentoTipo =
  | "DJ"
  | "OC"
  | "FACTURA"
  | "INFORME_CIERRE"
  | "OTRO";

type RegistroDocumento = {
  id: number;
  id_registro: number;
  tipo_documento: RegistroDocumentoTipo;
  file_path: string;
  original_name: string;
  uploaded_at: string;
  file_url: string | null;
};

type DocumentoRowProps = {
  label: string;
  tipo: RegistroDocumentoTipo;
  documentos: RegistroDocumento[];
  onUpload: (tipo: RegistroDocumentoTipo, file: File) => void;
  onView?: (doc: RegistroDocumento) => void;
  onDelete?: (doc: RegistroDocumento) => void;
  disabled?: boolean;
};

const DocumentoRow = ({
  label,
  tipo,
  documentos,
  onUpload,
  onView,
  onDelete,
  disabled,
}: DocumentoRowProps) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleClickUpload = () => {
    if (disabled) return;
    inputRef.current?.click();
  };

  const handleChangeFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpload(tipo, file);
    }
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const hasDocs = documentos.length > 0;
  const ultimo = hasDocs ? documentos[documentos.length - 1] : null;

  const handleView = () => {
    if (!ultimo || !ultimo.file_url) {
      toast.error("No hay archivo disponible para este documento.");
      return;
    }
    if (onView) {
      onView(ultimo);
      return;
    }
    window.open(ultimo.file_url, "_blank");
  };

  return (
    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
      <div className="flex-1 min-w-0">
        <div className="font-medium truncate">{label}</div>
        {hasDocs ? (
          <div className="text-[11px] text-muted-foreground truncate">
            Último: {ultimo?.original_name || "(sin nombre)"}{" "}
            {ultimo?.uploaded_at && (
              <span>
                ({new Date(ultimo.uploaded_at).toLocaleDateString("es-CL")})
              </span>
            )}
          </div>
        ) : (
          <div className="text-[11px] text-muted-foreground">
            Sin documento subido.
          </div>
        )}
      </div>

      <div className="flex items-center gap-1">
        {hasDocs && (
          <>
            <Button
              size="icon"
              variant="outline"
              className="h-7 w-7"
              type="button"
              onClick={handleView}
              disabled={disabled}
              title="Ver documento"
            >
              <Eye className="w-3 h-3" />
            </Button>
            {onDelete && (
              <Button
                size="icon"
                variant="destructive"
                className="h-7 w-7"
                type="button"
                onClick={() => ultimo && onDelete(ultimo)}
                disabled={disabled}
                title="Eliminar documento"
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            )}
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
          onChange={handleChangeFile}
        />

        <Button
          size="icon"
          variant="outline"
          className="h-7 w-7"
          type="button"
          onClick={handleClickUpload}
          disabled={disabled}
          title={hasDocs ? "Reemplazar documento" : "Subir documento"}
        >
          <Upload className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
};

// --- Constantes para las Barras de Progreso (Estados del Curso) ---
const ESTADO_CURSO_STEPS_SENCE = [
  "Pendiente",
  "Ingresado",
  "Autorizado",
  "Facturado",
  "Liquidado",
];
const ESTADO_CURSO_STEPS_NO_SENCE = [
  "Pendiente",
  "Ingresado",
  "Facturado",
  "Liquidado",
];

const FORM_TITLES = [
  "Registro Inicial - Datos de Empresa", // 0
  "Orden de Compra", // 1
  "Datos del Curso (SENCE)", // 2
  "Declaración Jurada (DJ)", // 3 - Solo para SENCE
  "Datos de Pago y Finalización del Curso", // 4
];

// Listas de Documentos Dinámicas
const DOCUMENT_STEPS_SENCE = [
  "Sin Documentos",
  "Orden de Compra",
  "Nómina de Participantes",
  "Declaración Jurada",
  "Factura",
  "Informe de Cierre",
  "Diplomas",
  "Credencial (Opcional)",
];

const DOCUMENT_STEPS_NO_SENCE = [
  "Sin Documentos",
  "Orden de Compra",
  "Nómina de Participantes",
  "Factura",
  "Informe de Cierre",
  "Diplomas",
  "Credencial (Opcional)",
];

const SeguimientoCursos = () => {
  const { id_registro } = useParams<{ id_registro: string }>();

  const navigate = useNavigate();

  const [formType, setFormType] = useState<
    "conSence" | "sinSence" | "individual"
  >("conSence");

  const [tipoDocumento, setTipoDocumento] = useState<"Factura" | "Boleta">(
    "Factura"
  );

  const [documentStatuses, setDocumentStatuses] = useState(
    DOCUMENT_STEPS_SENCE.slice(1).reduce((acc, name) => {
      acc[name] = false;
      return acc;
    }, {} as { [key: string]: boolean })
  );

  const [currentEstadoSteps, setCurrentEstadoSteps] = useState(
    ESTADO_CURSO_STEPS_SENCE
  );
  const [currentDocumentSteps, setCurrentDocumentSteps] = useState(
    DOCUMENT_STEPS_SENCE
  );

  const [totalFacturado, setTotalFacturado] = useState(0);

  const [isLoadingRegistro, setIsLoadingRegistro] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRejected, setIsRejected] = useState(false);

  // Estado formData que faltaba - CRÍTICO
  const [formData, setFormData] = useState<FormDataState>({
    // Datos Empresa
    razonSocial: "",
    rutEmpresa: "",
    nombreCurso: "",
    modalidad: "",
    codigoSence: "",
    codigoCurso: "",
    horasAutorizadas: "",
    fechaPropuesta: "",
    fechaInicio: "",
    fechaFin: "",
    numParticipantes: "",
    numParticipantesAsist: "",
    partNotasPend: "",
    djp: "Faltan",
    faltantesDjp: "",
    valorParticipante: "",
    ordenCompra: "",
    numeroFactura: "",
    facturacionOtic: "",
    facturacionEmpresa: "",
    estadoCurso: "Propuesta",
    estadoPago: "Pendiente",
    observacion: "",
    esIndividual: false,
    diplomas: false,
    credencial: false,
  });

  const [razonSocialResults, setRazonSocialResults] = useState<SearchResult[]>(
    []
  );
  const [razonSocialIsLoading, setRazonSocialIsLoading] = useState(false);
  const [razonSocialShowResults, setRazonSocialShowResults] = useState(false);
  const [razonSocialDebounced, setRazonSocialDebounced] = useState("");

  const [courseResults, setCourseResults] = useState<CursoBD[]>([]);
  const [courseIsLoading, setCourseIsLoading] = useState(false);
  const [courseShowResults, setCourseShowResults] = useState(false);
  const [courseDebounced, setCourseDebounced] = useState("");

  const [registroDocumentos, setRegistroDocumentos] = useState<
    RegistroDocumento[]
  >([]);
  const [isLoadingDocumentos, setIsLoadingDocumentos] = useState(false);

  const [previewDocumento, setPreviewDocumento] = useState<
    RegistroDocumento | null
  >(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const [isRegistrarEmpresaModalOpen, setIsRegistrarEmpresaModalOpen] =
    useState(false);

  // Estados para formulario de empresa integrado
  const [empresaFormData, setEmpresaFormData] = useState({
    rut_empresa: "",
    razon_social: "",
    cliente_id: "",
    rut_usuario_representante: "",
  });
  const [empresaFormMode, setEmpresaFormMode] = useState<"create" | "update">("create");
  const [empresaFormLoading, setEmpresaFormLoading] = useState(false);
  const [empresaFormErrors, setEmpresaFormErrors] = useState<Record<string, string>>({});

  // Variables para estado del curso
  const cursoFinalizado = isCursoFinalizado(formData.estadoCurso || "Propuesta");
  const cursoActivo = isCursoActivo(formData.estadoCurso || "Propuesta");

  // --- EFECTO 1 - Cargar datos si hay un ID en la URL ---
  const fetchRegistro = useCallback(async () => {
    if (!id_registro) return;

    setIsLoadingRegistro(true);
    try {
      const response = await apiRequest(`/registros/${id_registro}/`);

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast.error(
            "No tiene permisos para ver este registro. Inicie sesión nuevamente."
          );
        } else if (response.status === 404) {
          toast.error("El registro de curso no existe.");
        } else {
          toast.error(
            `Error al cargar registro de curso (código ${response.status}).`
          );
        }
        return;
      }

      const registro: any = await response.json();

      const loadedFormData: FormDataState = {
        razonSocial: registro.razonSocial ?? "",
        rutEmpresa: registro.rutEmpresa ?? "",
        nombreCurso: registro.nombreCurso ?? "",
        modalidad: registro.modalidad ?? "E-Learning Sincrónico",
        codigoSence:
          registro.codigoSence !== null && registro.codigoSence !== undefined
            ? String(registro.codigoSence)
            : "",
        codigoCurso:
          registro.codigoCurso !== null && registro.codigoCurso !== undefined
            ? String(registro.codigoCurso)
            : "",
        horasAutorizadas:
          registro.horasAutorizadas !== null &&
          registro.horasAutorizadas !== undefined
            ? String(registro.horasAutorizadas)
            : "",
        fechaPropuesta: registro.fechaPropuesta ?? "",
        fechaInicio: registro.fechaInicio ?? "",
        fechaFin: registro.fechaFin ?? "",
        numParticipantes:
          registro.numParticipantes !== null &&
          registro.numParticipantes !== undefined
            ? String(registro.numParticipantes)
            : "",
        numParticipantesAsist:
          registro.numParticipantesAsist !== null &&
          registro.numParticipantesAsist !== undefined
            ? String(registro.numParticipantesAsist)
            : "",
        partNotasPend:
          registro.partNotasPend !== null && registro.partNotasPend !== undefined
            ? String(registro.partNotasPend)
            : "",
        djp: registro.djp ?? "Faltan",
        faltantesDjp:
          registro.faltantesDjp !== null && registro.faltantesDjp !== undefined
            ? String(registro.faltantesDjp)
            : "",
        valorParticipante:
          registro.valorParticipante !== null &&
          registro.valorParticipante !== undefined
            ? String(registro.valorParticipante)
            : "",
        ordenCompra: registro.ordenCompra ?? "",
        numeroFactura: registro.numeroFactura ?? "",
        facturacionOtic:
          registro.facturacionOtic !== null && registro.facturacionOtic !== undefined
            ? String(registro.facturacionOtic)
            : "",
        facturacionEmpresa:
          registro.facturacionEmpresa !== null &&
          registro.facturacionEmpresa !== undefined
            ? String(registro.facturacionEmpresa)
            : "",
        estadoCurso: registro.estadoCurso ?? "Propuesta",
        estadoPago: registro.estadoPago ?? "Pendiente",
        observacion: registro.observacion ?? "",
        esIndividual: !!registro.esIndividual,
        tipoDocumento:
          registro.tipoDocumento ??
          (registro.esIndividual ? "Boleta" : "Factura"),
      };

      setFormData(loadedFormData);
    } catch (error) {
      console.error("Error al cargar registro de curso:", error);
      toast.error("Error de red al cargar el registro de curso.");
    } finally {
      setIsLoadingRegistro(false);
    }
  }, [id_registro]);

  useEffect(() => {
    fetchRegistro();
  }, [fetchRegistro]);

  // --- EFECTO 1b - Cargar documentos asociados al registro ---
  const fetchDocumentos = useCallback(async () => {
    if (!id_registro) return;

    setIsLoadingDocumentos(true);
    try {
      const response = await apiRequest(
        `/registros/${id_registro}/documentos/`
      );

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast.error(
            "No tiene permisos para ver los documentos de este registro."
          );
        } else if (response.status !== 404) {
          toast.error(
            `Error al obtener documentos del registro (código ${response.status}).`
          );
        }
        setRegistroDocumentos([]);
        return;
      }

      const json = await response.json();
      const docs: RegistroDocumento[] = Array.isArray(json) ? json : [];
      setRegistroDocumentos(docs);
    } catch (error) {
      console.error("Error al obtener documentos del registro:", error);
      setRegistroDocumentos([]);
    } finally {
      setIsLoadingDocumentos(false);
    }
  }, [id_registro]);

  useEffect(() => {
    fetchDocumentos();
  }, [fetchDocumentos]);

  // --- Lógica de Cálculo (Facturación) ---
  useEffect(() => {
    const otic =
      formType === "conSence" ? Number(formData.facturacionOtic) || 0 : 0;
    const ce = Number(formData.facturacionEmpresa) || 0;
    const total = otic + ce;
    setTotalFacturado(total);

    const estado = getPaymentStatusFromAmounts(otic, ce);

    if (estado !== formData.estadoPago) {
      setFormData((prev) => ({ ...prev, estadoPago: estado }));
    }
  }, [
    formData.facturacionOtic,
    formData.facturacionEmpresa,
    formData.estadoPago,
    formType,
  ]);

  // --- EFECTO 2 - Sincronizar checkboxes AUTOMÁTICOS ---
  useEffect(() => {
    setDocumentStatuses((prev) => ({
      ...prev,
      "Declaración Jurada": formData.djp === "Emitidos",
      Factura: formData.numeroFactura.length > 0,
      Diplomas: formData.diplomas,
      "Credencial (Opcional)": formData.credencial,
    }));
  }, [
    formData.djp,
    formData.numeroFactura,
    formData.diplomas,
    formData.credencial,
  ]);

  // --- EFECTO 3 - Sincronizar tipo de formulario ---
  useEffect(() => {
    if (id_registro) {
      if (formData.esIndividual) {
        setFormType("individual");
      } else if (formData.codigoSence) {
        setFormType("conSence");
      } else {
        setFormType("sinSence");
      }
    } else if (formData.codigoSence.length > 0) {
      setFormType("conSence");
    }
  }, [formData.codigoSence, id_registro, formData.esIndividual]);

  // --- Efecto para cambiar tipoDocumento según formType (en creación) ---
  useEffect(() => {
    if (id_registro) return;

    if (formType === "individual") {
      setTipoDocumento("Boleta");
    } else {
      setTipoDocumento("Factura");
    }
  }, [formType, id_registro]);

  // --- EFECTO 4 - Sincronizar Pasos de Estado ---
  useEffect(() => {
    if (formType === "conSence") {
      setCurrentEstadoSteps(ESTADO_CURSO_STEPS_SENCE);
    } else {
      setCurrentEstadoSteps(ESTADO_CURSO_STEPS_NO_SENCE);
      if (formData.estadoCurso === "Autorizado") {
        setFormData((prev) => ({ ...prev, estadoCurso: "Ingresado" }));
      }
    }
  }, [formType, formData.estadoCurso]);

  // --- EFECTO 5: DEBOUNCE PARA BÚSQUEDA RAZÓN SOCIAL ---
  useEffect(() => {
    const timerId = setTimeout(() => {
      setRazonSocialDebounced(formData.razonSocial);
    }, 500);
    return () => clearTimeout(timerId);
  }, [formData.razonSocial]);

  // --- EFECTO DEBOUNCE PARA BÚSQUEDA CURSO ---
  useEffect(() => {
    const timerId = setTimeout(() => {
      setCourseDebounced(formData.nombreCurso);
    }, 500);
    return () => clearTimeout(timerId);
  }, [formData.nombreCurso]);

  // --- EFECTO 6: "FETCH" PARA BÚSQUEDA RAZÓN SOCIAL ---
  const fetchRazonSocial = useCallback(async () => {
    if (id_registro) return;
    if (razonSocialDebounced.length <= 2) {
      setRazonSocialResults([]);
      setRazonSocialShowResults(false);
      return;
    }

    setRazonSocialIsLoading(true);
    let filteredResults: SearchResult[] = [];

    try {
      if (formType === "conSence" || formType === "sinSence") {
        const response = await apiRequest("/empresas/");

        if (!response.ok) {
          throw new Error("Error al buscar empresas");
        }

        const json = await response.json();
        const empresas: Empresa[] = Array.isArray(json)
          ? json
          : (json as { results?: Empresa[] }).results || [];

        filteredResults = empresas
          .filter((empresa) =>
            empresa.razon_social
              .toLowerCase()
              .includes(razonSocialDebounced.toLowerCase())
          )
          .map((empresa) => ({
            rut: empresa.rut_empresa,
            nombre: empresa.razon_social,
          }));
      } else if (formType === "individual") {
        const response = await apiRequest(
          "/usuarios/?id_tipo_usuario=3"
        );

        if (!response.ok) {
          throw new Error("Error al buscar participantes");
        }

        const json = await response.json();
        const participantes: Participante[] = Array.isArray(json)
          ? json
          : (json as { results?: Participante[] }).results || [];

        filteredResults = participantes
          .filter(
            (p) =>
              p.id_tipo_usuario === 3 &&
              (p.nombres
                .toLowerCase()
                .includes(razonSocialDebounced.toLowerCase()) ||
                p.apellidos
                  .toLowerCase()
                  .includes(razonSocialDebounced.toLowerCase()))
          )
          .map((p) => ({
            rut: p.rut_usuario,
            nombre: `${p.nombres} ${p.apellidos}`,
          }));
      }

      setRazonSocialResults(filteredResults);
      setRazonSocialShowResults(true);
    } catch (error) {
      console.error("Error en búsqueda de razón social:", error);
      setRazonSocialResults([]);
      setRazonSocialShowResults(false);
    } finally {
      setRazonSocialIsLoading(false);
    }
  }, [razonSocialDebounced, formType, id_registro]);

  useEffect(() => {
    fetchRazonSocial();
  }, [fetchRazonSocial]);

  // --- "FETCH" PARA BÚSQUEDA DE CURSO ---
  const fetchCursos = useCallback(async () => {
    if (id_registro) return;
    const searchTerm = courseDebounced.trim();
    if (searchTerm.length < 2) {
      setCourseResults([]);
      setCourseShowResults(false);
      return;
    }

    setCourseIsLoading(true);

    try {
      const response = await apiRequest("/curso-versiones/");

      if (!response.ok) {
        throw new Error("Error al buscar cursos");
      }

      const json = await response.json();
      const rawCursos: any[] = Array.isArray(json)
        ? json
        : (json as { results?: any[] }).results || [];

      const mappedCursos: CursoBD[] = rawCursos.map((curso: any) => ({
        codigo_sence:
          curso.codigo_sence !== null && curso.codigo_sence !== undefined
            ? String(curso.codigo_sence)
            : "",
        nombre_curso: curso.nombre_curso,
        modalidad: curso.modalidad,
      }));

      const normalizeText = (value: string) =>
        value
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase();

      const searchNormalized = normalizeText(searchTerm);

      const filteredResults = mappedCursos.filter((curso) => {
        const nombreNormalized = normalizeText(curso.nombre_curso || "");
        return (
          nombreNormalized.includes(searchNormalized) ||
          curso.codigo_sence.includes(searchTerm)
        );
      });

      setCourseResults(filteredResults);
      setCourseShowResults(true);
    } catch (error) {
      console.error("Error en búsqueda de cursos:", error);
      setCourseResults([]);
      setCourseShowResults(false);
    } finally {
      setCourseIsLoading(false);
    }
  }, [courseDebounced, id_registro]);

  useEffect(() => {
    fetchCursos();
  }, [fetchCursos]);

  // --- EFECTO 7: Sincronizar `es_individual` con `formType` ---
  useEffect(() => {
    if (!id_registro) {
      setFormData((prev) => ({
        ...prev,
        esIndividual: formType === "individual",
      }));
    }
  }, [formType, id_registro]);

  // --- EFECTO 8 - Sincronizar Pasos de Documentos ---
  useEffect(() => {
    if (formType === "conSence") {
      setCurrentDocumentSteps(DOCUMENT_STEPS_SENCE);
    } else {
      setCurrentDocumentSteps(DOCUMENT_STEPS_NO_SENCE);
    }
  }, [formType]);

  // --- Handlers de Formulario ---
  const NUMERIC_FIELDS = [
    "horasAutorizadas",
    "numParticipantes",
    "numParticipantesAsist",
    "faltantesDjp",
    "partNotasPend",
    "valorParticipante",
    "facturacionOtic",
    "facturacionEmpresa",
  ];

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    let newValue = value;

    if (NUMERIC_FIELDS.includes(name as keyof FormDataState)) {
      const digitsOnly = value.replace(/\D/g, "");

      if (digitsOnly === "") {
        newValue = "";
      } else {
        newValue = String(parseInt(digitsOnly, 10));
      }
    }

    setFormData((prev) => ({ ...prev, [name]: newValue }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFormCheckboxChange = (
    name: "diplomas" | "credencial",
    checked: boolean
  ) => {
    setFormData((prev) => ({ ...prev, [name]: checked }));
  };

  const handleDocumentCheckboxChange = (
    documentName: string,
    checked: boolean
  ) => {
    setDocumentStatuses((prev) => ({
      ...prev,
      [documentName]: checked,
    }));
  };

  const handleSelectEmpresa = (result: SearchResult) => {
    setFormData((prev) => ({
      ...prev,
      razonSocial: result.nombre,
      rutEmpresa: result.rut,
    }));
    setRazonSocialShowResults(false);
    setRazonSocialResults([]);
  };

  const handleSelectCurso = (curso: CursoBD) => {
    setFormData((prev) => ({
      ...prev,
      nombreCurso: curso.nombre_curso,
      modalidad: curso.modalidad,
    }));
    setCourseShowResults(false);
    setCourseResults([]);
  };

  const handleOpenRegistrarEmpresaModal = () => {
    // Resetear formulario y abrir en modo creación
    setEmpresaFormData({
      rut_empresa: "",
      razon_social: "",
      cliente_id: "",
      rut_usuario_representante: "",
    });
    setEmpresaFormMode("create");
    setEmpresaFormErrors({});
    setEmpresaFormLoading(false); // CRÍTICO: Asegurar que no esté en modo loading
    setIsRegistrarEmpresaModalOpen(true);
  };

  const handleOpenActualizarEmpresaModal = async (rut_empresa: string) => {
    setEmpresaFormLoading(true);
    setEmpresaFormErrors({});
    
    try {
      const response = await apiRequest(`/empresas/${rut_empresa}/`);

      if (!response.ok) {
        if (response.status === 404) {
          toast.error("Empresa no encontrada");
        } else if (response.status === 403) {
          toast.error("No autorizado para ver esta empresa");
        } else {
          toast.error("Error al cargar datos de la empresa");
        }
        return;
      }

      const empresa = await response.json();
      
      // Cargar datos en el formulario
      setEmpresaFormData({
        rut_empresa: empresa.rut_empresa || "",
        razon_social: empresa.razon_social || "",
        cliente_id: empresa.cliente_id?.toString() || "",
        rut_usuario_representante: empresa.rut_usuario_representante || "",
      });
      setEmpresaFormMode("update");
      setIsRegistrarEmpresaModalOpen(true);
      
    } catch (error) {
      console.error("Error al cargar empresa para actualizar:", error);
      toast.error("Error de red al cargar la empresa");
    } finally {
      setEmpresaFormLoading(false);
    }
  };

  // Funciones para manejar el formulario de empresas
  const handleEmpresaFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEmpresaFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Limpiar error del campo cuando el usuario escribe
    if (empresaFormErrors[name]) {
      setEmpresaFormErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  const validateEmpresaForm = () => {
    const errors: Record<string, string> = {};

    // Validar RUT
    if (!empresaFormData.rut_empresa.trim()) {
      errors.rut_empresa = "El RUT de la empresa es requerido";
    } else {
      const rutValidation = validateRut(empresaFormData.rut_empresa);
      if (!rutValidation.valid) {
        errors.rut_empresa = "El RUT de la empresa no es válido";
      }
    }

    // Validar razón social
    if (!empresaFormData.razon_social.trim()) {
      errors.razon_social = "La razón social es requerida";
    } else if (empresaFormData.razon_social.trim().length < 3) {
      errors.razon_social = "La razón social debe tener al menos 3 caracteres";
    }

    // Validar cliente_id si se proporciona
    if (empresaFormData.cliente_id && !/^\d+$/.test(empresaFormData.cliente_id)) {
      errors.cliente_id = "El ID de cliente debe ser un número válido";
    }

    // Validar RUT del representante si se proporciona
    if (empresaFormData.rut_usuario_representante.trim()) {
      const rutValidation = validateRut(empresaFormData.rut_usuario_representante);
      if (!rutValidation.valid) {
        errors.rut_usuario_representante = "El RUT del representante no es válido";
      }
    }

    setEmpresaFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveEmpresa = async () => {
    if (!validateEmpresaForm()) {
      toast.error("Por favor, corrija los errores del formulario");
      return;
    }

    setEmpresaFormLoading(true);
    try {
      const payload = {
        ...empresaFormData,
        rut_empresa: formatRut(empresaFormData.rut_empresa),
        rut_usuario_representante: empresaFormData.rut_usuario_representante 
          ? formatRut(empresaFormData.rut_usuario_representante)
          : null,
        cliente_id: empresaFormData.cliente_id || null,
      };

      let response;
      if (empresaFormMode === "create") {
        response = await apiRequest(`/empresas/`, {
          method: "POST",
          withJson: true,
          body: JSON.stringify(payload),
        });
      } else {
        // Modo actualización (para futura implementación)
        response = await apiRequest(`/empresas/${payload.rut_empresa}/`, {
          method: "PATCH",
          withJson: true,
          body: JSON.stringify(payload),
        });
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 400) {
          // Manejar errores de validación del backend
          const backendErrors: Record<string, string> = {};
          if (typeof errorData === "object") {
            Object.entries(errorData).forEach(([field, messages]) => {
              if (Array.isArray(messages)) {
                backendErrors[field] = messages[0];
              } else if (typeof messages === "string") {
                backendErrors[field] = messages;
              }
            });
          }
          setEmpresaFormErrors(backendErrors);
          toast.error("Error de validación. Revise los campos del formulario.");
        } else if (response.status === 401 || response.status === 403) {
          toast.error("No autorizado para registrar empresas. Inicie sesión nuevamente.");
        } else if (response.status === 409) {
          toast.error("Ya existe una empresa con este RUT.");
        } else {
          toast.error(`Error al ${empresaFormMode === "create" ? "crear" : "actualizar"} empresa (código ${response.status}).`);
        }
        return;
      }

      const empresaCreada = await response.json();
      
      // Actualizar el formulario principal con los datos de la nueva empresa
      setFormData(prev => ({
        ...prev,
        rutEmpresa: empresaCreada.rut_empresa,
        razonSocial: empresaCreada.razon_social,
      }));

      toast.success(`Empresa ${empresaFormMode === "create" ? "creada" : "actualizada"} exitosamente`);
      setIsRegistrarEmpresaModalOpen(false);
      
      // Limpiar búsqueda de empresas para que se actualice
      setRazonSocialResults([]);
      setRazonSocialShowResults(false);

    } catch (error) {
      console.error("Error al guardar empresa:", error);
      toast.error("Error de red al guardar la empresa. Intente nuevamente.");
    } finally {
      setEmpresaFormLoading(false);
    }
  };

  const handleCancelEmpresaForm = () => {
    setIsRegistrarEmpresaModalOpen(false);
    setEmpresaFormErrors({});
  };

  const runWithSaving = async (action: () => Promise<void>) => {
    setIsSaving(true);
    try {
      await action();
    } finally {
      setIsSaving(false);
    }
  };

  const validateRegistroForCreation = (data: FormDataState): boolean => {
    const errors: string[] = [];

    if (!data.razonSocial.trim()) {
      errors.push(
        formType === "individual"
          ? "Debe ingresar el nombre del participante."
          : "Debe ingresar la razón social de la empresa."
      );
    }

    if (!data.rutEmpresa.trim()) {
      errors.push(
        formType === "individual"
          ? "Debe ingresar el RUT del participante."
          : "Debe ingresar el RUT de la empresa."
      );
    }

    if (!data.nombreCurso.trim()) {
      errors.push("Debe ingresar el nombre del curso.");
    }

    if (formType === "conSence" && !data.codigoSence.trim()) {
      errors.push("Debe ingresar el código SENCE del curso.");
    }

    if (!data.fechaInicio) {
      errors.push("Debe ingresar la fecha de inicio del curso.");
    }

    if (!data.fechaFin) {
      errors.push("Debe ingresar la fecha de término del curso.");
    }

    if (!data.esIndividual && !data.numParticipantes) {
      errors.push("Debe ingresar el número de participantes.");
    }

    if (errors.length > 0) {
      toast.error(errors[0]);
      return false;
    }

    return true;
  };

  const createRegistro = async (
    data: FormDataState,
    successMessage: string
  ): Promise<string | null> => {
    try {
      const payload = buildRegistroPayloadFromFormData(data, tipoDocumento);

      const response = await apiRequest("/registros/", {
        method: "POST",
        withJson: true,
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        if (response.status === 400) {
          toast.error(
            "Datos inválidos al crear el registro. Revise los campos obligatorios."
          );
        } else if (response.status === 401 || response.status === 403) {
          toast.error(
            "No tiene permisos para crear registros de curso. Inicie sesión nuevamente."
          );
        } else {
          toast.error(
            `Error al crear registro de curso (código ${response.status}).`
          );
        }
        return null;
      }

      const created = await response.json();
      const newId = created.id_registro ?? created.id;

      toast.success(successMessage);

      if (!newId) {
        console.warn(
          "Respuesta de creación de registro sin id_registro/id:",
          created
        );
        return null;
      }

      return String(newId);
    } catch (error) {
      console.error("Error al crear registro de curso:", error);
      toast.error("Error de red al crear el registro de curso.");
      return null;
    }
  };

  const patchRegistro = async (
    data: FormDataState,
    successMessage: string
  ) => {
    if (!id_registro) {
      console.log(
        "Modo creación: PATCH /registros no ejecutado (sin id_registro)."
      );
      return;
    }

    try {
      const payload = buildRegistroPayloadFromFormData(data, tipoDocumento);

      const response = await apiRequest(`/registros/${id_registro}/`, {
        method: "PATCH",
        withJson: true,
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast.error("No tiene permisos para modificar este registro.");
        } else if (response.status === 400) {
          toast.error(
            "Datos inválidos al guardar el registro. Revise los campos obligatorios."
          );
        } else {
          toast.error(
            `Error al actualizar registro (código ${response.status}).`
          );
        }
        return;
      }

      toast.success(successMessage);
    } catch (error) {
      console.error("Error al actualizar registro:", error);
      toast.error("Error de red al guardar los cambios del registro.");
    }
  };

  const handleSaveRegistro = async () => {
    await runWithSaving(async () => {
      if (!id_registro) {
        const next: FormDataState = { ...formData, estadoCurso: "Pendiente" };
        setFormData(next);

        if (!validateRegistroForCreation(next)) {
          return;
        }

        const newId = await createRegistro(next, "Registro inicial guardado.");
        if (newId) {
          navigate(`/seguimiento-cursos/${newId}`);
        }
        return;
      }

      await patchRegistro(formData, "Registro inicial guardado.");
    });
  };

  const handleSaveOrden = async () => {
    await runWithSaving(async () => {
      let next: FormDataState = { ...formData };
      if (next.estadoCurso === "Pendiente") {
        next = { ...next, estadoCurso: "Ingresado" };
      }
      setFormData(next);

      if (!id_registro) {
        if (!validateRegistroForCreation(next)) {
          return;
        }

        const newId = await createRegistro(next, "Orden de compra guardada.");
        if (newId) {
          navigate(`/seguimiento-cursos/${newId}`);
        }
        return;
      }

      await patchRegistro(next, "Orden de compra guardada.");
    });
  };

  const handleSaveSence = async () => {
    await runWithSaving(async () => {
      if (!id_registro) {
        if (!validateRegistroForCreation(formData)) {
          return;
        }

        const newId = await createRegistro(formData, "Datos SENCE guardados.");
        if (newId) {
          navigate(`/seguimiento-cursos/${newId}`);
        }
        return;
      }

      await patchRegistro(formData, "Datos SENCE guardados.");
    });
  };

  const handleSaveDj = async () => {
    const djEmitida = formData.djp === "Emitidos";

    let next: FormDataState = { ...formData };

    if (
      formType === "conSence" &&
      next.estadoCurso === "Ingresado" &&
      djEmitida
    ) {
      next = { ...next, estadoCurso: "Autorizado" };
    }

    setFormData(next);
    const successMessage =
      formType === "conSence" &&
      formData.estadoCurso === "Ingresado" &&
      djEmitida
        ? "DJ guardada. Estado: Autorizado"
        : "DJ guardada (sin cambio de estado).";

    await runWithSaving(async () => {
      if (!id_registro) {
        if (!validateRegistroForCreation(next)) {
          return;
        }

        const newId = await createRegistro(next, successMessage);
        if (newId) {
          navigate(`/seguimiento-cursos/${newId}`);
        }
        return;
      }

      await patchRegistro(next, successMessage);
    });
  };

  const handleSavePagoFinal = async () => {
    const informeRecibido = documentStatuses["Informe de Cierre"];
    const allFinalDocs =
      informeRecibido && formData.diplomas && formData.credencial;

    let next: FormDataState = { ...formData };

    if (allFinalDocs && next.estadoCurso === "Facturado") {
      next = { ...next, estadoCurso: "Liquidado" };
    } else if (
      formType === "conSence" &&
      next.estadoCurso === "Autorizado"
    ) {
      next = { ...next, estadoCurso: "Facturado" };
    } else if (
      (formType === "sinSence" || formType === "individual") &&
      next.estadoCurso === "Ingresado"
    ) {
      next = { ...next, estadoCurso: "Facturado" };
    }

    if (!next.observacion) {
      next = { ...next, observacion: generateGlosa(next, formType) };
    }

    setFormData(next);

    await runWithSaving(async () => {
      if (!id_registro) {
        if (!validateRegistroForCreation(next)) {
          return;
        }

        const newId = await createRegistro(
          next,
          "Datos de pago y finalización guardados."
        );
        if (newId) {
          navigate(`/seguimiento-cursos/${newId}`);
        }
        return;
      }

      await patchRegistro(
        next,
        "Datos de pago y finalización guardados."
      );
    });
  };

  const handleCursoStepClick = (stepNumber: number) => {
    if (isRejected) return;

    const newIndex = stepNumber - 1;
    if (newIndex >= 0 && newIndex < currentEstadoSteps.length) {
      const newEstado = currentEstadoSteps[newIndex] as CourseStatus;
      setFormData((prev) => ({ ...prev, estadoCurso: newEstado }));
      toast.info(`Estado del curso cambiado a: ${newEstado}`);
    }
  };

  const handleRestaurarCurso = () => {
    const newEstado = currentEstadoSteps[0] as CourseStatus;
    setFormData((prev) => ({ ...prev, estadoCurso: newEstado }));
    toast.info("Curso restaurado a Pendiente.");
  };

  const handleRechazarCurso = () => {
    setFormData((prev) => ({ ...prev, estadoCurso: "Rechazado" }));
    toast.error("Curso Rechazado. El formulario ha sido bloqueado.");
  };

  const handleViewDocumento = async (doc: RegistroDocumento) => {
    if (!doc.file_url) {
      toast.error("No hay archivo disponible para este documento.");
      return;
    }
    
    try {
      // Solicitar token temporal para visualización
      const response = await apiRequest(
        `/registros/${doc.id_registro}/documentos/${doc.id}/token/`,
        { method: "POST", withJson: true }
      );
      
      if (!response.ok) {
        if (response.status === 404) {
          toast.error("El documento no existe.");
        } else if (response.status === 401 || response.status === 403) {
          toast.error("No tiene permisos para visualizar este documento.");
        } else {
          toast.error("Error al generar token de visualización.");
        }
        return;
      }
      
      const data = await response.json();
      
      // Actualizar documento con URL temporal que incluye el token
      setPreviewDocumento({ ...doc, file_url: data.url });
      setIsPreviewOpen(true);
    } catch (error) {
      console.error("Error al obtener token de visualización:", error);
      toast.error("Error de red al preparar la visualización del documento.");
    }
  };

  const handleDeleteDocumento = async (doc: RegistroDocumento) => {
    if (!id_registro) return;

    if (!confirm(`¿Está seguro de eliminar el documento "${doc.original_name}"?`)) {
      return;
    }

    setIsLoadingDocumentos(true);
    try {
      const response = await apiRequest(
        `/registros/${id_registro}/documentos/`,
        {
          method: "DELETE",
          withJson: true,
          body: JSON.stringify({ documento_id: doc.id }),
        }
      );

      if (!response.ok) {
        if (response.status === 404) {
          toast.error("El documento no existe o ya fue eliminado.");
        } else if (response.status === 401 || response.status === 403) {
          toast.error("No tiene permisos para eliminar este documento.");
        } else {
          toast.error(`Error al eliminar documento (código ${response.status}).`);
        }
        return;
      }

      setRegistroDocumentos((prev) => prev.filter((d) => d.id !== doc.id));
      toast.success("Documento eliminado correctamente.");
    } catch (error) {
      console.error("Error al eliminar documento:", error);
      toast.error("Error de red al eliminar el documento.");
    } finally {
      setIsLoadingDocumentos(false);
    }
  };

  const handleUploadDocumento = async (
    tipo: RegistroDocumentoTipo,
    file: File
  ) => {
    if (!id_registro) {
      toast.error(
        "Debe guardar el registro inicial antes de subir documentos."
      );
      return;
    }

    const formDataUpload = new FormData();
    formDataUpload.append("file", file);
    formDataUpload.append("tipo_documento", tipo);

    setIsLoadingDocumentos(true);
    try {
      const response = await apiRequest(
        `/registros/${id_registro}/documentos/`,
        {
          method: "POST",
          body: formDataUpload,
        }
      );

      if (!response.ok) {
        if (response.status === 400) {
          toast.error(
            "Error al subir el documento. Revise el archivo y vuelva a intentarlo."
          );
        } else if (response.status === 401 || response.status === 403) {
          toast.error(
            "No tiene permisos para subir documentos de este registro."
          );
        } else if (response.status === 404) {
          toast.error("El registro asociado a este documento no existe.");
        } else {
          toast.error(
            `Error al subir documento (código ${response.status}).`
          );
        }
        return;
      }

      const created: RegistroDocumento = await response.json();

      setRegistroDocumentos((prev) => [...prev, created]);
      toast.success("Documento subido correctamente.");

      if (created.file_url) {
        handleViewDocumento(created);
      }
    } catch (error) {
      console.error("Error al subir documento de registro:", error);
      toast.error("Error de red al subir el documento.");
    } finally {
      setIsLoadingDocumentos(false);
    }
  };

  const stepIndex = currentEstadoSteps.indexOf(formData.estadoCurso);
  const currentCursoStep = stepIndex + 1;

  const checkableDocs = currentDocumentSteps.slice(1);
  let firstUncheckedIndex = checkableDocs.findIndex(
    (name) => !documentStatuses[name]
  );
  if (firstUncheckedIndex === -1) {
    firstUncheckedIndex = checkableDocs.length;
  }
  const currentDocumentStep = firstUncheckedIndex + 1;

  const rejectedFieldClass = "border-red-500 focus-visible:ring-red-500";
  const rejectedCheckboxClass =
    "border-red-500 data-[state=checked]:bg-red-700 data-[state=checked]:border-red-700";

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-3 py-12">
        {isLoadingRegistro && id_registro && (
          <div className="mb-4 p-3 text-sm text-muted-foreground bg-muted rounded">
            Cargando datos del registro...
          </div>
        )}
        {isSaving && (
          <div className="mb-4 text-sm text-muted-foreground">
            Guardando cambios...
          </div>
        )}
        {id_registro && (
          <div className="mb-6 p-4 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 rounded">
            <h3 className="font-bold">Modo de Edición</h3>
            <p>
              Estás editando el registro del curso:{" "}
              <strong>{formData.nombre_curso}</strong> (ID: {id_registro})
            </p>
          </div>
        )}

        <div className="flex gap-2 mb-6">
          <Button
            onClick={() => setFormType("conSence")}
            variant={formType === "conSence" ? "default" : "outline"}
            disabled={!!id_registro || isRejected || isLoadingRegistro || isSaving}
          >
            Curso con Sence
          </Button>
          <Button
            onClick={() => setFormType("sinSence")}
            variant={formType === "sinSence" ? "default" : "outline"}
            disabled={!!id_registro || isRejected || isLoadingRegistro || isSaving}
          >
            Curso sin Sence
          </Button>
          <Button
            onClick={() => setFormType("individual")}
            variant={formType === "individual" ? "default" : "outline"}
            disabled={!!id_registro || isRejected || isLoadingRegistro || isSaving}
          >
            Curso Individual (1 Participante)
          </Button>
        </div>

        <div className="flex gap-8">
          {/* CONTENIDO PRINCIPAL (FORMULARIO) */}
          <div className="w-3/4">
            <form className="space-y-6">
              {/* 1. REGISTRO INICIAL */}
              <SeguimientoDatosEmpresa
                formType={formType}
                formData={formData}
                isRejected={isRejected}
                id_registro={id_registro}
                isLoadingRegistro={isLoadingRegistro}
                isSaving={isSaving}
                razonSocialResults={razonSocialResults}
                razonSocialIsLoading={razonSocialIsLoading}
                razonSocialShowResults={razonSocialShowResults}
                razonSocialDebounced={razonSocialDebounced}
                setRazonSocialShowResults={setRazonSocialShowResults}
                courseResults={courseResults}
                courseIsLoading={courseIsLoading}
                courseShowResults={courseShowResults}
                courseDebounced={courseDebounced}
                setCourseShowResults={setCourseShowResults}
                handleChange={handleChange}
                handleSelectEmpresa={handleSelectEmpresa}
                handleSelectCurso={handleSelectCurso}
                handleSelectChange={handleSelectChange}
                onSave={handleSaveRegistro}
                onOpenRegistrarEmpresaModal={handleOpenRegistrarEmpresaModal}
                onOpenActualizarEmpresaModal={handleOpenActualizarEmpresaModal}
              />

              {/* 2. ORDEN DE COMPRA */}
              <SeguimientoOrdenCompra
                formData={formData}
                documentStatuses={documentStatuses}
                isRejected={isRejected}
                isLoadingRegistro={isLoadingRegistro}
                isSaving={isSaving}
                handleChange={handleChange}
                handleDocumentCheckboxChange={handleDocumentCheckboxChange}
                onSave={handleSaveOrden}
              />

              {/* 3. DATOS SENCE (CONDICIONAL) */}
              {formType === "conSence" && (
                <SeguimientoDatosSence
                  formData={formData}
                  isRejected={isRejected}
                  isLoadingRegistro={isLoadingRegistro}
                  isSaving={isSaving}
                  handleChange={handleChange}
                  onSave={handleSaveSence}
                />
              )}

              {/* 4. DECLARACIÓN JURADA (CONDICIONAL SENCE) */}
              {formType === "conSence" && (
                <SeguimientoDeclaracionJurada
                  formData={formData}
                  isRejected={isRejected}
                  isLoadingRegistro={isLoadingRegistro}
                  isSaving={isSaving}
                  setFormData={setFormData}
                  handleChange={handleChange}
                  onSave={handleSaveDj}
                />
              )}

              {/* 5. DATOS DE PAGO Y FINALIZACIÓN */}
              <SeguimientoPagoFinalizacion
                formType={formType}
                tipoDocumento={tipoDocumento}
                formData={formData}
                totalFacturado={totalFacturado}
                documentStatuses={documentStatuses}
                isRejected={isRejected}
                isLoadingRegistro={isLoadingRegistro}
                isSaving={isSaving}
                handleChange={handleChange}
                handleDocumentCheckboxChange={handleDocumentCheckboxChange}
                handleFormCheckboxChange={handleFormCheckboxChange}
                onChangeTipoDocumento={setTipoDocumento}
                onSave={handleSavePagoFinal}
              />
            </form>
          </div>

          {/* BARRA LATERAL DERECHA */}
          <div className="w-1/4">
            <div className="sticky top-8 space-y-8">
              {/* BARRA DE PROGRESO 1: ESTADO DEL CURSO */}
              <Card>
                <CardHeader className="bg-primary text-primary-foreground">
                  <CardTitle>Estado del Curso (Editable)</CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <StepProgressBar
                    currentStep={currentCursoStep}
                    steps={currentEstadoSteps}
                    onStepClick={
                      isRejected || cursoFinalizado
                        ? () => {}
                        : handleCursoStepClick
                    }
                  />

                  <p className="mt-2 text-xs text-muted-foreground">
                    {cursoFinalizado
                      ? "Curso finalizado (Liquidado)."
                      : cursoActivo
                      ? "Curso activo."
                      : "Curso no activo."}
                  </p>

                  <hr className="my-4" />

                  {formData.estado_curso === "Rechazado" ? (
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={handleRestaurarCurso}
                    >
                      Restaurar a Pendiente
                    </Button>
                  ) : (
                    <Button
                      variant="destructive"
                      className="w-full"
                      onClick={handleRechazarCurso}
                      disabled={isRejected}
                    >
                      Rechazar Curso
                    </Button>
                  )}
                </CardContent>
              </Card>

              {/* BARRA DE PROGRESO 2: CONTROL DE DOCUMENTOS */}
              <Card>
                <CardHeader className="bg-primary text-primary-foreground">
                  <CardTitle>Control de Documentos</CardTitle>
                </CardHeader>
                <CardContent className="pt-6 space-y-4">
                  <StepProgressBar
                    currentStep={currentDocumentStep}
                    steps={currentDocumentSteps}
                    onStepClick={() => {}}
                  />

                  <div className="mt-2 space-y-2">
                    {!id_registro ? (
                      <p className="text-xs text-muted-foreground">
                        Guarde el registro inicial para habilitar la subida de
                        documentos (DJ, Orden de Compra, Factura/Boleta e
                        Informe de Cierre).
                      </p>
                    ) : (
                      <>
                        {isLoadingDocumentos && (
                          <p className="text-[11px] text-muted-foreground">
                            Cargando documentos asociados al registro...
                          </p>
                        )}

                        <DocumentoRow
                          label="Orden de Compra"
                          tipo="OC"
                          documentos={registroDocumentos.filter(
                            (d) => d.tipo_documento === "OC"
                          )}
                          onUpload={handleUploadDocumento}
                          onView={handleViewDocumento}
                          onDelete={handleDeleteDocumento}
                          disabled={isRejected}
                        />

                        {formType === "conSence" && (
                          <DocumentoRow
                            label="Declaración Jurada (DJ)"
                            tipo="DJ"
                            documentos={registroDocumentos.filter(
                              (d) => d.tipo_documento === "DJ"
                            )}
                            onUpload={handleUploadDocumento}
                            onView={handleViewDocumento}
                            onDelete={handleDeleteDocumento}
                            disabled={isRejected}
                          />
                        )}

                        <DocumentoRow
                          label={`${tipoDocumento} (Archivo)`}
                          tipo="FACTURA"
                          documentos={registroDocumentos.filter(
                            (d) => d.tipo_documento === "FACTURA"
                          )}
                          onUpload={handleUploadDocumento}
                          onView={handleViewDocumento}
                          onDelete={handleDeleteDocumento}
                          disabled={isRejected}
                        />

                        <DocumentoRow
                          label="Informe de Cierre"
                          tipo="INFORME_CIERRE"
                          documentos={registroDocumentos.filter(
                            (d) => d.tipo_documento === "INFORME_CIERRE"
                          )}
                          onUpload={handleUploadDocumento}
                          onView={handleViewDocumento}
                          onDelete={handleDeleteDocumento}
                          disabled={isRejected}
                        />
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>

      <Dialog
        open={isPreviewOpen && !!previewDocumento}
        onOpenChange={(open) => {
          if (!open) {
            setIsPreviewOpen(false);
            setPreviewDocumento(null);
          } else if (previewDocumento) {
            setIsPreviewOpen(true);
          }
        }}
      >
        <DialogContent className="max-w-4xl w-[90vw] h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>
              {previewDocumento?.original_name || "Documento"}
            </DialogTitle>
            {previewDocumento?.uploaded_at && (
              <DialogDescription>
                Subido el{" "}
                {new Date(
                  previewDocumento.uploaded_at
                ).toLocaleString("es-CL")}
              </DialogDescription>
            )}
          </DialogHeader>
          <div className="flex-1 mt-4">
            {previewDocumento?.file_url ? (
              <iframe
                src={previewDocumento.file_url}
                className="w-full h-full rounded border"
                title={previewDocumento.original_name || "Vista documento"}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                No se pudo cargar la vista previa de este documento.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isRegistrarEmpresaModalOpen}
        onOpenChange={setIsRegistrarEmpresaModalOpen}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="w-8 h-8 bg-syc-blue-dark rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-sm">+</span>
              </div>
              {empresaFormMode === "create" ? "Registrar Nueva Empresa" : "Actualizar Empresa"}
            </DialogTitle>
            <DialogDescription>
              {empresaFormMode === "create" 
                ? "Complete los datos para registrar una nueva empresa en el sistema."
                : "Actualice los datos de la empresa seleccionada."
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="mt-6 space-y-6">
            {/* RUT de la Empresa */}
            <div className="space-y-2">
              <Label htmlFor="rut_empresa" className="text-sm font-medium text-syc-blue-dark">
                RUT de la Empresa <span className="text-red-500">*</span>
                {empresaFormMode === "update" && (
                  <span className="ml-2 text-xs text-gray-500 font-normal">
                    (No editable en modo actualización)
                  </span>
                )}
              </Label>
              <Input
                id="rut_empresa"
                name="rut_empresa"
                type="text"
                placeholder="Ej: 12.345.678-9"
                value={empresaFormData.rut_empresa}
                onChange={handleEmpresaFormChange}
                className={empresaFormErrors.rut_empresa ? "border-red-500" : ""}
                disabled={empresaFormLoading || empresaFormMode === "update"}
                readOnly={empresaFormMode === "update"}
              />
              {empresaFormMode === "update" && (
                <p className="text-xs text-gray-500">
                  El RUT de la empresa es un identificador único y no puede ser modificado.
                </p>
              )}
              {empresaFormErrors.rut_empresa && (
                <p className="text-sm text-red-500 flex items-center gap-1">
                  <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                  {empresaFormErrors.rut_empresa}
                </p>
              )}
            </div>

            {/* Razón Social */}
            <div className="space-y-2">
              <Label htmlFor="razon_social" className="text-sm font-medium text-syc-blue-dark">
                Razón Social <span className="text-red-500">*</span>
              </Label>
              <Input
                id="razon_social"
                name="razon_social"
                type="text"
                placeholder="Ej: Empresa Consultora SPA"
                value={empresaFormData.razon_social}
                onChange={handleEmpresaFormChange}
                className={empresaFormErrors.razon_social ? "border-red-500" : ""}
                disabled={empresaFormLoading}
              />
              {empresaFormErrors.razon_social && (
                <p className="text-sm text-red-500 flex items-center gap-1">
                  <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                  {empresaFormErrors.razon_social}
                </p>
              )}
            </div>

            {/* ID de Cliente (Opcional) */}
            <div className="space-y-2">
              <Label htmlFor="cliente_id" className="text-sm font-medium text-syc-blue-dark">
                ID de Cliente <span className="text-gray-400">(Opcional)</span>
              </Label>
              <Input
                id="cliente_id"
                name="cliente_id"
                type="text"
                placeholder="Ej: 12345"
                value={empresaFormData.cliente_id}
                onChange={handleEmpresaFormChange}
                className={empresaFormErrors.cliente_id ? "border-red-500" : ""}
                disabled={empresaFormLoading}
              />
              {empresaFormErrors.cliente_id && (
                <p className="text-sm text-red-500 flex items-center gap-1">
                  <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                  {empresaFormErrors.cliente_id}
                </p>
              )}
            </div>

            {/* RUT del Representante (Opcional) */}
            <div className="space-y-2">
              <Label htmlFor="rut_usuario_representante" className="text-sm font-medium text-syc-blue-dark">
                RUT del Representante <span className="text-gray-400">(Opcional)</span>
                {empresaFormLoading && <span className="ml-2 text-xs text-orange-500">Cargando...</span>}
              </Label>
              <Input
                id="rut_usuario_representante"
                name="rut_usuario_representante"
                type="text"
                placeholder="Ej: 9.876.543-2"
                value={empresaFormData.rut_usuario_representante}
                onChange={handleEmpresaFormChange}
                className={empresaFormErrors.rut_usuario_representante ? "border-red-500" : ""}
                disabled={false} // Forzar que siempre sea editable (solo loading debe bloquear)
                readOnly={empresaFormMode === "update" && false} // Forzar que sea editable en modo update
              />
              {empresaFormErrors.rut_usuario_representante && (
                <p className="text-sm text-red-500 flex items-center gap-1">
                  <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                  {empresaFormErrors.rut_usuario_representante}
                </p>
              )}
              {/* Debug info */}
              {process.env.NODE_ENV === 'development' && (
                <p className="text-xs text-gray-500">
                  DEBUG: empresaFormLoading={String(empresaFormLoading)}, empresaFormMode={empresaFormMode}
                </p>
              )}
            </div>

            {/* Información Adicional */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-2">
                <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-white text-xs">i</span>
                </div>
                <div className="text-sm text-blue-800">
                  <p className="font-medium mb-1">Información importante:</p>
                  <ul className="space-y-1 text-xs">
                    <li>• Los campos marcados con <span className="text-red-500">*</span> son obligatorios</li>
                    <li>• El RUT debe tener formato válido (ej: 12.345.678-9)</li>
                    <li>• La razón social debe tener al menos 3 caracteres</li>
                    <li>• Los datos del representante son opcionales pero recomendables</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-end sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancelEmpresaForm}
              disabled={empresaFormLoading}
              className="w-full sm:w-auto"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleSaveEmpresa}
              disabled={empresaFormLoading}
              className="w-full sm:w-auto bg-syc-blue-dark hover:bg-syc-blue-dark/90"
            >
              {empresaFormLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  {empresaFormMode === "create" ? "Creando..." : "Actualizando..."}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span>{empresaFormMode === "create" ? "Crear Empresa" : "Actualizar Empresa"}</span>
                </div>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SeguimientoCursos;