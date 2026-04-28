import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Trash2, Upload, FileText, AlertCircle, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';

interface CredencialInfo {
  tiene_credencial: boolean;
  credencial_path?: string;
  archivo_existe?: boolean;
  file_info?: {
    size: number;
    name: string;
  };
}

interface CredencialManagerProps {
  rut_usuario: string;
  codigo_curso: number;
  rut_empresa: string;
  onRefresh?: () => void;
}

export const CredencialManager: React.FC<CredencialManagerProps> = ({
  rut_usuario,
  codigo_curso,
  rut_empresa,
  onRefresh
}) => {
  const [credencialInfo, setCredencialInfo] = useState<CredencialInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Cargar información de la credencial
  const loadCredencialInfo = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `/api/v1/inscripciones/credenciales/${rut_usuario}/${codigo_curso}/${rut_empresa}/`,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setCredencialInfo(data.data);
        }
      }
    } catch (error) {
      console.error('Error cargando información de credencial:', error);
    } finally {
      setLoading(false);
    }
  };

  // Eliminar credencial
  const handleDeleteCredencial = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `/api/v1/inscripciones/credenciales/${rut_usuario}/${codigo_curso}/${rut_empresa}/`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
          },
        }
      );

      const data = await response.json();

      if (data.success) {
        toast.success('Credencial eliminada exitosamente');
        setShowDeleteModal(false);
        await loadCredencialInfo();
        if (onRefresh) onRefresh();
      } else {
        toast.error(data.message || 'Error eliminando credencial');
      }
    } catch (error) {
      console.error('Error eliminando credencial:', error);
      toast.error('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  // Subir nueva credencial
  const handleUploadCredencial = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('El archivo debe ser un PDF');
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('credencial', file);

      const response = await fetch(
        `/api/v1/inscripciones/credenciales/${rut_usuario}/${codigo_curso}/${rut_empresa}/`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (data.success) {
        toast.success('Credencial actualizada exitosamente');
        await loadCredencialInfo();
        if (onRefresh) onRefresh();
      } else {
        toast.error(data.message || 'Error actualizando credencial');
      }
    } catch (error) {
      console.error('Error subiendo credencial:', error);
      toast.error('Error de conexión');
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    loadCredencialInfo();
  }, [rut_usuario, codigo_curso, rut_empresa]);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading && !credencialInfo) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Gestión de Credencial
        </CardTitle>
        <CardDescription>
          Administra el documento de credencial de esta inscripción
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {credencialInfo?.tiene_credencial ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <FileText className="h-8 w-8 text-blue-600" />
                <div>
                  <p className="font-medium">
                    {credencialInfo.file_info?.name || 'credencial.pdf'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {credencialInfo.file_info?.size && formatFileSize(credencialInfo.file_info.size)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {credencialInfo.archivo_existe ? (
                  <Badge variant="secondary" className="text-green-700">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Disponible
                  </Badge>
                ) : (
                  <Badge variant="destructive">
                    <XCircle className="h-3 w-3 mr-1" />
                    No encontrado
                  </Badge>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                variant="destructive"
                onClick={() => setShowDeleteModal(true)}
                disabled={loading}
                className="flex items-center gap-2"
              >
                <Trash2 className="h-4 w-4" />
                Eliminar Credencial
              </Button>
              
              <div className="relative">
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUploadCredencial(file);
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  disabled={uploading}
                />
                <Button
                  variant="outline"
                  disabled={uploading}
                  className="flex items-center gap-2"
                >
                  <Upload className="h-4 w-4" />
                  {uploading ? 'Subiendo...' : 'Reemplazar'}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">
              No hay credencial asociada a esta inscripción
            </p>
            <div className="relative inline-block">
              <input
                type="file"
                accept=".pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleUploadCredencial(file);
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                disabled={uploading}
              />
              <Button disabled={uploading} className="flex items-center gap-2">
                <Upload className="h-4 w-4" />
                {uploading ? 'Subiendo...' : 'Subir Credencial'}
              </Button>
            </div>
          </div>
        )}

        {/* Modal de confirmación de eliminación */}
        {showDeleteModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <div className="flex items-center gap-3 mb-4">
                <AlertCircle className="h-6 w-6 text-red-600" />
                <h3 className="text-lg font-semibold">Confirmar Eliminación</h3>
              </div>
              
              <Alert className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  ¿Estás seguro de que deseas eliminar la credencial? Esta acción no se puede deshacer.
                </AlertDescription>
              </Alert>
              
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => setShowDeleteModal(false)}
                  disabled={loading}
                >
                  Cancelar
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDeleteCredencial}
                  disabled={loading}
                >
                  {loading ? 'Eliminando...' : 'Eliminar'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
