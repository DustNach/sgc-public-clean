import { useState, useEffect } from "react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/apiClient";
import { RegistroDocumento, RegistroDocumentoTipo } from "../types";

export const useDocumentos = (id_registro: string | undefined) => {
  const [registroDocumentos, setRegistroDocumentos] = useState<RegistroDocumento[]>([]);
  const [isLoadingDocumentos, setIsLoadingDocumentos] = useState(false);
  const [previewDocumento, setPreviewDocumento] = useState<RegistroDocumento | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Cargar documentos asociados al registro
  useEffect(() => {
    const fetchDocumentos = async () => {
      if (!id_registro) return;

      setIsLoadingDocumentos(true);
      try {
        const response = await apiRequest(`/registros/${id_registro}/documentos/`);

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            toast.error("No tiene permisos para ver los documentos de este registro.");
          } else if (response.status !== 404) {
            toast.error(`Error al obtener documentos del registro (código ${response.status}).`);
          }
          setRegistroDocumentos([]);
          return;
        }

        const json = await response.json();
        const docs: RegistroDocumento[] = Array.isArray(json) ? json : [];
        setRegistroDocumentos(docs);
      } catch (error) {
        console.error("Error al obtener documentos del registro:", error);
        setRegistroDocumentos([]);
      } finally {
        setIsLoadingDocumentos(false);
      }
    };

    fetchDocumentos();
  }, [id_registro]);

  const handleViewDocumento = async (doc: RegistroDocumento) => {
    if (!doc.file_url) {
      toast.error("No hay archivo disponible para este documento.");
      return;
    }

    try {
      const response = await apiRequest(
        `/registros/${doc.id_registro}/documentos/${doc.id}/token/`,
        { method: "POST", withJson: true }
      );

      if (!response.ok) {
        if (response.status === 404) {
          toast.error("El documento no existe.");
        } else if (response.status === 401 || response.status === 403) {
          toast.error("No tiene permisos para visualizar este documento.");
        } else {
          toast.error("Error al generar token de visualización.");
        }
        return;
      }

      const data = await response.json();
      setPreviewDocumento({ ...doc, file_url: data.url });
      setIsPreviewOpen(true);
    } catch (error) {
      console.error("Error al obtener token de visualización:", error);
      toast.error("Error de red al preparar la visualización del documento.");
    }
  };

  const handleDeleteDocumento = async (doc: RegistroDocumento) => {
    if (!id_registro) return;

    if (!confirm(`¿Está seguro de eliminar el documento "${doc.original_name}"?`)) {
      return;
    }

    setIsLoadingDocumentos(true);
    try {
      const response = await apiRequest(`/registros/${id_registro}/documentos/`, {
        method: "DELETE",
        withJson: true,
        body: JSON.stringify({ documento_id: doc.id }),
      });

      if (!response.ok) {
        if (response.status === 404) {
          toast.error("El documento no existe o ya fue eliminado.");
        } else if (response.status === 401 || response.status === 403) {
          toast.error("No tiene permisos para eliminar este documento.");
        } else {
          toast.error(`Error al eliminar documento (código ${response.status}).`);
        }
        return;
      }

      setRegistroDocumentos((prev) => prev.filter((d) => d.id !== doc.id));
      toast.success("Documento eliminado correctamente.");
    } catch (error) {
      console.error("Error al eliminar documento:", error);
      toast.error("Error de red al eliminar el documento.");
    } finally {
      setIsLoadingDocumentos(false);
    }
  };

  const handleUploadDocumento = async (tipo: RegistroDocumentoTipo, file: File) => {
    if (!id_registro) {
      toast.error("Debe guardar el registro inicial antes de subir documentos.");
      return;
    }

    const formDataUpload = new FormData();
    formDataUpload.append("file", file);
    formDataUpload.append("tipo_documento", tipo);

    setIsLoadingDocumentos(true);
    try {
      const response = await apiRequest(`/registros/${id_registro}/documentos/`, {
        method: "POST",
        body: formDataUpload,
      });

      if (!response.ok) {
        if (response.status === 400) {
          toast.error("Error al subir el documento. Revise el archivo y vuelva a intentarlo.");
        } else if (response.status === 401 || response.status === 403) {
          toast.error("No tiene permisos para subir documentos de este registro.");
        } else if (response.status === 404) {
          toast.error("El registro asociado a este documento no existe.");
        } else {
          toast.error(`Error al subir documento (código ${response.status}).`);
        }
        return;
      }

      const created: RegistroDocumento = await response.json();
      setRegistroDocumentos((prev) => [...prev, created]);
      toast.success("Documento subido correctamente.");

      if (created.file_url) {
        handleViewDocumento(created);
      }
    } catch (error) {
      console.error("Error al subir documento de registro:", error);
      toast.error("Error de red al subir el documento.");
    } finally {
      setIsLoadingDocumentos(false);
    }
  };

  return {
    registroDocumentos,
    isLoadingDocumentos,
    previewDocumento,
    isPreviewOpen,
    setIsPreviewOpen,
    setPreviewDocumento,
    handleViewDocumento,
    handleDeleteDocumento,
    handleUploadDocumento,
  };
};
