// author: Javier Loncon Barria
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Layout/Header";

const UploadDocuments = () => {
  const [formData, setFormData] = useState({
    codigoCurso: "",
    codigoSence: "",
    file: null,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, file: e.target.files?.[0] || null });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Uploading document:", formData);
    // In a real app, submit to backend
  };

  return (
    <div>
      <Header />
      <div className="container mx-auto p-4">
        <Card>
          <CardHeader>
            <CardTitle>Subir documentos</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <Label htmlFor="codigoCurso">Codigo Curso</Label>
                  <Input
                    id="codigoCurso"
                    name="codigoCurso"
                    value={formData.codigoCurso}
                    onChange={handleChange}
                    placeholder="Ingrese codigo curso"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="codigoSence">Codigo Sence</Label>
                  <Input
                    id="codigoSence"
                    name="codigoSence"
                    value={formData.codigoSence}
                    onChange={handleChange}
                    placeholder="Ingrese codigo sence"
                    required
                  />
                </div>
              </div>

              <div className="mb-4">
                <Label htmlFor="file">Seleccionar archivo</Label>
                <Input
                  id="file"
                  name="file"
                  type="file"
                  onChange={handleFileChange}
                  required
                />
              </div>

              <Button type="submit">Subir</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default UploadDocuments;
