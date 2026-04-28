// author: Javier Loncon Barria
// author: Senior Developer - Vista de Participantes por Curso (basada en ParticipantHistory)
import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Header from "@/components/Layout/Header";
import Footer from "@/components/Layout/Footer";
import { toast } from "sonner";
import { ArrowLeft, Users, Building, Search } from "lucide-react";
import { getAuthHeaders } from "@/lib/utils";
import { API_BASE_URL } from "@/lib/apiConfig";
import { formatRut } from "@/utils/rutValidation";

type Inscripcion = {
  rut_usuario: string;
  nombres: string;
  apellidos: string;
  correo: string;
  telefono: string;
  codigo_curso: number;
  nombre_curso: string;
  codigo_sence: number;
  fecha_inicio: string;
  fecha_fin: string;
  rut_empresa: string;
  razon_social: string;
  diplomas: string;
  credencial: string;
  cliente_id: number;
  cliente_nombre: string;
};

const ParticipantesPorCurso = () => {
  const { codigo_curso } = useParams<{ codigo_curso: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [inscripciones, setInscripciones] = useState<Inscripcion[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // Obtener datos del curso desde el estado de navegación
  const cursoData = location.state as {
    codigo_curso: number;
    nombre_curso: string;
  } | null;

  useEffect(() => {
    const fetchInscripciones = async () => {
      if (!codigo_curso) return;

      try {
        const headers = getAuthHeaders();
        const response = await fetch(
          `${API_BASE_URL}/inscripciones/participantes/?codigo_curso=${codigo_curso}`,
          { headers }
        );

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            toast.error("No autorizado para ver los participantes. Inicie sesión nuevamente.");
            navigate("/login");
            return;
          }
          toast.error("Error al cargar los participantes del curso.");
          return;
        }

        const json = await response.json();
        const results = Array.isArray(json) ? json : (json as { results?: Inscripcion[] }).results || [];
        setInscripciones(results);
      } catch (error) {
        console.error("Error al cargar inscripciones:", error);
        toast.error("Error de red al cargar los participantes.");
      } finally {
        setLoading(false);
      }
    };

    fetchInscripciones();
  }, [codigo_curso, navigate]);

  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("es-CL", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // Filtrar participantes
  const participantesFiltrados = inscripciones.filter(
    (inscripcion) =>
      inscripcion.nombres.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inscripcion.apellidos.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inscripcion.rut_usuario.includes(searchTerm) ||
      inscripcion.razon_social.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inscripcion.rut_empresa.includes(searchTerm)
  );

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <div className="container mx-auto px-3 py-4 sm:p-4 flex-grow">
          <div className="text-center py-8">
            <p>Cargando participantes del curso...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <div className="container mx-auto px-3 py-4 sm:p-4 flex-grow">
        <div className="border bg-card text-card-foreground rounded-2xl shadow-lg border-none mb-8">
          {/* Header */}
          <div className="flex flex-col space-y-1.5 bg-syc-blue-dark rounded-t-2xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/listar-cursos")}
                  className="text-white hover:bg-white/20"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Volver
                </Button>
                <div>
                  <h2 className="text-xl font-bold text-accent flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Participantes del Curso
                  </h2>
                  <p className="text-sm text-white/80">
                    {cursoData?.nombre_curso || `Código: ${codigo_curso}`}
                  </p>
                </div>
              </div>
              <div className="text-sm text-white/60 bg-white/10 px-3 py-1 rounded-full">
                {participantesFiltrados.length} participantes
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6">
            {/* Buscador */}
            <div className="mb-6">
              <Label htmlFor="search">Buscar Participante</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  id="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por nombre, RUT, empresa..."
                  className="pl-10 w-full"
                />
              </div>
            </div>

            {/* Lista de Participantes */}
            <div className="space-y-4">
              {participantesFiltrados.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {searchTerm 
                    ? "No se encontraron participantes que coincidan con la búsqueda"
                    : "No hay participantes inscritos en este curso"
                  }
                </div>
              ) : (
                participantesFiltrados.map((inscripcion, index) => (
                  <Card key={`${inscripcion.rut_usuario}-${inscripcion.rut_empresa}`} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg">
                            {inscripcion.nombres} {inscripcion.apellidos}
                          </CardTitle>
                          <p className="text-sm text-muted-foreground">
                            RUT: {formatRut(inscripcion.rut_usuario)}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          {inscripcion.diplomas && (
                            <div className="w-3 h-3 bg-green-500 rounded-full" title="Diploma" />
                          )}
                          {inscripcion.credencial && (
                            <div className="w-3 h-3 bg-blue-500 rounded-full" title="Credencial" />
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="font-medium">Contacto:</p>
                          {inscripcion.correo && <p>{inscripcion.correo}</p>}
                          {inscripcion.telefono && <p>{inscripcion.telefono}</p>}
                        </div>
                        <div>
                          <p className="font-medium">Empresa:</p>
                          <p>{inscripcion.razon_social}</p>
                          <p className="text-muted-foreground">RUT: {formatRut(inscripcion.rut_empresa)}</p>
                        </div>
                        <div>
                          <p className="font-medium">Curso:</p>
                          <p>{inscripcion.nombre_curso}</p>
                          <p className="text-muted-foreground">Código: {inscripcion.codigo_curso}</p>
                        </div>
                        <div>
                          <p className="font-medium">Fechas:</p>
                          <p>Inicio: {formatDate(inscripcion.fecha_inicio)}</p>
                          <p>Fin: {formatDate(inscripcion.fecha_fin)}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>

            {/* Resumen */}
            {!loading && inscripciones.length > 0 && (
              <div className="mt-6 p-4 bg-muted/50 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="font-medium">Total de Participantes:</span>{" "}
                    {inscripciones.length}
                  </div>
                  <div>
                    <span className="font-medium">Empresas Representadas:</span>{" "}
                    {new Set(inscripciones.map(i => i.rut_empresa)).size}
                  </div>
                  <div>
                    <span className="font-medium">Con Documentos:</span>{" "}
                    {inscripciones.filter(i => i.diplomas || i.credencial).length}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
};

export default ParticipantesPorCurso;
