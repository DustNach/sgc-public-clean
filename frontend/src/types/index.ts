// Types centralizados para toda la aplicación

// --- USUARIOS ---
export type Usuario = {
  rut_usuario: string;
  nombres: string;
  apellidos: string;
  telefono?: string;
  correo?: string;
  id_tipo_usuario: number;
};

export type Participante = {
  rut_usuario: string;
  nombres: string;
  apellidos: string;
  correo: string;
  telefono: string;
  id_tipo_usuario: number;
};

// --- EMPRESAS ---
export type Empresa = {
  rut_empresa: string;
  razon_social: string;
  rut_usuario_representante?: string | null;
  cliente_nombre?: string | null;
  cliente_id?: number | null;
};

// --- CURSOS ---
export type Curso = {
  codigo_curso: string;
  nombre_curso: string;
  codigo_sence: string;
  fecha_inicio: string;
  fecha_termino: string;
};

export type CursoVersion = {
  codigo_curso: number; // PK de version_curso
  codigo_sence: number; // FK a curso
  nombre_curso: string; // de tabla curso
  modalidad:
    | "E-Learning Sincrónico"
    | "E-Learning Asincrónico"
    | "Curso Presencial";
  categoria_nombre: string; // Join con categoria
  propuesta_curso: string | null;
  informe_cierre: string | null;
};

export type PaginatedCursoVersionResponse = {
  results?: CursoVersion[];
  next?: string | null;
};

// --- INSCRIPCIONES ---
export type Inscripcion = {
  id_inscripcion: number;
  usuario: Usuario;
  curso: Curso;
  empresa: Empresa;
  diplomas: string | null;
  credencial: string | null;
};

export type InscripcionApi = {
  id: number;
  rut_usuario: string;
  nombres: string;
  apellidos: string;
  correo: string;
  telefono: string;
  id_tipo_usuario: number;
  codigo_curso: string;
  nombre_curso: string;
  codigo_sence: string;
  fecha_inicio: string;
  fecha_termino: string;
  razon_social: string;
  rut_empresa: string;
  diplomas: string | null;
  credencial: string | null;
};

// --- REGISTROS ---
export type CourseRegistration = {
  id_registro: number;
  razon_social: string;
  rut_empresa: string;
  nombre_curso: string;
  modalidad:
    | "E-Learning Sincrónico"
    | "E-Learning Asincrónico"
    | "Curso Presencial";
  codigo_sence: string;
  codigo_curso: string;
  fecha_propuesta: string;
  fecha_inicio: string;
  fecha_fin: string;
  num_participantes: number;
  num_participantes_asist: number;
  part_notas_pend: number;
  djp: "Faltan" | "Emitidos";
  faltantes_djp: number;
  valor_participante: number;
  orden_compra: string;
  numero_factura: string;
  facturacion_otic: number;
  facturacion_costo_empresa: number;
  estado_curso: string;
  estado_pago: string;
  observacion: string;
  es_individual: boolean;
  tipo_documento_bf?: string;
};

// --- BÚSQUEDA ---
export type SearchResult = {
  rut: string;
  nombre: string;
};

export type CursoBD = {
  codigo_sence: string;
  nombre_curso: string;
  modalidad: string;
};

// --- TIPOS DE USUARIO ---
export const tipoUsuarioMap: { [key: number]: string } = {
  1: "Administrador",
  2: "Cliente / Empresa",
  3: "Participante",
};

export type TabValue = "todos" | "sence" | "individual";
