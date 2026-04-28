// author: Javier Loncon Barria
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Layout/Header";
import { toast } from "sonner";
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
};

const ParticipantHistory = () => {
  const { rut_usuario } = useParams<{ rut_usuario: string }>();
  const navigate = useNavigate();
  const [inscripciones, setInscripciones] = useState<Inscripcion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInscripciones = async () => {
      if (!rut_usuario) return;

      try {
        const headers = getAuthHeaders();
        const response = await fetch(
          `${API_BASE_URL}/inscripciones/participantes/?rut_usuario=${rut_usuario}`,
          { headers }
        );

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            toast.error("No autorizado para ver el historial. Inicie sesión nuevamente.");
            navigate("/login");
            return;
          }
          toast.error("Error al cargar el historial de inscripciones.");
          return;
        }

        const json = await response.json();
        const results = Array.isArray(json) ? json : (json as { results?: Inscripcion[] }).results || [];
        setInscripciones(results);
      } catch (error) {
        console.error("Error al cargar inscripciones:", error);
        toast.error("Error de red al cargar el historial.");
      } finally {
        setLoading(false);
      }
    };

    fetchInscripciones();
  }, [rut_usuario, navigate]);

  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("es-CL", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <div>
        <Header />
        <div className="container mx-auto px-3 py-4 sm:p-4">
          <div className="text-center py-8">
            <p>Cargando historial de cursos...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Header />
      <div className="container mx-auto px-3 py-4 sm:p-4">
        <Card>
          <CardHeader className="bg-primary text-primary-foreground rounded-t-lg">
            <CardTitle className="flex items-center justify-between">
              <span>Historial de Cursos</span>
              <span className="text-sm font-normal">
                {formatRut(rut_usuario || "")}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            {inscripciones.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>No se encontraron inscripciones para este participante.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {inscripciones.map((inscripcion) => (
                  <Card key={`${inscripcion.rut_usuario}-${inscripcion.codigo_curso}-${inscripcion.rut_empresa}`} className="border-l-4 border-l-blue-500">
                    <CardContent className="p-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Información del Curso */}
                        <div className="space-y-2">
                          <h3 className="font-semibold text-lg text-blue-600">
                            {inscripcion.nombre_curso}
                          </h3>
                          <div className="space-y-1 text-sm">
                            <p>
                              <span className="font-medium">Código Curso:</span>{" "}
                              {inscripcion.codigo_curso}
                            </p>
                            <p>
                              <span className="font-medium">Código Sence:</span>{" "}
                              {inscripcion.codigo_sence || "N/A"}
                            </p>
                            <p>
                              <span className="font-medium">Inicio:</span>{" "}
                              {formatDate(inscripcion.fecha_inicio)}
                            </p>
                            <p>
                              <span className="font-medium">Término:</span>{" "}
                              {formatDate(inscripcion.fecha_fin)}
                            </p>
                          </div>
                        </div>

                        {/* Información de la Empresa */}
                        <div className="space-y-2">
                          <h4 className="font-semibold text-green-600">Empresa Asignada</h4>
                          <div className="space-y-1 text-sm">
                            <p>
                              <span className="font-medium">Razón Social:</span>{" "}
                              {inscripcion.razon_social}
                            </p>
                            <p>
                              <span className="font-medium">RUT Empresa:</span>{" "}
                              {formatRut(inscripcion.rut_empresa)}
                            </p>
                          </div>

                          {/* Documentos */}
                          <div className="mt-4 space-y-1 text-sm">
                            <p>
                              <span className="font-medium">Diplomas:</span>{" "}
                              {inscripcion.diplomas ? (
                                <span className="text-green-600">✓ Disponible</span>
                              ) : (
                                <span className="text-muted-foreground">Pendiente</span>
                              )}
                            </p>
                            <p>
                              <span className="font-medium">Credencial:</span>{" "}
                              {inscripcion.credencial ? (
                                <span className="text-green-600">✓ Disponible</span>
                              ) : (
                                <span className="text-muted-foreground">Pendiente</span>
                              )}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            <div className="mt-6 flex justify-center gap-3">
              <Button
                onClick={() => {
                  // Navegación inteligente según el rol
                  const token = localStorage.getItem("accessToken");
                  if (token) {
                    try {
                      const [, payload] = token.split(".");
                      const data = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
                      const role = data.role;
                      
                      if (role === "ADMIN") {
                        navigate("/listar-participantes");
                      } else if (role === "PARTICIPANTE") {
                        navigate("/participante/mis-cursos");
                      } else {
                        navigate(-1);
                      }
                    } catch (error) {
                      navigate(-1);
                    }
                  } else {
                    navigate(-1);
                  }
                }}
                variant="outline"
                className="w-full md:w-auto"
              >
                Volver
              </Button>
              
              {/* Botón adicional para administradores */}
              <Button
                onClick={() => navigate(`/editar-participante/${rut_usuario}`)}
                variant="default"
                className="w-full md:w-auto"
              >
                Editar Participante
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ParticipantHistory;
