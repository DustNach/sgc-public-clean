// author: Javier Loncon Barria
import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import SeguimientoCursos from "../SeguimientoCursos";

const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastInfo = vi.fn();
const mockApiRequest = vi.fn();
const mockGetPaymentStatusFromAmounts = vi.fn();
const mockIsCursoActivo = vi.fn();
const mockIsCursoFinalizado = vi.fn();
const mockGenerateGlosa = vi.fn();
const mockBuildRegistroPayloadFromFormData = vi.fn();
const mockNavigate = vi.fn();

vi.mock("sonner", () => ({
  toast: {
    error: (...args: any[]) => mockToastError(...args),
    success: (...args: any[]) => mockToastSuccess(...args),
    info: (...args: any[]) => mockToastInfo(...args),
  },
}));

vi.mock("@/lib/apiClient", () => ({
  apiRequest: (...args: any[]) => mockApiRequest(...args),
}));

vi.mock("@/utils/course", async () => {
  const actual = await vi.importActual<typeof import("@/utils/course")>(
    "@/utils/course",
  );
  return {
    ...actual,
    getPaymentStatusFromAmounts: (...args: any[]) =>
      mockGetPaymentStatusFromAmounts(...args),
    isCursoActivo: (...args: any[]) => mockIsCursoActivo(...args),
    isCursoFinalizado: (...args: any[]) => mockIsCursoFinalizado(...args),
  };
});

