// author: Javier Ignacio Loncon Barria
/**
 * Utilidades de validación y seguridad de archivos en el frontend
 * Previene upload de archivos maliciosos y valida tipos MIME
 */

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  warnings?: string[];
}

export interface FileValidationOptions {
  maxSize?: number; // en bytes
  allowedTypes?: string[];
  allowedExtensions?: string[];
  maxFiles?: number;
}

// Configuración por defecto
const DEFAULT_OPTIONS: FileValidationOptions = {
  maxSize: 10 * 1024 * 1024, // 10MB
  allowedTypes: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/png',
    'image/gif'
  ],
  allowedExtensions: ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.jpg', '.jpeg', '.png', '.gif'],
  maxFiles: 5
};

/**
 * Mapa de tipos MIME a extensiones
 */
const MIME_TO_EXTENSION: { [key: string]: string } = {
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.ms-excel': '.xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif'
};

/**
 * Tipos MIME potencialmente peligrosos
 */
const DANGEROUS_MIME_TYPES = [
  'application/x-msdownload',
  'application/x-msdos-program',
  'application/x-msshortcut',
  'application/x-executable',
  'application/x-shockwave-flash',
  'application/x-java-applet',
  'application/javascript',
  'text/javascript',
  'application/x-javascript',
  'text/x-javascript',
  'application/x-php',
  'text/x-php',
  'application/x-ruby',
  'text/x-ruby',
  'application/x-python',
  'text/x-python',
  'application/x-perl',
  'text/x-perl',
  'application/x-shellscript',
  'text/x-shellscript',
  'application/x-bat',
  'text/x-bat',
  'application/x-cmd',
  'text/x-cmd',
  'application/x-msi',
  'application/x-apple-diskimage',
  'application/x-debian-package',
  'application/x-rpm',
  'application/x-tar',
  'application/x-gzip',
  'application/x-bzip2',
  'application/x-7z-compressed',
  'application/zip',
  'application/x-zip-compressed'
];

/**
 * Extensiones potencialmente peligrosas
 */
const DANGEROUS_EXTENSIONS = [
  '.exe', '.bat', '.cmd', '.com', '.pif', '.scr', '.vbs', '.js', '.jar',
  '.app', '.deb', '.pkg', '.dmg', '.rpm', '.msi', '.msp', '.msu',
  '.ps1', '.ps1xml', '.ps2', '.ps2xml', '.psc1', '.psc2',
  '.msh', '.msh1', '.msh2', '.mshxml', '.msh1xml', '.msh2xml',
  '.scf', '.reg', '.inf', '.lnk', '.cpl', '.drv', '.sys',
  '.dll', '.ocx', '.tlb', '.vxd', '.cpl', '.scr', '.pif',
  '.ade', '.adp', '.bas', '.bat', '.chm', '.cmd', '.com', '.cpl',
  '.crt', '.csh', '.exe', '.fxp', '.hlp', '.hta', '.inf', '.ins',
  '.isp', '.js', '.jse', '.lnk', '.mda', '.mdb', '.mde', '.mdt',
  '.mdw', '.msc', '.msi', '.msp', '.mst', '.ops', '.pcd', '.pif',
  '.prf', '.prg', '.pst', '.reg', '.scf', '.scr', '.sct', '.shb',
  '.shs', '.tmp', '.url', '.vb', '.vbe', '.vbs', '.vsmacros', '.vss',
  '.vst', '.vsw', '.ws', '.wsc', '.wsf', '.wsh'
];

/**
 * Valida un archivo individual
 */
export async function validateFile(
  file: File, 
  options: FileValidationOptions = {}
): Promise<FileValidationResult> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const warnings: string[] = [];

  // Validar tamaño
  if (file.size > opts.maxSize!) {
    return {
      valid: false,
      error: `Archivo demasiado grande. Máximo ${formatFileSize(opts.maxSize!)}`
    };
  }

  // Validar nombre de archivo
  if (!isValidFileName(file.name)) {
    return {
      valid: false,
      error: 'Nombre de archivo inválido'
    };
  }

  // Validar extensión
  const fileExtension = getFileExtension(file.name);
  if (!opts.allowedExtensions!.includes(fileExtension)) {
    return {
      valid: false,
      error: `Extensión no permitida. Extensiones permitidas: ${opts.allowedExtensions!.join(', ')}`
    };
  }

  // Verificar si la extensión es peligrosa
  if (DANGEROUS_EXTENSIONS.includes(fileExtension.toLowerCase())) {
    return {
      valid: false,
      error: 'Tipo de archivo no permitido por seguridad'
    };
  }

  // Validar tipo MIME
  if (!opts.allowedTypes!.includes(file.type)) {
    return {
      valid: false,
      error: `Tipo de archivo no permitido. Tipos permitidos: ${opts.allowedTypes!.join(', ')}`
    };
  }

  // Verificar si el tipo MIME es peligroso
  if (DANGEROUS_MIME_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: 'Tipo de archivo no permitido por seguridad'
    };
  }

  // Validar consistencia entre extensión y tipo MIME
  const expectedExtension = MIME_TO_EXTENSION[file.type];
  if (expectedExtension && expectedExtension !== fileExtension) {
    warnings.push('La extensión del archivo no coincide con su tipo MIME');
  }

  // Validar contenido del archivo (lectura de bytes iniciales)
  try {
    const validation = await validateFileContent(file);
    if (!validation.valid) {
      return validation;
    }
    if (validation.warnings) {
      warnings.push(...validation.warnings);
    }
  } catch (error) {
    warnings.push('No se pudo validar el contenido del archivo');
  }

  return {
    valid: true,
    warnings: warnings.length > 0 ? warnings : undefined
  };
}

