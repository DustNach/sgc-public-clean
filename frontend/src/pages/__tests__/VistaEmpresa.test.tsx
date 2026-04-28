// author: Javier Loncon Barria
import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import VistaEmpresa from "../VistaEmpresa";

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

describe("VistaEmpresa page", () => {
  test("muestra el título 'Gestión de Cursos y Participantes'", async () => {
    render(<VistaEmpresa />);

    expect(
      await screen.findByText(/gestión de cursos y participantes/i)
    ).toBeInTheDocument();
  });

  test("llama al endpoint de inscripciones-participantes al montarse", async () => {
    render(<VistaEmpresa />);

    await screen.findByText(/gestión de cursos y participantes/i);

    expect(fetchMock).toHaveBeenCalled();
    const firstCallUrl = fetchMock.mock.calls[0][0] as string;
    expect(firstCallUrl).toContain("/inscripciones-participantes/");
  });

  test("filtra cursos y participantes según el cuadro de búsqueda", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => [
        {
          rut_usuario: "11.111.111-1",
          nombres: "Ana",
          apellidos: "Pérez",
          correo: "",
          telefono: "",
          codigo_curso: 1,
          nombre_curso: "Curso Seguridad",
          codigo_sence: null,
          fecha_inicio: null,
          fecha_fin: "2024-01-01",
          rut_empresa: "76.111.111-1",
          razon_social: "Empresa X",
          diplomas: null,
          credencial: null,
          propuesta_curso: null,
          informe_cierre: null,
        },
        {
          rut_usuario: "22.222.222-2",
          nombres: "Bruno",
          apellidos: "Gómez",
          correo: "",
          telefono: "",
          codigo_curso: 2,
          nombre_curso: "Curso Ventas",
          codigo_sence: null,
          fecha_inicio: null,
          fecha_fin: "2024-01-01",
          rut_empresa: "76.111.111-1",
          razon_social: "Empresa X",
          diplomas: null,
          credencial: null,
          propuesta_curso: null,
          informe_cierre: null,
        },
      ],
    } as any);

    const user = userEvent.setup();

    render(<VistaEmpresa />);

    expect(
      await screen.findByText(/gestión de cursos y participantes/i)
    ).toBeInTheDocument();

    // Ambos cursos visibles inicialmente
    expect(screen.getByText("Curso Seguridad")).toBeInTheDocument();
    expect(screen.getByText("Curso Ventas")).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(
      /buscar por nombre del curso, rut o nombre del participante/i
    );
    await user.clear(searchInput);
    await user.type(searchInput, "Seguridad");

    expect(screen.getByText("Curso Seguridad")).toBeInTheDocument();
    expect(screen.queryByText("Curso Ventas")).not.toBeInTheDocument();
  });
});
