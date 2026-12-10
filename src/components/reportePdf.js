import { jsPDF } from 'jspdf';

// Convierte el logo oficial (public/logo-cobot.png) en imagen para el PDF
async function cargarLogo() {
  try {
    const r = await fetch('/logo-cobot.png');
    const blob = await r.blob();
    const url = await new Promise((ok, no) => {
      const fr = new FileReader();
      fr.onload = () => ok(fr.result);
      fr.onerror = no;
      fr.readAsDataURL(blob);
    });
    // Se reduce a JPEG para que el PDF pese poco (el logo tiene fondo blanco)
    const res = await new Promise((ok) => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas');
        c.width = im.naturalWidth;
        c.height = im.naturalHeight;
        const g = c.getContext('2d');
        g.fillStyle = '#fff';
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(im, 0, 0);
        ok({ url: c.toDataURL('image/jpeg', 0.9), w: c.width, h: c.height });
      };
      im.onerror = () => ok(null);
      im.src = url;
    });
    return res;
  } catch {
    return null;
  }
}

const limpiar = (t) => String(t || '').replace(/[^\w\-áéíóúÁÉÍÓÚñÑüÜ]+/g, '_').replace(/^_+|_+$/g, '');

// Genera y descarga el reporte de un alumno en PDF (lo usan profesor, administración y alumno)
export async function descargarReportePdf(r) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 20;
  const ancho = W - M * 2;
  const AZUL = [0, 87, 255];
  const OSCURO = [15, 23, 42];
  const GRIS = [71, 85, 105];

  // Encabezado
  const logo = await cargarLogo();
  if (logo) {
    const h = 24;
    doc.addImage(logo.url, 'JPEG', M, 12, (logo.w / logo.h) * h, h);
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(...OSCURO);
  doc.text('Reporte de seguimiento', W - M, 22, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...GRIS);
  doc.text(r.tipo === 'Por módulo' ? 'Reporte por módulo' : 'Reporte mensual', W - M, 28, { align: 'right' });
  doc.setDrawColor(...AZUL);
  doc.setLineWidth(0.8);
  doc.line(M, 40, W - M, 40);

  // Datos generales
  const fecha = r.creado_en ? new Date(r.creado_en) : new Date();
  const filas = [
    ['Alumno', r.alumno || '—'],
    ['Periodo', r.periodo || '—'],
    ...(r.tipo === 'Por módulo' ? [['Módulo', r.modulo || '—']] : []),
    ['Profesor', r.profesor || '—'],
    ['Calificación', r.calificacion ? `${String(r.calificacion).split('/')[0]} / 100` : '—'],
    ['Fecha de elaboración', fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })],
  ];
  let y = 50;
  doc.setFontSize(10.5);
  filas.forEach(([k, v]) => {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...OSCURO);
    doc.text(`${k}:`, M, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...GRIS);
    doc.text(String(v), M + 46, y);
    y += 7;
  });
  y += 4;

  const pie = () => {
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(M, H - 16, W - M, H - 16);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...GRIS);
      doc.text('Cobot Academy · Plataforma LMS', M, H - 10);
      doc.text(`Página ${i} de ${n}`, W - M, H - 10, { align: 'right' });
    }
  };

  // Secciones de texto
  const secciones = [
    ['Fortalezas', r.fortalezas],
    ['Áreas de oportunidad', r.areasOportunidad],
    ['Recomendaciones', r.recomendaciones],
    ['Observaciones generales', r.observaciones],
  ];
  secciones.forEach(([titulo, texto]) => {
    const lineas = doc.splitTextToSize(String(texto || 'Sin comentarios.'), ancho);
    if (y + 14 > H - 22) { doc.addPage(); y = 22; }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...AZUL);
    doc.text(titulo, M, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(...OSCURO);
    lineas.forEach((l) => {
      if (y > H - 22) { doc.addPage(); y = 22; }
      doc.text(l, M, y);
      y += 5.4;
    });
    y += 5;
  });

  pie();
  doc.save(`Reporte_${limpiar(r.alumno)}_${limpiar(r.tipo === 'Por módulo' ? r.modulo : r.periodo) || 'seguimiento'}.pdf`);
}
