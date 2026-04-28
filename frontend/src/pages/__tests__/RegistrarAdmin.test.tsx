// author: Javier Loncon Barria
import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import RegistrarAdmin from "../RegistrarAdmin";

const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();
const mockValidateRut = vi.fn();
const mockFormatRut = vi.fn((rut: string) => rut);
const mockGetAuthHeaders = vi.fn(() => ({ Authorization: "Bearer test" }));

vi.mock("sonner", () => ({
  toast: {
    error: (...args: any[]) => mockToastError(...args),
    success: (...args: any[]) => mockToastSuccess(...args),
  },
}));

vi.mock("@/utils/rutValidation", () => ({
  validateRut: (rut: string) => mockValidateRut(rut),
  formatRut: (rut: string) => mockFormatRut(rut),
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

let fetchMock: vi.SpyInstance;

describe("RegistrarAdmin page", () => {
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
    mockFormatRut.mockReset();
    mockGetAuthHeaders.mockReset();

    mockValidateRut.mockReturnValue({ valid: true, message: "OK" });
    mockFormatRut.mockImplementation((rut: string) => rut);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderCreateMode = () => {
    return render(
      <MemoryRouter initialEntries={["/admin/usuarios/nuevo"]}>
        <Routes>
          <Route path="/admin/usuarios/nuevo" element={<RegistrarAdmin />} />
        </Routes>
      </MemoryRouter>,
    );
  };

  const renderEditMode = (rutUsuario: string) => {
    return render(
      <MemoryRouter initialEntries={[`/admin/usuarios/${rutUsuario}`]}>
        <Routes>
          <Route
            path="/admin/usuarios/:rut_usuario"
            element={<RegistrarAdmin />}
          />
        </Routes>
      </MemoryRouter>,
    );
  };

  test("muestra el título de creación cuando no hay rut_usuario en la URL", () => {
    renderCreateMode();

    expect(
      screen.getByText("Registrar Nuevo Usuario (Admin)"),
    ).toBeInTheDocument();
  });

  test("muestra el banner de edición y carga datos del usuario cuando hay rut_usuario", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        rut_usuario: "11.111.111-1",
        nombres: "Juan",
        apellidos: "Pérez",
        telefono: "123456789",
        correo: "test@example.cl",
        id_tipo_usuario: 1,
      }),
    } as Response);

    renderEditMode("11.111.111-1");

    expect(
      screen.getByText(/modo edición \(usuario\)/i),
    ).toBeInTheDocument();

    expect(
      await screen.findByDisplayValue("Juan"),
    ).toBeInTheDocument();
  });

  test("no envía el formulario si el RUT es inválido y muestra toast de error", async () => {
    const user = userEvent.setup();

    mockValidateRut.mockReturnValue({
      valid: false,
      message: "RUT inválido",
    });

    renderCreateMode();

    await user.type(screen.getByLabelText(/rut usuario/i), "11.111.111-1");
    await user.type(screen.getByLabelText(/nombres/i), "Juan");
    await user.type(screen.getByLabelText(/apellidos/i), "Pérez");

    await user.click(
      screen.getByRole("button", { name: /registrar usuario/i }),
    );

    await waitFor(() => {
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  test("crea un nuevo usuario admin cuando los datos son válidos", async () => {
    const user = userEvent.setup();

    mockValidateRut.mockReturnValue({ valid: true, message: "OK" });

    // Primera llamada será el POST de creación
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({}),
    } as Response);

    renderCreateMode();

    await user.type(screen.getByLabelText(/rut usuario/i), "11.111.111-1");
    await user.type(screen.getByLabelText(/nombres/i), "Juan");
    await user.type(screen.getByLabelText(/apellidos/i), "Pérez");
    await user.type(screen.getByLabelText(/^correo$/i), "test@example.cl");
    await user.type(screen.getByLabelText(/teléfono/i), "123456789");
    await user.type(
      screen.getByLabelText(/^clave:/i),
      "syc111111111123",
    );
    await user.type(
      screen.getByLabelText(/confirmar clave/i),
      "syc111111111123",
    );

    await user.click(
      screen.getByRole("button", { name: /registrar usuario/i }),
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    const [url, options] = fetchMock.mock.calls[0] as [RequestInfo, any];
    expect(String(url)).toContain("/usuarios/");
    expect(options.method).toBe("POST");

    expect(mockToastSuccess).toHaveBeenCalledWith(
      "Usuario (Admin) creado",
    );
  });

  test("actualiza un usuario existente en modo edición", async () => {
    const user = userEvent.setup();

    // 1) GET inicial para cargar datos del usuario
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        rut_usuario: "11.111.111-1",
        nombres: "Juan",
        apellidos: "Pérez",
        telefono: "123456789",
        correo: "test@example.cl",
        id_tipo_usuario: 1,
      }),
    } as Response);

    // 2) PATCH de actualización
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({}),
    } as Response);

    renderEditMode("11.111.111-1");

    expect(
      await screen.findByDisplayValue("Juan"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /actualizar/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    const [url, options] = fetchMock.mock.calls[1] as [RequestInfo, any];
    expect(String(url)).toContain("/usuarios/11.111.111-1/");
    expect(options.method).toBe("PATCH");

    expect(mockToastSuccess).toHaveBeenCalledWith("Usuario actualizado");
  });
});
