import ProfPanel from './ProfPanel';
import ProfDatos from './ProfDatos';
import ProfGrupos from './ProfGrupos';
import ProfAsistencia from './ProfAsistencia';
import ProfPuntos from './ProfPuntos';
import ProfReportes from './ProfReportes';

// Enrutador del perfil Profesor: cada sección vive en su propio archivo.
const SECCIONES = {
  panel: ProfPanel,
  'perfil-profesor': ProfDatos,
  'grupos-horarios': ProfGrupos,
  asistencia: ProfAsistencia,
  'premios-evaluaciones': ProfPuntos,
  'reportes-historial': ProfReportes,
};

export default function VistaProfesor({ seccion = 'panel' }) {
  const Componente = SECCIONES[seccion] || ProfPanel;
  return <Componente key={seccion} />;
}
