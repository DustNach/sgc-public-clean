// author: Javier Loncon Barria
import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import RegistrarCurso from "../RegistrarCursos";

if (!(Element.prototype as any).hasPointerCapture) {
  (Element.prototype as any).hasPointerCapture = () => {};
}

if (!(Element.prototype as any).releasePointerCapture) {
  (Element.prototype as any).releasePointerCapture = () => {};
}

if (!(Element.prototype as any).scrollIntoView) {
  (Element.prototype as any).scrollIntoView = () => {};
}

const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();
const mockGetAuthHeaders = vi.fn(() => ({ Authorization: "Bearer test" }));
const mockGetCourseTypeFromCodigo = vi.fn();
const mockNavigate = vi.fn();

vi.mock("sonner", () => ({
  toast: {
    error: (...args: any[]) => mockToastError(...args),
    success: (...args: any[]) => mockToastSuccess(...args),
  },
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

vi.mock("@/utils/course", async () => {
  const actual = await vi.importActual<typeof import("@/utils/course")>(
    "@/utils/course",
  );
  return {
    ...actual,
    getCourseTypeFromCodigo: (...args: any[]) =>
      mockGetCourseTypeFromCodigo(...args),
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

describe("RegistrarCurso page", () => {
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
    mockGetAuthHeaders.mockReset();
    mockGetCourseTypeFromCodigo.mockReset();
    mockNavigate.mockReset();

    mockGetAuthHeaders.mockReturnValue({ Authorization: "Bearer test" });
    mockGetCourseTypeFromCodigo.mockReturnValue("sence");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderCreateMode = () => {
    return render(
      <MemoryRouter initialEntries={["/cursos/nuevo"]}>
        <Routes>
          <Route path="/cursos/nuevo" element={<RegistrarCurso />} />
        </Routes>
      </MemoryRouter>,
    );
  };

  const renderEditMode = (codigoCurso: string) => {
    return render(
      <MemoryRouter initialEntries={[`/cursos/${codigoCurso}`]}>
        <Routes>
          <Route
            path="/cursos/:codigo_curso"
            element={<RegistrarCurso />}
          />
        </Routes>
      </MemoryRouter>,
    );
  };

  test("muestra el título de creación cuando no hay codigo_curso en la URL", () => {
    renderCreateMode();

    expect(
      screen.getByText("Registrar Nuevo Curso y Versión"),
    ).toBeInTheDocument();
  });

  test("muestra banner de edición y carga datos cuando hay codigo_curso", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        codigo_sence: 123456789,
        codigo_curso: 9876,
        nombre_curso: "Seguridad Industrial Avanzada",
        modalidad: "E-Learning Sincrónico",
        fecha_inicio: "2024-01-01",
        fecha_fin: "2024-01-31",
        categoria_nombre: "Seguridad y Salud Ocupacional",
      }),
    } as Response);

    mockGetCourseTypeFromCodigo.mockReturnValueOnce("sence");

    renderEditMode("9876");

    expect(
      await screen.findByText(/modo de edición \(admin\)/i),
    ).toBeInTheDocument();

    expect(
      await screen.findByDisplayValue("Seguridad Industrial Avanzada"),
    ).toBeInTheDocument();
    expect(await screen.findByDisplayValue("123456789")).toBeInTheDocument();
  });

  test("actualiza curso correctamente en modo edición", async () => {
    const user = userEvent.setup();

    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          codigo_sence: 123456789,
          codigo_curso: 9876,
          nombre_curso: "Seguridad Industrial Avanzada",
          modalidad: "E-Learning Sincrónico",
          fecha_inicio: "2024-01-01",
          fecha_fin: "2024-01-31",
          categoria_nombre: "Seguridad y Salud Ocupacional",
        }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({}),
      } as Response);

    mockGetCourseTypeFromCodigo.mockReturnValueOnce("sence");

    renderEditMode("9876");

    await screen.findByDisplayValue("Seguridad Industrial Avanzada");

    await user.click(
      screen.getByRole("button", { name: /actualizar curso/i }),
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    const [, putCall] = fetchMock.mock.calls as [
      [RequestInfo, any],
      [RequestInfo, any],
    ];

    expect(String(putCall[0])).toContain(
      "/actualizar-version-curso/9876/",
    );
    expect(putCall[1].method).toBe("PUT");

    const body = JSON.parse(putCall[1].body as string);

    expect(body).toMatchObject({
      courseType: "sence",
      isNewCourse: false,
      versionCursoData: {
        codigo_curso: 9876,
        codigo_sence: 123456789,
        fecha_inicio: "2024-01-01",
        fecha_fin: "2024-01-31",
      },
      cursoData: {
        codigo_sence: 123456789,
        nombre_curso: "Seguridad Industrial Avanzada",
        modalidad: "E-Learning Sincrónico",
        categoria_id: 1,
      },
    });

    expect(mockToastSuccess).toHaveBeenCalledWith(
      "Curso actualizado exitosamente",
    );
    expect(mockNavigate).toHaveBeenCalledWith("/listar-cursos");
  });

  test("muestra error y redirige cuando la versión del curso no existe (404)", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 404,
      json: async () => ({}),
    } as Response);

    renderEditMode("9999");

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "Error: No se encontró la versión del curso.",
      );
      expect(mockNavigate).toHaveBeenCalledWith("/listar-cursos");
    });
  });

  test("crea curso SENCE existente en modo creación", async () => {
    const user = userEvent.setup();

    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({ codigo_curso: 9876 }),
    } as Response);

    renderCreateMode();

    await user.click(
      screen.getByLabelText("Seleccione el tipo de curso"),
    );
    await user.click(
      screen.getByRole("option", {
        name: "Curso SENCE (con código)",
      }),
    );

    await user.type(
      screen.getByLabelText("Nombre del Curso"),
      "Seguridad Industrial Avanzada",
    );
    await user.type(screen.getByLabelText("Código Sence"), "123456789");
    await user.type(
      screen.getByLabelText("Código Curso (Versión)"),
      "9876",
    );

    await user.click(screen.getByLabelText("Categoría"));
    await user.click(
      screen.getByRole("option", {
        name: "Seguridad y Salud Ocupacional",
      }),
    );

    await user.type(
      screen.getByLabelText("Fecha de inicio (Versión)"),
      "2024-01-01",
    );
    await user.type(
      screen.getByLabelText("Fecha de término (Versión)"),
      "2024-01-31",
    );

    await user.click(
      screen.getByRole("button", { name: /registrar nueva versión/i }),
    );

    const form = document.querySelector("form") as HTMLFormElement | null;
    if (form) {
      fireEvent.submit(form);
    }

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });

    const registrarCalls = fetchMock.mock.calls.filter((call) =>
      String(call[0] as RequestInfo).includes("/registrar-nuevo-curso/")
    );

    expect(registrarCalls.length).toBeGreaterThanOrEqual(1);

    const [postUrl, postInit] = registrarCalls[0] as [RequestInfo, any];

    expect(String(postUrl)).toContain("/registrar-nuevo-curso/");
    expect(postInit.method).toBe("POST");

    expect(mockToastSuccess).toHaveBeenCalledWith(
      "¡Curso creado! Nuevo Código Curso: 9876",
    );
    expect(mockNavigate).toHaveBeenCalledWith("/listar-cursos");
  });

  test.skip("muestra error cuando no está autorizado para crear cursos (401)", async () => {
    const user = userEvent.setup();
    fetchMock.mockImplementation((url: RequestInfo, init?: RequestInit) => {
      const urlStr = String(url);
      const method = (init?.method || "GET").toUpperCase();

      // Simular 401 solo en el POST de creación de curso
      if (
        urlStr.includes("/registrar-nuevo-curso/") &&
        method === "POST"
      ) {
        return Promise.resolve({
          ok: false,
          status: 401,
          json: async () => ({}),
        } as Response);
      }

      // Cualquier otra llamada devuelve 200 OK vacío
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({}),
      } as Response);
    });

    renderCreateMode();

    await user.click(
      screen.getByLabelText("Seleccione el tipo de curso"),
    );
    await user.click(
      screen.getByRole("option", {
        name: "Curso SENCE (con código)",
      }),
    );

    await user.type(
      screen.getByLabelText("Nombre del Curso"),
      "Curso X",
    );
    await user.type(screen.getByLabelText("Código Sence"), "123456789");
    await user.type(
      screen.getByLabelText("Código Curso (Versión)"),
      "9876",
    );
    await user.type(
      screen.getByLabelText("Fecha de inicio (Versión)"),
      "2024-01-01",
    );
    await user.type(
      screen.getByLabelText("Fecha de término (Versión)"),
      "2024-01-31",
    );

    await user.click(
      screen.getByRole("button", { name: /registrar nueva versión/i }),
    );

    await waitFor(() => {
      const urls = fetchMock.mock.calls.map((call) =>
        String(call[0] as RequestInfo),
      );
      expect(
        urls.some((u) => u.includes("/registrar-nuevo-curso/")),
      ).toBe(true);
    });

    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
