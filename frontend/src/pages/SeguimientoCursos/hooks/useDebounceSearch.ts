import { useState, useEffect } from "react";

/**
 * Hook para búsqueda con debounce
 * @param searchTerm - Término de búsqueda
 * @param fetchFn - Función async que realiza la búsqueda
 * @param delay - Delay en ms (default 500)
 * @param minLength - Longitud mínima para buscar (default 3)
 * @returns Resultados, loading state y función para limpiar
 */
export const useDebounceSearch = <T>(
  searchTerm: string,
  fetchFn: (term: string) => Promise<T[]>,
  delay: number = 500,
  minLength: number = 3
) => {
  const [results, setResults] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    // Si el término es muy corto, limpiar resultados
    if (searchTerm.length < minLength) {
      setResults([]);
      setShowResults(false);
      return;
    }

    setLoading(true);

    // Crear AbortController para cancelar request anterior
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const data = await fetchFn(searchTerm);
        setResults(data);
        setShowResults(true);
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          // Request cancelado, ignorar
          return;
        }
        console.error("Error en búsqueda:", error);
        setResults([]);
        setShowResults(false);
      } finally {
        setLoading(false);
      }
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
      setLoading(false);
    };
  }, [searchTerm, delay, minLength]);

  const clearResults = () => {
    setResults([]);
    setShowResults(false);
  };

  return {
    results,
    loading,
    showResults,
    setShowResults,
    clearResults,
  };
};