/**
 * Valida múltiples archivos
 */
export async function validateFiles(
  files: File[], 
  options: FileValidationOptions = {}
): Promise<{ valid: boolean; results: FileValidationResult[]; totalErrors: string[] }> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const results: FileValidationResult[] = [];
  const totalErrors: string[] = [];

  // Validar cantidad de archivos
  if (files.length > opts.maxFiles!) {
    totalErrors.push(`Máximo ${opts.maxFiles} archivos permitidos`);
  }

  // Validar cada archivo
  for (const file of files) {
    const result = await validateFile(file, options);
    results.push(result);
    
    if (!result.valid && result.error) {
      totalErrors.push(`${file.name}: ${result.error}`);
    }
  }

  return {
    valid: totalErrors.length === 0,
    results,
    totalErrors
  };
}

/**
 * Verifica si el nombre de archivo es válido
 */
function isValidFileName(fileName: string): boolean {
  // No permitir caracteres peligrosos
  const dangerousChars = /[<>:"|?*\x00-\x1f]/;
  if (dangerousChars.test(fileName)) {
    return false;
  }

  // No permitir nombres reservados de Windows
  const reservedNames = [
    'CON', 'PRN', 'AUX', 'NUL',
    'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9',
    'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9'
  ];

  const nameWithoutExt = fileName.split('.')[0].toUpperCase();
  if (reservedNames.includes(nameWithoutExt)) {
    return false;
  }

  // No permitir nombres que empiecen o terminan con espacios o puntos
  if (fileName.startsWith(' ') || fileName.endsWith(' ') || 
      fileName.startsWith('.') || fileName.endsWith('.')) {
    return false;
  }

  return true;
}

/**
 * Obtiene la extensión de un archivo
 */
function getFileExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf('.');
  return lastDot !== -1 ? fileName.substring(lastDot).toLowerCase() : '';
}

/**
 * Formatea tamaño de archivo para humanos
 */
function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

/**
 * Valida el contenido real del archivo (magic bytes)
 */
async function validateFileContent(file: File): Promise<FileValidationResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const arrayBuffer = e.target?.result as ArrayBuffer;
      const bytes = new Uint8Array(arrayBuffer);
      
      // Leer primeros bytes para determinar tipo real
      const signature = Array.from(bytes.slice(0, 16)).map(b => b.toString(16).padStart(2, '0')).join('');
      
      // Validar firmas de archivo conocidas
      const fileSignatures = {
        '255044462d': { type: 'PDF', extension: '.pdf' },
        'd0cf11e0': { type: 'Microsoft Office', extension: '.doc/.xls/.ppt' },
        '504b0304': { type: 'Office Open XML', extension: '.docx/.xlsx/.pptx' },
        'ffd8ffe0': { type: 'JPEG', extension: '.jpg/.jpeg' },
        'ffd8ffe1': { type: 'JPEG', extension: '.jpg/.jpeg' },
        '89504e47': { type: 'PNG', extension: '.png' },
        '47494638': { type: 'GIF', extension: '.gif' }
      };

      let detectedType = null;
      for (const [sig, info] of Object.entries(fileSignatures)) {
        if (signature.startsWith(sig)) {
          detectedType = info;
          break;
        }
      }

      if (!detectedType) {
        resolve({
          valid: false,
          error: 'Tipo de archivo no reconocido'
        });
        return;
      }

      // Verificar que el tipo detectado coincida con la extensión
      const fileExtension = getFileExtension(file.name);
      const expectedExtensions = detectedType.extension.split('/');
      
      if (!expectedExtensions.includes(fileExtension)) {
        resolve({
          valid: false,
          error: `El contenido del archivo (${detectedType.type}) no coincide con su extensión (${fileExtension})`
        });
        return;
      }

      resolve({
        valid: true
      });
    };

    reader.onerror = () => {
      resolve({
        valid: false,
        error: 'No se pudo leer el archivo'
      });
    };

    reader.readAsArrayBuffer(file.slice(0, 16));
  });
}

/**
 * Sanitiza el nombre de un archivo
 */
export function sanitizeFileName(fileName: string): string {
  // Reemplazar caracteres peligrosos con guiones bajos
  return fileName
    .replace(/[<>:"|?*\x00-\x1f]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/\.+/g, '.')
    .toLowerCase();
}

/**
 * Genera un nombre de archivo seguro y único
 */
export function generateSecureFileName(originalName: string): string {
  const sanitized = sanitizeFileName(originalName);
  const extension = getFileExtension(sanitized);
  const nameWithoutExt = sanitized.substring(0, sanitized.length - extension.length);
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  
  return `${nameWithoutExt}_${timestamp}_${random}${extension}`;
}

/**
 * Crea una vista previa segura de una imagen
 */
export function createSecureImagePreview(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    // Validar que sea una imagen
    if (!file.type.startsWith('image/')) {
      reject(new Error('El archivo no es una imagen'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      resolve(result);
    };
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.readAsDataURL(file);
  });
}

/**
 * Verifica si un archivo es una imagen
 */
export function isImageFile(file: File): boolean {
  return file.type.startsWith('image/');
}

/**
 * Obtiene información de seguridad de un archivo
 */
export function getFileInfo(file: File): {
  name: string;
  size: string;
  type: string;
  extension: string;
  isImage: boolean;
  isDangerous: boolean;
} {
  const extension = getFileExtension(file.name);
  
  return {
    name: file.name,
    size: formatFileSize(file.size),
    type: file.type,
    extension,
    isImage: isImageFile(file),
    isDangerous: DANGEROUS_EXTENSIONS.includes(extension) || 
                 DANGEROUS_MIME_TYPES.includes(file.type)
  };
}
