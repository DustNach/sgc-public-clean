// author: Javier Loncon Barria
// Update this page (the content is just a fallback if you fail to update the page)
import Header from "@/components/Layout/Header";
import Footer from "@/components/Layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { Briefcase, Book, Users, ListChecks, FileText } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-1 container mx-auto px-3 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Panel principal</h1>
          <p className="text-muted-foreground">
            Selecciona una opción para gestionar empresas, cursos, participantes y seguimiento.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base font-semibold">Empresas</CardTitle>
              <Briefcase className="w-5 h-5 text-primary" />
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Ver y gestionar las empresas registradas.
              </p>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => navigate("/listar-empresas")}>Listar</Button>
                <Button size="sm" variant="outline" onClick={() => navigate("/registrar-empresa")}>
                  Registrar nueva
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base font-semibold">Cursos</CardTitle>
              <Book className="w-5 h-5 text-primary" />
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Administrar la oferta de cursos y sus versiones.
              </p>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => navigate("/listar-cursos")}>Listar</Button>
                <Button size="sm" variant="outline" onClick={() => navigate("/registrar-cursos")}>
                  Registrar curso
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base font-semibold">Participantes</CardTitle>
              <Users className="w-5 h-5 text-primary" />
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Gestionar participantes inscritos en cursos.
              </p>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => navigate("/listar-participantes")}>Listar</Button>
                <Button size="sm" variant="outline" onClick={() => navigate("/registrar-participantes")}>
                  Registrar participante
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base font-semibold">Seguimiento de cursos</CardTitle>
              <ListChecks className="w-5 h-5 text-primary" />
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Ver y actualizar el estado de ejecución, DJ y pagos.
              </p>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => navigate("/listar-seguimiento")}>Listado</Button>
                <Button size="sm" variant="outline" onClick={() => navigate("/seguimiento-cursos")}>
                  Nuevo registro
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base font-semibold">Dashboard Ejecutivo</CardTitle>
              <FileText className="w-5 h-5 text-primary" />
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                KPIs financieros, métricas operacionales y análisis de tendencias.
              </p>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => navigate("/dashboard")}>
                  Dashboard Ejecutivo
                </Button>
                <Button size="sm" variant="outline" onClick={() => navigate("/admin")}>
                  Dashboard Básico
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Index;
