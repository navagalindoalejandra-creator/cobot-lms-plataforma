import AdminCursos from './AdminCursos';
import AdminModulos from './AdminModulos';
import AdminGrupos from './AdminGrupos';
import AdminHorarios from './AdminHorarios';
import AdminReportes from './AdminReportes';
import AdminPuntos from './AdminPuntos';
import AdminInsignias from './AdminInsignias';
import AdminRanking from './AdminRanking';
import AdminMateriales from './AdminMateriales';
import AdminClasesMuestra from './AdminClasesMuestra';
import Calendario from './Calendario';
import AdminConfiguracion from './AdminConfiguracion';

// Enrutador de las secciones de Administración: cada una vive en su propio archivo.
const SECCIONES = {
  cursos: AdminCursos,
  modulos: AdminModulos,
  grupos: AdminGrupos,
  horarios: AdminHorarios,
  reportes: AdminReportes,
  puntos: AdminPuntos,
  insignias: AdminInsignias,
  ranking: AdminRanking,
  materiales: AdminMateriales,
  'clases-muestra': AdminClasesMuestra,
  calendario: Calendario,
  configuracion: AdminConfiguracion,
};

export default function ModulosExtendidos({ seccion }) {
  const Componente = SECCIONES[seccion];
  return Componente ? <Componente key={seccion} /> : null;
}
