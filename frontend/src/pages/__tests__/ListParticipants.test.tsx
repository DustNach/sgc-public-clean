// author: Javier Loncon Barria
import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ListParticipants from "../ListParticipants";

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

describe("ListParticipants page", () => {
  test("muestra el título 'Listado de Participantes'", async () => {
    render(
      <MemoryRouter>
        <ListParticipants />
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/listado de participantes/i)
    ).toBeInTheDocument();
  });

  test("llama al endpoint de inscripciones-participantes al montarse", async () => {
    render(
      <MemoryRouter>
        <ListParticipants />
      </MemoryRouter>
    );

    await screen.findByText(/listado de participantes/i);

    expect(fetchMock).toHaveBeenCalled();
    const firstCallUrl = fetchMock.mock.calls[0][0] as string;
    expect(firstCallUrl).toContain("/inscripciones-participantes/");
  });

  test("filtra la tabla de participantes según el texto de búsqueda", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => [
        {
          rut_usuario: "11.111.111-1",
          nombres: "Ana",
          apellidos: "Pérez",
          correo: "ana@example.com",
          telefono: "",
          codigo_curso: 123,
          nombre_curso: "Curso A",
          codigo_sence: null,
          fecha_inicio: null,
          fecha_fin: null,
          rut_empresa: "76.111.111-1",
          razon_social: "Empresa 1",
          diplomas: null,
          credencial: null,
        },
        {
          rut_usuario: "22.222.222-2",
          nombres: "Bruno",
          apellidos: "Gómez",
          correo: "bruno@example.com",
          telefono: "",
          codigo_curso: 456,
          nombre_curso: "Curso B",
          codigo_sence: null,
          fecha_inicio: null,
          fecha_fin: null,
          rut_empresa: "76.222.222-2",
          razon_social: "Empresa 2",
          diplomas: null,
          credencial: null,
        },
      ],
    } as any);

    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ListParticipants />
      </MemoryRouter>
    );

    expect(await screen.findByText("Ana")).toBeInTheDocument();
    expect(screen.getByText("Bruno")).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/buscar participantes/i);
    await user.clear(searchInput);
    await user.type(searchInput, "Ana");

    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.queryByText("Bruno")).not.toBeInTheDocument();
  });
});
