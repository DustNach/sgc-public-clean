// author: Javier Ignacio Loncon Barria
import * as XLSX from 'xlsx';

export interface ExcelRow {
  mes: string;
  nombreCurso: string;
  codigoSence: string;
  codigoIdSence: string;
  codigoCurso: string;
  modalidad: string;
  estado: string;
  oc: string;
  empresa: string;
  rutEmpresa: string;
  fechaInicio: string;
  fechaTermino: string;
  totalHoras: number;
  valorPorPersona: number;
  numInscritos: number;
  numAsistentes: number;
  djp: string;
  caDjOtec: string;
  numFactura: string;
  liquidacionCurso: string;
  obs: string;
  factOtic: number;
  factCostoEmpresa: number;
  totalFacturado: number;
  revisionPago: string;
  estadoPago: string;
  glosaFacturacion: string;
}

export interface EmpresaData {
  id: number;
  rut: string;
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
  empresa: string;
  cargo?: string;
}

export const readExcelFile = (file: File): Promise<{ cursos: ExcelRow[], empresas: EmpresaData[] }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });

        // Get the first sheet (assuming it's the 2024 sheet)
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        // Convert to JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet, {
          header: 1,
          defval: ""
        }) as any[][];

        // Parse the data
        const cursos: ExcelRow[] = [];
        const empresas: EmpresaData[] = [];
        let empresaId = 1;

        // Skip header rows and find data
        for (let i = 1; i < jsonData.length; i++) {
          const row = jsonData[i];

          // Check if row has data
          if (row && row.length > 0 && row[0]) {
            const curso: ExcelRow = {
              mes: row[0]?.toString() || '',
              nombreCurso: row[1]?.toString() || '',
              codigoSence: row[2]?.toString() || '',
              codigoIdSence: row[3]?.toString() || '',
              codigoCurso: row[4]?.toString() || '', // ID Sence is now Codigo Curso
              modalidad: row[5]?.toString() || '',
              estado: row[6]?.toString() || '',
              oc: row[7]?.toString() || '',
              empresa: row[8]?.toString() || '',
              rutEmpresa: row[9]?.toString() || '',
              fechaInicio: row[10]?.toString() || '',
              fechaTermino: row[11]?.toString() || '',
              totalHoras: parseFloat(row[12]?.toString()) || 0,
              valorPorPersona: parseFloat(row[13]?.toString()) || 0,
              numInscritos: parseFloat(row[14]?.toString()) || 0,
              numAsistentes: parseFloat(row[15]?.toString()) || 0,
              djp: row[16]?.toString() || '',
              caDjOtec: row[17]?.toString() || '',
              numFactura: row[18]?.toString() || '',
              liquidacionCurso: row[19]?.toString() || '',
              obs: row[20]?.toString() || '',
              factOtic: parseFloat(row[21]?.toString()) || 0,
              factCostoEmpresa: parseFloat(row[22]?.toString()) || 0,
              totalFacturado: parseFloat(row[23]?.toString()) || 0,
              revisionPago: row[24]?.toString() || '',
              estadoPago: row[25]?.toString() || '',
              glosaFacturacion: row[26]?.toString() || ''
            };

            // Only add if there's actual course data
            if (curso.nombreCurso || curso.codigoSence || curso.codigoCurso) {
              cursos.push(curso);

              // Add empresa if not already exists
              const existingEmpresa = empresas.find(e => e.rut === curso.rutEmpresa);
              if (!existingEmpresa && curso.rutEmpresa) {
                empresas.push({
                  id: empresaId++,
                  rut: curso.rutEmpresa,
                  nombre: curso.empresa.includes(' ') ? curso.empresa.split(' ')[0] : curso.empresa,
                  apellido: curso.empresa.includes(' ') ? curso.empresa.split(' ').slice(1).join(' ') : '',
                  correo: `${curso.empresa.toLowerCase().replace(/\s+/g, '.')}@email.com`,
                  telefono: '',
                  empresa: curso.empresa,
                  cargo: 'Empresa'
                });
              }
            }
          }
        }

        resolve({ cursos, empresas });
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => reject(new Error('Error reading file'));
    reader.readAsArrayBuffer(file);
  });
};

export const exportToExcel = (cursos: ExcelRow[], empresas: EmpresaData[]) => {
  const workbook = XLSX.utils.book_new();

  // Cursos sheet
  const cursosData = cursos.map(curso => ({
    'Mes': curso.mes,
    'Nombre del Curso': curso.nombreCurso,
    'Código SENCE': curso.codigoSence,
    'ID SENCE (Curso)': curso.codigoIdSence,
    'Código Curso': curso.codigoCurso,
    'Modalidad': curso.modalidad,
    'Estado': curso.estado,
    'OC': curso.oc,
    'Empresa': curso.empresa,
    'RUT Empresa': curso.rutEmpresa,
    'Fecha Inicio': curso.fechaInicio,
    'Fecha Término': curso.fechaTermino,
    'Total Horas': curso.totalHoras,
    'Valor por Persona': curso.valorPorPersona,
    'N° Inscritos': curso.numInscritos,
    'N° Asistentes': curso.numAsistentes,
    'DJP': curso.djp,
    'CA-DJ OTEC': curso.caDjOtec,
    'N° Factura': curso.numFactura,
    'Liquidación Curso': curso.liquidacionCurso,
    'Observaciones': curso.obs,
    'Fact OTIC': curso.factOtic,
    'Fact Costo Empresa': curso.factCostoEmpresa,
    'Total Facturado': curso.totalFacturado,
    'Revisión Pago': curso.revisionPago,
    'Estado Pago': curso.estadoPago,
    'Glosa Facturación': curso.glosaFacturacion
  }));

  const cursosSheet = XLSX.utils.json_to_sheet(cursosData);
  XLSX.utils.book_append_sheet(workbook, cursosSheet, 'Cursos');

  // Empresas sheet
  const empresasData = empresas.map(empresa => ({
    'ID': empresa.id,
    'RUT': empresa.rut,
    'Nombre': empresa.nombre,
    'Apellido': empresa.apellido,
    'Correo': empresa.correo,
    'Teléfono': empresa.telefono,
    'Empresa': empresa.empresa,
    'Cargo': empresa.cargo
  }));

  const empresasSheet = XLSX.utils.json_to_sheet(empresasData);
  XLSX.utils.book_append_sheet(workbook, empresasSheet, 'Empresas');

  // Generate filename with current date
  const now = new Date();
  const filename = `control_cursos_${now.getFullYear()}${(now.getMonth()+1).toString().padStart(2,'0')}${now.getDate().toString().padStart(2,'0')}.xlsx`;

  // Save file
  XLSX.writeFile(workbook, filename);
};

export const exportToPDF = () => {
  // For now, just open print dialog
  // TODO: Implement proper PDF generation
  window.print();
};
