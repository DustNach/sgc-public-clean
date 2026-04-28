// author: Javier Loncon Barria
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Layout/Header";

const SearchDocuments = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [results, setResults] = useState([]);

  const handleSearch = () => {
    // Simulate search
    console.log("Searching for:", searchTerm);
    // Placeholder results
    setResults([
      { id: 1, name: "Documento 1", type: "PDF", date: "2023-01-01" },
      { id: 2, name: "Documento 2", type: "Excel", date: "2023-02-01" },
    ]);
  };

  return (
    <div>
      <Header />
      <div className="container mx-auto p-4">
        <Card>
          <CardHeader>
            <CardTitle>Buscar documentos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <Label htmlFor="search">Término de búsqueda</Label>
              <div className="flex gap-2">
                <Input
                  id="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Ingrese término de búsqueda"
                />
                <Button onClick={handleSearch}>Buscar</Button>
              </div>
            </div>

            {results.length > 0 && (
              <div>
                <h3>Resultados:</h3>
                <ul>
                  {results.map((result) => (
                    <li key={result.id}>
                      {result.name} - {result.type} - {result.date}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SearchDocuments;
