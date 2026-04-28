// author: Javier Loncon Barria
import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import RegisterParticipants from "../RegisterParticipants";

const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();
const mockValidateRut = vi.fn();
const mockCleanRut = vi.fn((rut: string) => rut);
const mockGetAuthHeaders = vi.fn(() => ({ Authorization: "Bearer test" }));
const mockNavigate = vi.fn();

vi.mock("sonner", () => ({
  toast: {
    error: (...args: any[]) => mockToastError(...args),
    success: (...args: any[]) => mockToastSuccess(...args),
  },
}));

vi.mock("@/utils/rutValidation", () => ({
  validateRut: (rut: string) => mockValidateRut(rut),
  cleanRut: (rut: string) => mockCleanRut(rut),
}));

vi.mock("@/lib/utils", async () => {
  const actual = await vi.importActual<typeof import("@/lib/utils")>(
    "@/lib/utils",
  );
  return {
    ...actual,
    getAuthHeaders: (...args: any[]) => mockGetAuthHeaders(...args),
  };
});

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>(
    "react-router-dom",
  );
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

let fetchMock: vi.SpyInstance;

describe("RegisterParticipants page", () => {
  beforeEach(() => {
    fetchMock = vi
      .spyOn(global, "fetch" as any)
      .mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({}),
      } as Response);

    mockToastError.mockReset();
    mockToastSuccess.mockReset();
    mockValidateRut.mockReset();
    mockCleanRut.mockReset();
    mockGetAuthHeaders.mockReset();
    mockNavigate.mockReset();

    mockValidateRut.mockReturnValue({ valid: true, message: "OK" });
    mockCleanRut.mockImplementation((rut: string) => rut);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderCreateMode = () => {
    return render(
      <MemoryRouter initialEntries={["/participantes/nuevo"]}>
        <Routes>
          <Route
            path="/participantes/nuevo"
            element={<RegisterParticipants />}
          />
        </Routes>
      </MemoryRouter>,
    );
  };

  const renderEditMode = (rutUsuario: string) => {
    return render(
      <MemoryRouter initialEntries={[`/participantes/editar/${rutUsuario}`]}>
        <Routes>
          <Route
            path="/participantes/editar/:rut_usuario"
            element={<RegisterParticipants />}
          />
        </Routes>
      </MemoryRouter>,
    );
  };

  test("muestra el título de creación cuando no hay rut_usuario en la URL", () => {
    renderCreateMode();

    expect(
      screen.getByText("Inscribir Nuevo Participante"),
    ).toBeInTheDocument();
  });

  test("muestra el banner de edición y carga datos del participante cuando hay rut_usuario", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [
        {
          rut_usuario: "11.111.111-1",
          nombres: "Ana",
          apellidos: "Pérez",
          correo: "ana@example.cl",
          telefono: "123456789",
          codigo_curso: 1234,
          codigo_sence: 9999,
          nombre_curso: "Curso Seguridad",
          fecha_inicio: "2024-01-01",
          fecha_fin: "2024-01-31",
          rut_empresa: "76.111.111-1",
          razon_social: "Empresa X",
        },
      ],
    } as Response);

    renderEditMode("11.111.111-1");

    expect(
      await screen.findByText(/modo de edición \(admin\)/i),
    ).toBeInTheDocument();

    expect(await screen.findByDisplayValue("Ana")).toBeInTheDocument();
    expect(
      await screen.findByDisplayValue("Curso Seguridad"),
    ).toBeInTheDocument();
  });

  test("no envía el formulario si las contraseñas no coinciden (creación)", async () => {
    const user = userEvent.setup();

    renderCreateMode();

    await user.type(
      screen.getByLabelText(/rut participante/i),
      "11.111.111-1",
    );
    await user.type(screen.getByLabelText(/nombres/i), "Juan");
    await user.type(screen.getByLabelText(/apellidos/i), "Pérez");

    await user.type(screen.getByLabelText(/^clave/i), "syc111111111123");
    await user.type(
      screen.getByLabelText(/confirmar clave/i),
      "diferente",
    );

    await user.click(
      screen.getByRole("button", { name: /inscribir participante/i }),
    );

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "Las contraseñas no coinciden.",
      );
    });

    // No debería intentar guardar nada
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("requiere contraseña en modo creación", async () => {
    const user = userEvent.setup();

    renderCreateMode();

    await user.type(
      screen.getByLabelText(/rut participante/i),
      "11.111.111-1",
    );
    await user.type(screen.getByLabelText(/nombres/i), "Juan");
    await user.type(screen.getByLabelText(/apellidos/i), "Pérez");

    // No escribir contraseña

    const [mainForm] = document.querySelectorAll("form");
    fireEvent.submit(mainForm as HTMLFormElement);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "La contraseña es obligatoria (mín. 6 caracteres).",
      );
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("requiere seleccionar un curso para la inscripción en creación", async () => {
    const user = userEvent.setup();

    renderCreateMode();

    await user.type(
      screen.getByLabelText(/rut participante/i),
      "11.111.111-1",
    );
    await user.type(screen.getByLabelText(/nombres/i), "Juan");
    await user.type(screen.getByLabelText(/apellidos/i), "Pérez");

    await user.type(screen.getByLabelText(/^clave/i), "syc111111111123");
    await user.type(
      screen.getByLabelText(/confirmar clave/i),
      "syc111111111123",
    );

    await user.click(
      screen.getByRole("button", { name: /inscribir participante/i }),
    );

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "Debe seleccionar un curso para la inscripción.",
      );
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("muestra error si se intenta cambiar la contraseña a una muy corta en edición", async () => {
    const user = userEvent.setup();

    // 1) GET inicial para cargar datos del participante
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [
        {
          rut_usuario: "11.111.111-1",
          nombres: "Ana",
          apellidos: "Pérez",
          correo: "ana@example.cl",
          telefono: "123456789",
          codigo_curso: 1234,
          codigo_sence: 9999,
          nombre_curso: "Curso Seguridad",
          fecha_inicio: "2024-01-01",
          fecha_fin: "2024-01-31",
          rut_empresa: "76.111.111-1",
          razon_social: "Empresa X",
        },
      ],
    } as Response);

    renderEditMode("11.111.111-1");

    expect(await screen.findByDisplayValue("Ana")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/^clave/i), "123");
    await user.type(screen.getByLabelText(/confirmar clave/i), "123");

    await user.click(
      screen.getByRole("button", { name: /actualizar participante/i }),
    );

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "La contraseña debe tener al menos 6 caracteres.",
      );
    });

    // Solo se debe haber hecho el GET inicial
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("no actualiza si el RUT es inválido en modo edición", async () => {
    const user = userEvent.setup();

    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [
        {
          rut_usuario: "11.111.111-1",
          nombres: "Ana",
          apellidos: "Pérez",
          correo: "ana@example.cl",
          telefono: "123456789",
          codigo_curso: 1234,
          codigo_sence: 9999,
          nombre_curso: "Curso Seguridad",
          fecha_inicio: "2024-01-01",
          fecha_fin: "2024-01-31",
          rut_empresa: "76.111.111-1",
          razon_social: "Empresa X",
        },
      ],
    } as Response);

    mockValidateRut.mockReturnValueOnce({
      valid: false,
      message: "RUT inválido",
    });

    renderEditMode("11.111.111-1");

    expect(await screen.findByDisplayValue("Ana")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /actualizar participante/i }),
    );

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("RUT inválido");
    });

    // Solo el GET inicial, sin PATCH/POST adicionales
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("actualiza participante e inscripción correctamente en modo edición", async () => {
    const user = userEvent.setup();

    // 1) GET inicial para cargar datos del participante
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => [
          {
            rut_usuario: "11.111.111-1",
            nombres: "Ana",
            apellidos: "Pérez",
            correo: "ana@example.cl",
            telefono: "123456789",
            codigo_curso: 1234,
            codigo_sence: 9999,
            nombre_curso: "Curso Seguridad",
            fecha_inicio: "2024-01-01",
            fecha_fin: "2024-01-31",
            rut_empresa: "76.111.111-1",
            razon_social: "Empresa X",
          },
        ],
      } as Response)
      // 2) PATCH usuario
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({}),
      } as Response)
      // 3) PATCH inscripción
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({}),
      } as Response);

    renderEditMode("11.111.111-1");

    expect(await screen.findByDisplayValue("Ana")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /actualizar participante/i }),
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(3);
    });

    const [, patchUserCall, patchInscripcionCall] =
      fetchMock.mock.calls as [
        [RequestInfo, any],
        [RequestInfo, any],
        [RequestInfo, any],
      ];

    expect(String(patchUserCall[0])).toContain("/usuarios/");
    expect(patchUserCall[1].method).toBe("PATCH");

    expect(String(patchInscripcionCall[0])).toContain("/inscripciones/");
    expect(patchInscripcionCall[1].method).toBe("PATCH");

    expect(mockToastSuccess).toHaveBeenCalledWith(
      "Participante e inscripción actualizados correctamente.",
    );
    expect(mockNavigate).toHaveBeenCalledWith("/listar-participantes");
  });
});