vi.mock("@/utils/seguimientoRegistro", async () => {
  const actual =
    await vi.importActual<typeof import("@/utils/seguimientoRegistro")>(
      "@/utils/seguimientoRegistro",
    );
  return {
    ...actual,
    generateGlosa: (...args: any[]) => mockGenerateGlosa(...args),
    buildRegistroPayloadFromFormData: (...args: any[]) =>
      mockBuildRegistroPayloadFromFormData(...args),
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

vi.mock("@/components/Layout/Header", () => ({
  __esModule: true,
  default: () => <div>Header Mock</div>,
}));

vi.mock("@/components/ui/step-progress-bar", () => ({
  __esModule: true,
  default: (props: any) => (
    <div data-testid="step-progress-bar">
      {Array.isArray(props.steps) ? props.steps.join(" > ") : ""}
    </div>
  ),
}));

vi.mock("@/components/seguimiento/SeguimientoDatosEmpresa", () => ({
  __esModule: true,
  default: (props: any) => (
    <div>
      <div>Mock SeguimientoDatosEmpresa</div>
      <button
        type="button"
        onClick={() => props.onSave()}
      >
        Guardar registro inicial (sin datos)
      </button>
      <button
        type="button"
        onClick={() => {
          // Simular completar datos mínimos válidos antes de guardar
          props.handleChange({
            target: { name: "razon_social", value: "Empresa X Ltda." },
          } as React.ChangeEvent<HTMLInputElement>);
          props.handleChange({
            target: { name: "rut_empresa", value: "76.111.111-1" },
          } as React.ChangeEvent<HTMLInputElement>);
          props.handleChange({
            target: { name: "nombre_curso", value: "Curso Seguridad" },
          } as React.ChangeEvent<HTMLInputElement>);
          props.handleChange({
            target: { name: "codigo_sence", value: "123456" },
          } as React.ChangeEvent<HTMLInputElement>);
          props.handleChange({
            target: { name: "fecha_inicio", value: "2024-01-01" },
          } as React.ChangeEvent<HTMLInputElement>);
          props.handleChange({
            target: { name: "fecha_fin", value: "2024-01-31" },
          } as React.ChangeEvent<HTMLInputElement>);
          props.handleChange({
            target: { name: "num_participantes", value: "10" },
          } as React.ChangeEvent<HTMLInputElement>);

          setTimeout(() => {
            props.onSave();
          }, 0);
        }}
      >
        Guardar registro inicial (con datos válidos)
      </button>
    </div>
  ),
}));

vi.mock("@/components/seguimiento/SeguimientoOrdenCompra", () => ({
  __esModule: true,
  default: (props: any) => (
    <div>
      <div>Mock SeguimientoOrdenCompra</div>
      <button type="button" onClick={() => props.onSave?.()}>
        Guardar orden de compra
      </button>
    </div>
  ),
}));

vi.mock("@/components/seguimiento/SeguimientoDatosSence", () => ({
  __esModule: true,
  default: (props: any) => (
    <div>
      <div>Mock SeguimientoDatosSence</div>
      <button type="button" onClick={() => props.onSave?.()}>
        Guardar datos SENCE
      </button>
    </div>
  ),
}));

vi.mock("@/components/seguimiento/SeguimientoDeclaracionJurada", () => ({
  __esModule: true,
  default: (props: any) => (
    <div>
      <div>Mock SeguimientoDeclaracionJurada</div>
      <button type="button" onClick={() => props.onSave?.()}>
        Guardar DJ
      </button>
    </div>
  ),
}));

vi.mock("@/components/seguimiento/SeguimientoPagoFinalizacion", () => ({
  __esModule: true,
  default: (props: any) => (
    <div>
      <div>Mock SeguimientoPagoFinalizacion</div>
      <button type="button" onClick={() => props.onSave()}>
        Guardar pago y finalización
      </button>
    </div>
  ),
}));

let originalError: (...args: any[]) => void;

const findApiCallByUrl = (url: string) =>
  (mockApiRequest.mock.calls as [string, any | undefined][]).find(
    (call) => call[0] === url,
  );

describe("SeguimientoCursos page", () => {
  beforeEach(() => {
    originalError = console.error;
    console.error = vi.fn();

    mockToastError.mockReset();
    mockToastSuccess.mockReset();
    mockToastInfo.mockReset();
    mockApiRequest.mockReset();
    mockGetPaymentStatusFromAmounts.mockReset();
    mockIsCursoActivo.mockReset();
    mockIsCursoFinalizado.mockReset();
    mockGenerateGlosa.mockReset();
    mockBuildRegistroPayloadFromFormData.mockReset();
    mockNavigate.mockReset();

    mockApiRequest.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
    } as Response);

    mockGetPaymentStatusFromAmounts.mockReturnValue("Sin Pago");
    mockIsCursoActivo.mockReturnValue(false);
    mockIsCursoFinalizado.mockReturnValue(false);
    mockGenerateGlosa.mockReturnValue("Glosa generada");
    mockBuildRegistroPayloadFromFormData.mockReturnValue({
      payload: true,
    });
  });

  afterEach(() => {
    console.error = originalError;
    vi.restoreAllMocks();
  });

  const renderCreateMode = () => {
    return render(
      <MemoryRouter initialEntries={["/seguimiento-cursos"]}>
        <Routes>
          <Route path="/seguimiento-cursos" element={<SeguimientoCursos />} />
        </Routes>
      </MemoryRouter>,
    );
  };

  const renderEditMode = (idRegistro: string) => {
    return render(
      <MemoryRouter initialEntries={[`/seguimiento-cursos/${idRegistro}`]}>
        <Routes>
          <Route
            path="/seguimiento-cursos/:id_registro"
            element={<SeguimientoCursos />}
          />
        </Routes>
      </MemoryRouter>,
    );
  };

  test("no crea registro si faltan campos obligatorios en modo creación", async () => {
    const user = userEvent.setup();

    renderCreateMode();

    await user.click(
      screen.getByRole("button", {
        name: /guardar registro inicial \(sin datos\)/i,
      }),
    );

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "Debe ingresar la razón social de la empresa.",
      );
    });

    const registroCall = findApiCallByUrl("/registros/");
    expect(registroCall).toBeUndefined();
  });

  test.skip("crea registro inicial correctamente en modo creación", async () => {
    const user = userEvent.setup();

    mockBuildRegistroPayloadFromFormData.mockReturnValueOnce({
      payload: true,
    });

    mockApiRequest.mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({ id_registro: 42 }),
    } as Response);

    renderCreateMode();

    await user.click(
      screen.getByRole("button", {
        name: /guardar registro inicial \(con datos válidos\)/i,
      }),
    );

    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith(
        "Registro inicial guardado.",
      );
      expect(mockNavigate).toHaveBeenCalledWith("/seguimiento-cursos/42");
    });
  });

  test("carga registro existente y documentos en modo edición", async () => {
    mockApiRequest
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          razon_social: "Empresa X Ltda.",
          rut_empresa: "76.111.111-1",
          nombre_curso: "Curso Seguridad",
          modalidad: "E-Learning Sincrónico",
          codigo_sence: 123456,
          codigo_curso: 9876,
          estado_curso: "Pendiente",
          es_individual: false,
          diplomas: false,
          credenial: false,
          tipo_documento_bf: "Factura",
        }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => [],
      } as Response);

    renderEditMode("123");

    expect(
      await screen.findByText(/modo de edición/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/curso seguridad/i),
    ).toBeInTheDocument();

    expect(findApiCallByUrl("/registros/123/")).toBeTruthy();
    expect(findApiCallByUrl("/registros/123/documentos/")).toBeTruthy();
  });

  test("muestra error si el registro no existe (404)", async () => {
    mockApiRequest
      .mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      } as Response)
      .mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      } as Response);

    renderEditMode("999");

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "El registro de curso no existe.",
      );
    });
  });

  test("actualiza datos de pago y finalización en modo edición", async () => {
    const user = userEvent.setup();

    mockGenerateGlosa.mockReturnValueOnce("Glosa generada desde test");
    mockBuildRegistroPayloadFromFormData.mockReturnValueOnce({
      payload: true,
    });

    mockApiRequest
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          razon_social: "Empresa X Ltda.",
          rut_empresa: "76.111.111-1",
          nombre_curso: "Curso Seguridad",
          modalidad: "E-Learning Sincrónico",
          codigo_sence: 123456,
          codigo_curso: 9876,
          estado_curso: "Autorizado",
          es_individual: false,
          diplomas: false,
          credenial: false,
          tipo_documento_bf: "Factura",
        }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => [],
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({}),
      } as Response);

    renderEditMode("123");

    await screen.findByText(/modo de edición/i);

    await user.click(
      screen.getByRole("button", { name: /guardar pago y finalización/i }),
    );

    await waitFor(() => {
      // 1) GET registro, 2) GET documentos, 3) PATCH
      expect(mockApiRequest).toHaveBeenCalledTimes(3);
    });

    const patchCall = mockApiRequest.mock.calls[2] as [string, any];

    expect(patchCall[0]).toBe("/registros/123/");
    expect(patchCall[1].method).toBe("PATCH");
    expect(patchCall[1].withJson).toBe(true);

    expect(mockBuildRegistroPayloadFromFormData).toHaveBeenCalled();
    expect(mockGenerateGlosa).toHaveBeenCalled();

    expect(mockToastSuccess).toHaveBeenCalledWith(
      "Datos de pago y finalización guardados.",
    );
  });
});
