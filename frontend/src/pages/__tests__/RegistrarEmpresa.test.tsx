// author: Javier Loncon Barria
import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import RegistrarEmpresa from "../RegistrarEmpresa";

const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();
const mockValidateRut = vi.fn();
const mockFormatRut = vi.fn((rut: string) => rut);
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

describe("RegistrarEmpresa page", () => {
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
    mockNavigate.mockReset();

    mockValidateRut.mockReturnValue({ valid: true, message: "OK" });
    mockFormatRut.mockImplementation((rut: string) => rut);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderCreateMode = () => {
    return render(
      <MemoryRouter initialEntries={["/registrar-empresa"]}>
        <Routes>
          <Route path="/registrar-empresa" element={<RegistrarEmpresa />} />
        </Routes>
      </MemoryRouter>,
    );
  };

  const renderEditEmpresaMode = (rutEmpresa: string) => {
    return render(
      <MemoryRouter initialEntries={[`/empresas/${rutEmpresa}`]}>
        <Routes>
          <Route path="/empresas/:rut_empresa" element={<RegistrarEmpresa />} />
        </Routes>
      </MemoryRouter>,
    );
  };

  const renderEditUsuarioMode = (rutUsuario: string) => {
    return render(
      <MemoryRouter initialEntries={[`/usuarios/${rutUsuario}`]}>
        <Routes>
          <Route path="/usuarios/:rut_usuario" element={<RegistrarEmpresa />} />
        </Routes>
      </MemoryRouter>,
    );
  };

  test("muestra el título de creación cuando no hay parámetros en la URL", () => {
    renderCreateMode();

    expect(
      screen.getByText("Registrar Nueva Empresa y Representante"),
    ).toBeInTheDocument();
  });

  test("muestra banner de edición de empresa y carga datos cuando hay rut_empresa", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        rut_empresa: "76.111.111-1",
        razon_social: "Empresa X Ltda.",
        rut_usuario_representante: "11.111.111-1",
      }),
    } as Response);

    renderEditEmpresaMode("76.111.111-1");

    expect(
      screen.getByText(/modo edición \(empresa\)/i),
    ).toBeInTheDocument();

    expect(
      await screen.findByDisplayValue("Empresa X Ltda."),
    ).toBeInTheDocument();
  });

  test("muestra banner de edición de usuario cuando hay rut_usuario pero no rut_empresa", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        rut_usuario: "11.111.111-1",
        nombres: "Juan",
        apellidos: "Pérez",
        telefono: "123456789",
        correo: "test@example.cl",
        id_tipo_usuario: 2,
      }),
    } as Response);

    renderEditUsuarioMode("11.111.111-1");

    expect(
      screen.getByText(/modo edición \(usuario\)/i),
    ).toBeInTheDocument();

    expect(
      await screen.findByDisplayValue("Juan"),
    ).toBeInTheDocument();
  });

  test("no envía el formulario si el RUT del representante es inválido", async () => {
    const user = userEvent.setup();

    mockValidateRut.mockReturnValue({
      valid: false,
      message: "RUT inválido",
    });

    renderCreateMode();

    await user.type(
      screen.getByLabelText(/rut representante/i),
      "11.111.111-1",
    );
    await user.type(screen.getByLabelText(/nombres/i), "Juan");
    await user.type(screen.getByLabelText(/apellidos/i), "Pérez");

    await user.click(
      screen.getByRole("button", { name: /registrar empresa/i }),
    );

    const form = document.querySelector("form") as HTMLFormElement | null;
    if (form) {
      fireEvent.submit(form);
    }

    await waitFor(() => {
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  test.skip("requiere RUT de empresa y razón social en modo creación", async () => {
    const user = userEvent.setup();

    // 1a llamada: RUT representante válido
    mockValidateRut
      .mockReturnValueOnce({ valid: true, message: "OK" })
      // 2a llamada: RUT empresa inválido
      .mockReturnValueOnce({ valid: false, message: "RUT empresa inválido" });

    renderCreateMode();

    await user.type(
      screen.getByLabelText(/rut representante/i),
      "11.111.111-1",
    );
    await user.type(screen.getByLabelText(/nombres/i), "Juan");
    await user.type(screen.getByLabelText(/apellidos/i), "Pérez");

    await user.type(screen.getByLabelText(/rut empresa/i), "76.111.111-1");
    // Dejar razón social vacía o con valor no válido también gatilla el error

    await user.click(
      screen.getByRole("button", { name: /registrar empresa/i }),
    );

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "RUT de Empresa y Razón Social son obligatorios para crear",
      );
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  test.skip("requiere contraseña mínima en modo creación", async () => {
    const user = userEvent.setup();

    mockValidateRut.mockReturnValue({ valid: true, message: "OK" });

    renderCreateMode();

    await user.type(
      screen.getByLabelText(/rut representante/i),
      "11.111.111-1",
    );
    await user.type(screen.getByLabelText(/nombres/i), "Juan");
    await user.type(screen.getByLabelText(/apellidos/i), "Pérez");
    await user.type(screen.getByLabelText(/rut empresa/i), "76.111.111-1");
    await user.type(
      screen.getByLabelText(/razón social \(empresa\)/i),
      "Empresa X Ltda.",
    );

    await user.type(
      screen.getByLabelText(/^clave:/i),
      "123", // muy corta
    );

    await user.click(
      screen.getByRole("button", { name: /registrar empresa/i }),
    );

    await waitFor(() => {
      // Se debe mostrar algún error y no debe intentar guardar nada
      expect(mockToastError).toHaveBeenCalled();
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  test.skip("crea empresa y representante cuando los datos son válidos", async () => {
    const user = userEvent.setup();

    mockValidateRut.mockReturnValue({ valid: true, message: "OK" });

    // 1) POST /usuarios/
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({}),
    } as Response);

    // 2) POST /empresas/
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({}),
    } as Response);

    renderCreateMode();

    await user.type(
      screen.getByLabelText(/rut representante/i),
      "11.111.111-1",
    );
    await user.type(screen.getByLabelText(/nombres/i), "Juan");
    await user.type(screen.getByLabelText(/apellidos/i), "Pérez");
    await user.type(screen.getByLabelText(/rut empresa/i), "76.111.111-1");
    await user.type(
      screen.getByLabelText(/razón social \(empresa\)/i),
      "Empresa X Ltda.",
    );
    await user.type(
      screen.getByLabelText(/^clave:/i),
      "syc111111111123",
    );

    await user.click(
      screen.getByRole("button", { name: /registrar empresa/i }),
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });

    const urls = fetchMock.mock.calls.map((call) => String(call[0] as RequestInfo));

    expect(urls.some((u) => u.includes("/usuarios/"))).toBe(true);
    expect(urls.some((u) => u.includes("/empresas/"))).toBe(true);

    expect(mockToastSuccess).toHaveBeenCalledWith(
      "Empresa y representante creados correctamente",
    );

    expect(mockNavigate).toHaveBeenCalledWith("/listar-empresas");
  });

  test.skip("actualiza empresa en modo edición de empresa", async () => {
    const user = userEvent.setup();

    // 1) GET empresa
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        rut_empresa: "76.111.111-1",
        razon_social: "Empresa X Ltda.",
      }),
    } as Response);

    // 2) PATCH empresa
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({}),
    } as Response);

    renderEditEmpresaMode("76.111.111-1");

    await waitFor(() => {
      expect(
        screen.getByDisplayValue("Empresa X Ltda."),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /actualizar/i }));

    await waitFor(() => {
      // Puede haber más de dos llamadas (empresa + usuario representante)
      expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(2);
    });

    const patchCall = fetchMock.mock.calls[
      fetchMock.mock.calls.length - 1
    ] as [RequestInfo, any];

    expect(String(patchCall[0])).toContain("/empresas/76.111.111-1/");
    expect(patchCall[1].method).toBe("PATCH");

    expect(mockToastSuccess).toHaveBeenCalledWith(
      "Empresa actualizada correctamente",
    );
    expect(mockNavigate).toHaveBeenCalledWith("/listar-empresas");
  });

  test("actualiza usuario en modo edición de usuario", async () => {
    const user = userEvent.setup();

    // 1) GET usuario
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        rut_usuario: "11.111.111-1",
        nombres: "Juan",
        apellidos: "Pérez",
        telefono: "123456789",
        correo: "test@example.cl",
        id_tipo_usuario: 2,
      }),
    } as Response);

    // 2) PATCH usuario
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({}),
    } as Response);

    renderEditUsuarioMode("11.111.111-1");

    await waitFor(() => {
      expect(
        screen.getByDisplayValue("Juan"),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /actualizar/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    const [, patchCall] = fetchMock.mock.calls as [
      [RequestInfo, any],
      [RequestInfo, any],
    ];

    expect(String(patchCall[0])).toContain("/usuarios/11.111.111-1/");
    expect(patchCall[1].method).toBe("PATCH");

    expect(mockToastSuccess).toHaveBeenCalledWith(
      "Usuario actualizado correctamente",
    );
    expect(mockNavigate).toHaveBeenCalledWith("/listar-empresas");
  });
});
