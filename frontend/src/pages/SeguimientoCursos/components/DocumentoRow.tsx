import React, { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Upload, Eye, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { RegistroDocumento, RegistroDocumentoTipo } from "../types";
import { validateFileWithToast } from "../utils/fileValidation";

interface DocumentoRowProps {
  label: string;
  tipo: RegistroDocumentoTipo;
  documentos: RegistroDocumento[];
  onUpload: (tipo: RegistroDocumentoTipo, file: File) => void;
  onView?: (doc: RegistroDocumento) => void;
  onDelete?: (doc: RegistroDocumento) => void;
  disabled?: boolean;
}

export const DocumentoRow: React.FC<DocumentoRowProps> = ({
  label,
  tipo,
  documentos,
  onUpload,
  onView,
  onDelete,
  disabled,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleClickUpload = () => {
    if (disabled) return;
    inputRef.current?.click();
  };

  const handleChangeFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validar archivo antes de subir
    if (!validateFileWithToast(file)) {
      if (inputRef.current) {
        inputRef.current.value = "";
      }
      return;
    }

    onUpload(tipo, file);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const hasDocs = documentos.length > 0;
  const ultimo = hasDocs ? documentos[documentos.length - 1] : null;

  const handleView = () => {
    if (!ultimo || !ultimo.file_url) {
      toast.error("No hay archivo disponible para este documento.");
      return;
    }
    if (onView) {
      onView(ultimo);
      return;
    }
    window.open(ultimo.file_url, "_blank");
  };

  return (
    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
      <div className="flex-1 min-w-0">
        <div className="font-medium truncate">{label}</div>
        {hasDocs ? (
          <div className="text-[11px] text-muted-foreground truncate">
            Último: {ultimo?.original_name || "(sin nombre)"}{" "}
            {ultimo?.uploaded_at && (
              <span>
                ({new Date(ultimo.uploaded_at).toLocaleDateString("es-CL")})
              </span>
            )}
          </div>
        ) : (
          <div className="text-[11px] text-muted-foreground">
            Sin documento subido.
          </div>
        )}
      </div>

      <div className="flex items-center gap-1">
        {hasDocs && (
          <>
            <Button
              size="icon"
              variant="outline"
              className="h-7 w-7"
              type="button"
              onClick={handleView}
              disabled={disabled}
              title="Ver documento"
              aria-label={`Ver documento ${label}`}
            >
              <Eye className="w-3 h-3" aria-hidden="true" />
            </Button>
            {onDelete && (
              <Button
                size="icon"
                variant="destructive"
                className="h-7 w-7"
                type="button"
                onClick={() => ultimo && onDelete(ultimo)}
                disabled={disabled}
                title="Eliminar documento"
                aria-label={`Eliminar documento ${label}`}
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
              </Button>
            )}
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
          onChange={handleChangeFile}
          aria-label={`Subir archivo para ${label}`}
        />

        <Button
          size="icon"
          variant="outline"
          className="h-7 w-7"
          type="button"
          onClick={handleClickUpload}
          disabled={disabled}
          title={hasDocs ? "Reemplazar documento" : "Subir documento"}
          aria-label={hasDocs ? `Reemplazar documento ${label}` : `Subir documento ${label}`}
        >
          <Upload className="w-3 h-3" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
};
