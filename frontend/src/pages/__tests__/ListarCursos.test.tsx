// author: Javier Loncon Barria
import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ListarCursos from "../ListarCursos";

let fetchMock: vi.SpyInstance;

// Mock básico de fetch para evitar llamadas reales a la API
beforeEach(() => {
  fetchMock = vi.spyOn(global, "fetch" as any).mockResolvedValue({
    ok: true,
    json: async () => [],
  } as any);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ListarCursos page", () => {
  test("muestra el título 'Listado de Versiones de Cursos'", async () => {
    render(
      <MemoryRouter>
        <ListarCursos />
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/listado de versiones de cursos/i)
    ).toBeInTheDocument();
  });

  test("llama al endpoint de curso-versiones al montarse", async () => {
    render(
      <MemoryRouter>
        <ListarCursos />
      </MemoryRouter>
    );

    await screen.findByText(/listado de versiones de cursos/i);

    expect(fetchMock).toHaveBeenCalled();
    const firstCallUrl = fetchMock.mock.calls[0][0] as string;
    expect(firstCallUrl).toContain("/curso-versiones/");
  });

  test("filtra la tabla según el texto de búsqueda", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => [
        {
          codigo_curso: 1001,
          codigo_sence: 2001,
          nombre_curso: "Curso de Seguridad",
          modalidad: "Curso Presencial",
          categoria_nombre: "Seguridad",
          propuesta_curso: null,
          informe_cierre: null,
        },
        {
          codigo_curso: 1002,
          codigo_sence: 2002,
          nombre_curso: "Curso de Ventas",
          modalidad: "Curso Presencial",
          categoria_nombre: "Comercial",
          propuesta_curso: null,
          informe_cierre: null,
        },
      ],
    } as any);

    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ListarCursos />
      </MemoryRouter>
    );

    // Esperar a que se rendericen ambos cursos
    expect(await screen.findByText("Curso de Seguridad")).toBeInTheDocument();
    expect(screen.getByText("Curso de Ventas")).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/buscar versión/i);
    await user.clear(searchInput);
    await user.type(searchInput, "Seguridad");

    // Debe quedar solo el curso de Seguridad visible
    expect(screen.getByText("Curso de Seguridad")).toBeInTheDocument();
    expect(screen.queryByText("Curso de Ventas")).not.toBeInTheDocument();
  });
});
