import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

const KEYS = {
  cursos: 'cobot_lms_cursos_v2',
  modulos: 'cobot_lms_modulos_v2',
  grupos: 'cobot_lms_grupos_v2',
  horarios: 'cobot_lms_horarios_v2',
  reportes: 'cobot_lms_reportes_v2',
  reglasPuntos: 'cobot_lms_reglas_puntos_v2',
  catalogoInsignias: 'cobot_lms_catalogo_insignias_v2',
  insigniasOtorgadas: 'cobot_lms_insignias_otorgadas_v2',
  periodoRanking: 'cobot_lms_periodo_ranking_v2',
  reconocimientoConfig: 'cobot_lms_reconocimiento_v1',
  materiales: 'cobot_lms_materiales_v2',
  clasesMuestra: 'cobot_lms_clases_muestra_v2',
};

const ESTADOS_CLASE_MUESTRA = [
  'Pendiente',
  'Confirmada',
  'Realizada',
  'Cancelada',
  'Reprogramada',
  'No asistió',
];

const DIAS_SEMANA = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
];

const leer = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const guardar = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sin acción si localStorage no está disponible
  }
};

export default function ModulosExtendidos({ seccion = 'cursos', rol = 'Administración' }) {
  const [alumnos, setAlumnos] = useState([]);
  const [profesores, setProfesores] = useState([]);
  const [aviso, setAviso] = useState(null);

  const [cursos, setCursos] = useState(() =>
    leer(KEYS.cursos, [
      { id: 1, rama: 'Robótica', nombre: 'Robótica ZMROBO', nivel: 'Básico' },
      { id: 2, rama: 'Programación', nombre: 'Fundamentos de Lógica', nivel: 'Intermedio' },
    ])
  );
  const [formCurso, setFormCurso] = useState({ rama: 'Robótica', nombre: '', nivel: 'Básico' });
  const [editCursoId, setEditCursoId] = useState(null);

  const [modulos, setModulos] = useState(() =>
    leer(KEYS.modulos, [
      { id: 1, curso: 'Robótica ZMROBO', titulo: 'Módulo 1: Ensamble y motores', orden: 1 },
      { id: 2, curso: 'Robótica ZMROBO', titulo: 'Módulo 2: Sensores y lógica', orden: 2 },
    ])
  );
  const [formModulo, setFormModulo] = useState({
  curso_id: '',
  titulo: '',
});

  const [grupos, setGrupos] = useState([]);
  const [formGrupo, setFormGrupo] = useState({
  nombre: '',
  curso: 'Robótica ZMROBO',
  profesor: '',
  alumnos: [],
});

  const [horarios, setHorarios] = useState([]);
  const [formHorario, setFormHorario] = useState({
    tipo: 'Grupo',
    referencia: '',
    profesor: 'Por asignar',
    dias: 'Sábado',
    franja: '09:00 - 11:00',
  });

  const [reportes, setReportes] = useState([]);
  const [filtroReporte, setFiltroReporte] = useState('todos');
  const [formReporte, setFormReporte] = useState({
    alumno: '',
    periodo: '',
    calificacion: '',
    estado: 'Pendiente',
    observaciones: '',
  });

  const [reglasPuntos, setReglasPuntos] = useState([]);
  const [formRegla, setFormRegla] = useState({ regla: '', puntos: 15 });

  const [catalogoInsignias, setCatalogoInsignias] = useState([]);
  const [formInsigniaCat, setFormInsigniaCat] = useState({
    nombre: '',
    criterio: '',
    puntos: 30,
  });
  const [editInsigniaId, setEditInsigniaId] = useState(null);
  const [insigniasOtorgadas, setInsigniasOtorgadas] = useState([]);
  const [asignarInsignia, setAsignarInsignia] = useState({
    alumno: '',
    insignia: 'Primer Robot',
  });

  const [periodoRanking, setPeriodoRanking] = useState('Noviembre 2026');
  const [filtroGrupoRanking, setFiltroGrupoRanking] = useState('Todos');
  const [reconocimiento, setReconocimiento] = useState({
    titulo: 'Reconocimiento Anual al Mayor Puntaje Cobot',
    criterio: 'Otorgado al alumno con mayor puntuación acumulada según las reglas de Cobot.',
  });

  const [materiales, setMateriales] = useState([]);
  const [formMaterial, setFormMaterial] = useState({
    titulo: '',
    tipo: 'Documento',
    curso: 'Robótica ZMROBO',
    recurso: '',
  });

  const [clasesMuestra, setClasesMuestra] = useState([]);
  const [clasesAgenda, setClasesAgenda] = useState([]);
  const [slots, setSlots] = useState([]);
  const [formSlot, setFormSlot] = useState({
    fecha: '',
    hora: '09:30 - 10:30',
    programa: 'Robótica',
    profesor: 'Por asignar',
    cupo: 1,
  });
  const [formClase, setFormClase] = useState({
    alumno: '',
    edad: 9,
    tutor: '',
    telefono: '',
    correo: '',
    horario_id: '',
  });

  useEffect(() => {
    const cargarDatosBase = async () => {
      const [{ data: alumData }, { data: profData }] = await Promise.all([
        supabase
          .from('alumnos')
          .select('id, nombre, grupo, puntos, nivel')
          .order('puntos', { ascending: false }),
        supabase
          .from('profesores')
          .select('id, nombre, especialidad')
          .order('nombre', { ascending: true }),
      ]);

      const listaAlum = alumData || [];
      const listaProf = profData || [];
      setAlumnos(listaAlum);
      setProfesores(listaProf);
      

      // Cargar cursos desde Supabase
      const { data: cursosData, error: cursosError } = await supabase
        .from('cursos')
        .select('id, rama, nombre, nivel, estado')
        .order('nombre', { ascending: true });

      if (cursosError) {
        console.error('Error al cargar cursos:', cursosError);
      } else if (cursosData && cursosData.length > 0) {
        setCursos(cursosData);
      } else if (cursos.length > 0) {
        // Pasar los cursos que estaban en localStorage
        // a Supabase si la tabla todavía está vacía.
        const cursosIniciales = cursos.map((c) => ({
          rama: c.rama,
          nombre: c.nombre,
          nivel: c.nivel,
        }));

        const { data: cursosMigrados, error: migracionError } =
          await supabase
            .from('cursos')
            .insert(cursosIniciales)
            .select('id, rama, nombre, nivel, estado');

        if (migracionError) {
          console.error('Error al migrar cursos:', migracionError);
        } else {
          setCursos(cursosMigrados || []);
        }
      } else {
        setCursos([]);
      }

      
      // Cargar módulos desde Supabase
      const { data: modulosData, error: modulosError } = await supabase
        .from('modulos')
        .select('id, curso_id, nombre, descripcion, orden, estado')
        .order('orden', { ascending: true });

      if (modulosError) {
        console.error('Error al cargar módulos:', modulosError);
        notificar('No se pudieron cargar los módulos.');
      } else {
        setModulos(modulosData || []);
      }


      // Puntos, insignias y configuración (Supabase)
      const { data: reglasData } = await supabase.from('reglas_puntos').select('*').order('id');
      setReglasPuntos(reglasData || []);
      const { data: catData } = await supabase.from('catalogo_insignias').select('*').order('id');
      setCatalogoInsignias(catData || []);
      const { data: otorgData } = await supabase
        .from('insignias_otorgadas')
        .select('*')
        .order('id', { ascending: false });
      setInsigniasOtorgadas(otorgData || []);
      const { data: cfgData } = await supabase.from('config_app').select('*');
      (cfgData || []).forEach((c) => {
        if (c.clave === 'periodo_ranking' && typeof c.valor === 'string') setPeriodoRanking(c.valor);
        if (c.clave === 'reconocimiento' && c.valor) setReconocimiento((p) => ({ ...p, ...c.valor }));
      });

      const { data: matData } = await supabase
        .from('materiales')
        .select('*')
        .order('id', { ascending: false });
      setMateriales(matData || []);

      const { data: agData } = await supabase
        .from('clases_agenda')
        .select('*')
        .order('id', { ascending: false });
      setClasesAgenda(agData || []);

      // Reportes (Supabase)
      const { data: repData } = await supabase
        .from('reportes_alumno')
        .select('*')
        .order('id', { ascending: false });
      setReportes(repData || []);

      // Grupos y horarios (Supabase)
      const { data: gruposData } = await supabase
        .from('grupos_clase')
        .select('*')
        .order('id', { ascending: false });
      setGrupos(gruposData || []);

      const { data: horariosData } = await supabase
        .from('horarios_clase')
        .select('*')
        .order('id', { ascending: false });
      setHorarios(horariosData || []);

      // Horarios de clase muestra y reservas (Supabase)
      const { data: slotsData } = await supabase
        .from('clase_muestra_horarios')
        .select('*')
        .order('fecha', { ascending: true })
        .order('hora', { ascending: true });
      setSlots(slotsData || []);

      const { data: clasesData } = await supabase
        .from('clases_muestra')
        .select('*')
        .order('fecha', { ascending: true });
      setClasesMuestra(clasesData || []);

      if (listaAlum.length > 0) {
        setFormReporte((p) => ({ ...p, alumno: p.alumno || listaAlum[0].nombre }));
        setAsignarInsignia((p) => ({ ...p, alumno: p.alumno || listaAlum[0].nombre }));
      }
      if (listaProf.length > 0) {
        setFormGrupo((p) => ({ ...p, profesor: p.profesor || listaProf[0].nombre }));
        setFormHorario((p) => ({
          ...p,
          referencia: p.referencia || 'Grupo Sabatino A',
          profesor: p.profesor === 'Por asignar' ? listaProf[0].nombre : p.profesor,
        }));
      }
    };

    cargarDatosBase();
  }, []);

  const notificar = (texto) => {
    setAviso(texto);
    setTimeout(() => setAviso(null), 3200);
  };

  const copiarEnlaceClaseMuestra = async () => {
    const enlace = `${window.location.origin}/?reserva-clase-muestra=1`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(enlace);
      }
    } catch {
      // Sin acción si el portapapeles está restringido
    }
    notificar(`Enlace para agendar clase muestra listo: ${enlace}`);
  };

  
const guardarCurso = async (e) => {
  e.preventDefault();

  if (!formCurso.nombre.trim()) return;

  const datosCurso = {
    rama: formCurso.rama,
    nombre: formCurso.nombre.trim(),
    nivel: formCurso.nivel,
  };

  if (editCursoId !== null) {
    const { data, error } = await supabase
      .from('cursos')
      .update(datosCurso)
      .eq('id', editCursoId)
      .select()
      .single();

    if (error) {
      console.error('Error al actualizar curso:', error);
      notificar(`No se pudo actualizar el curso: ${error.message}`);
      return;
    }

    setCursos((anteriores) =>
      anteriores.map((c) => c.id === editCursoId ? data : c)
    );

    setEditCursoId(null);
    notificar('Curso actualizado correctamente en Supabase.');
  } else {
    const { data, error } = await supabase
      .from('cursos')
      .insert([datosCurso])
      .select()
      .single();

    if (error) {
      console.error('Error al registrar curso:', error);
      notificar(`No se pudo registrar el curso: ${error.message}`);
      return;
    }

    setCursos((anteriores) => [data, ...anteriores]);
    notificar('Curso registrado correctamente en Supabase.');
  }

  setFormCurso({
    rama: 'Robótica',
    nombre: '',
    nivel: 'Básico',
  });
};


  
const eliminarCurso = async (id) => {
  const { error } = await supabase
    .from('cursos')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error al eliminar curso:', error);
    notificar(`No se pudo eliminar: ${error.message}`);
    return;
  }

  setCursos((anteriores) =>
    anteriores.filter((c) => c.id !== id)
  );

  if (editCursoId === id) {
    setEditCursoId(null);
    setFormCurso({
      rama: 'Robótica',
      nombre: '',
      nivel: 'Básico',
    });
  }

  notificar('Curso eliminado de Supabase.');
};



const agregarModulo = async (e) => {
  e.preventDefault();

  if (!formModulo.curso_id || !formModulo.titulo.trim()) {
    notificar('Selecciona un curso y escribe el título del módulo.');
    return;
  }

  const cursoId = Number(formModulo.curso_id);

  const { data: modulosExistentes, error: consultaError } = await supabase
    .from('modulos')
    .select('orden')
    .eq('curso_id', cursoId)
    .order('orden', { ascending: false })
    .limit(1);

  if (consultaError) {
    console.error('Error al consultar módulos:', consultaError);
    notificar('No se pudo consultar el orden de los módulos.');
    return;
  }

  const siguienteOrden =
    modulosExistentes && modulosExistentes.length > 0
      ? modulosExistentes[0].orden + 1
      : 1;

  const nuevoModulo = {
    curso_id: cursoId,
    nombre: formModulo.titulo.trim(),
    orden: siguienteOrden,
  };

  const { data, error } = await supabase
    .from('modulos')
    .insert([nuevoModulo])
    .select()
    .single();

  if (error) {
    console.error('Error al registrar módulo:', error);
    notificar(`No se pudo registrar el módulo: ${error.message}`);
    return;
  }

  setModulos((anteriores) => [...anteriores, data]);

  setFormModulo({
    curso_id: String(cursoId),
    titulo: '',
  });

  notificar('Módulo registrado correctamente en Supabase.');
};


 
const moverModulo = async (id, direccion) => {
  const objetivo = modulos.find((m) => m.id === id);

  if (!objetivo) return;

  const mismos = modulos
    .filter((m) => Number(m.curso_id) === Number(objetivo.curso_id))
    .sort((a, b) => a.orden - b.orden);

  const idx = mismos.findIndex((m) => m.id === id);
  const destino = direccion === 'arriba' ? idx - 1 : idx + 1;

  if (destino < 0 || destino >= mismos.length) return;

  const copia = [...mismos];

  const temp = copia[idx];
  copia[idx] = copia[destino];
  copia[destino] = temp;

  const reordenados = copia.map((item, i) => ({
    ...item,
    orden: i + 1,
  }));

  const actualizaciones = await Promise.all(
    reordenados.map((item) =>
      supabase
        .from('modulos')
        .update({ orden: item.orden })
        .eq('id', item.id)
    )
  );

  const errorActualizacion = actualizaciones.find((r) => r.error);

  if (errorActualizacion) {
    console.error('Error al cambiar el orden:', errorActualizacion.error);
    notificar('No se pudo actualizar el orden de los módulos.');
    return;
  }

  setModulos((anteriores) => [
    ...anteriores.filter(
      (m) => Number(m.curso_id) !== Number(objetivo.curso_id)
    ),
    ...reordenados,
  ]);

  notificar('Orden de módulos actualizado correctamente.');
};


  const agregarGrupo = async (e) => {
    e.preventDefault();
    if (!formGrupo.nombre.trim()) return;

    const { data, error } = await supabase
      .from('grupos_clase')
      .insert([
        {
          nombre: formGrupo.nombre.trim(),
          curso: formGrupo.curso,
          profesor: formGrupo.profesor || '',
          alumnos: Array.isArray(formGrupo.alumnos) ? formGrupo.alumnos : [],
        },
      ])
      .select()
      .single();
    if (error) {
      notificar(`No se pudo crear el grupo: ${error.message}`);
      return;
    }
    setGrupos((prev) => [data, ...prev]);

    // Mantiene el campo "grupo" de cada alumno asignado (expediente: "Grupo asignado")
    if (data.alumnos.length > 0) {
      await supabase.from('alumnos').update({ grupo: data.nombre }).in('nombre', data.alumnos);
      setAlumnos((prev) =>
        prev.map((a) => (data.alumnos.includes(a.nombre) ? { ...a, grupo: data.nombre } : a))
      );
    }

    setFormGrupo({
      nombre: '',
      curso: cursos[0]?.nombre || 'Robótica ZMROBO',
      profesor: profesores[0]?.nombre || '',
      alumnos: [],
    });
    notificar('Grupo creado y asignaciones guardadas.');
  };

  const eliminarGrupo = async (g) => {
    if (!window.confirm(`¿Eliminar el grupo "${g.nombre}"?`)) return;
    const { error } = await supabase.from('grupos_clase').delete().eq('id', g.id);
    if (error) {
      notificar(`No se pudo eliminar: ${error.message}`);
      return;
    }
    setGrupos((prev) => prev.filter((x) => x.id !== g.id));
    notificar('Grupo eliminado.');
  };

  const agregarHorario = async (e) => {
    e.preventDefault();
    if (!formHorario.referencia.trim()) return;
    const { data, error } = await supabase
      .from('horarios_clase')
      .insert([
        {
          tipo: formHorario.tipo,
          referencia: formHorario.referencia.trim(),
          profesor: formHorario.profesor,
          dias: formHorario.dias,
          franja: formHorario.franja,
        },
      ])
      .select()
      .single();
    if (error) {
      notificar(`No se pudo guardar el horario: ${error.message}`);
      return;
    }
    setHorarios((prev) => [data, ...prev]);
    setFormHorario({ ...formHorario, franja: '10:00 - 12:00' });
    notificar('Horario por día y profesor asignado guardado.');
  };

  const eliminarHorario = async (h) => {
    if (!window.confirm('¿Eliminar este horario?')) return;
    const { error } = await supabase.from('horarios_clase').delete().eq('id', h.id);
    if (error) {
      notificar(`No se pudo eliminar: ${error.message}`);
      return;
    }
    setHorarios((prev) => prev.filter((x) => x.id !== h.id));
  };

  const agregarReporte = async (e) => {
    e.preventDefault();
    if (!formReporte.alumno.trim()) return;
    const alum = alumnos.find((a) => a.nombre === formReporte.alumno);
    const { data, error } = await supabase
      .from('reportes_alumno')
      .insert([
        {
          alumno_id: alum ? String(alum.id) : null,
          alumno: formReporte.alumno,
          periodo: formReporte.periodo,
          calificacion: formReporte.calificacion,
          estado: formReporte.estado,
          observaciones: formReporte.observaciones,
        },
      ])
      .select()
      .single();
    if (error) {
      notificar(`No se pudo guardar el reporte: ${error.message}`);
      return;
    }
    setReportes((prev) => [data, ...prev]);
    setFormReporte({
      alumno: alumnos[0]?.nombre || '',
      periodo: '',
      calificacion: '',
      estado: 'Pendiente',
      observaciones: '',
    });
    notificar('Reporte guardado.');
  };

  const cambiarEstadoReporte = async (id, nuevoEstado) => {
    const { error } = await supabase
      .from('reportes_alumno')
      .update({ estado: nuevoEstado })
      .eq('id', id);
    if (error) {
      notificar(`No se pudo actualizar: ${error.message}`);
      return;
    }
    setReportes((prev) => prev.map((r) => (r.id === id ? { ...r, estado: nuevoEstado } : r)));
    notificar(`Reporte marcado como ${nuevoEstado}.`);
  };

  const guardarConfig = async (clave, valor) => {
    const { error } = await supabase.from('config_app').upsert({ clave, valor });
    if (error) notificar(`No se pudo guardar la configuración: ${error.message}`);
    else notificar('Configuración guardada.');
  };

  const agregarRegla = async (e) => {
    e.preventDefault();
    if (!formRegla.regla.trim()) return;
    const { data, error } = await supabase
      .from('reglas_puntos')
      .insert([{ regla: formRegla.regla.trim(), puntos: Number(formRegla.puntos) || 0 }])
      .select()
      .single();
    if (error) {
      notificar(`No se pudo guardar la regla: ${error.message}`);
      return;
    }
    setReglasPuntos((prev) => [...prev, data]);
    setFormRegla({ regla: '', puntos: 15 });
    notificar('Regla de puntos guardada.');
  };

  const guardarInsigniaCatalogo = async (e) => {
    e.preventDefault();
    if (!formInsigniaCat.nombre.trim()) return;
    const fila = {
      nombre: formInsigniaCat.nombre.trim(),
      criterio: formInsigniaCat.criterio,
      puntos: Number(formInsigniaCat.puntos) || 0,
    };
    if (editInsigniaId !== null) {
      const { error } = await supabase.from('catalogo_insignias').update(fila).eq('id', editInsigniaId);
      if (error) {
        notificar(`No se pudo actualizar: ${error.message}`);
        return;
      }
      setCatalogoInsignias((prev) =>
        prev.map((item) => (item.id === editInsigniaId ? { ...item, ...fila } : item))
      );
      setEditInsigniaId(null);
      notificar('Insignia actualizada en el catálogo.');
    } else {
      const { data, error } = await supabase.from('catalogo_insignias').insert([fila]).select().single();
      if (error) {
        notificar(`No se pudo guardar: ${error.message}`);
        return;
      }
      setCatalogoInsignias((prev) => [data, ...prev]);
      notificar('Insignia agregada al catálogo.');
    }
    setFormInsigniaCat({ nombre: '', criterio: '', puntos: 30 });
  };

  const otorgarInsigniaAlumno = async (e) => {
    e.preventDefault();
    if (!asignarInsignia.alumno) return;
    const ins = catalogoInsignias.find((i) => i.nombre === asignarInsignia.insignia);
    const pts = ins?.puntos || 20;
    const objetivo = alumnos.find((a) => a.nombre === asignarInsignia.alumno);

    const { data, error } = await supabase
      .from('insignias_otorgadas')
      .insert([
        {
          alumno_id: objetivo ? String(objetivo.id) : null,
          alumno: asignarInsignia.alumno,
          insignia: asignarInsignia.insignia,
          criterio: ins?.criterio || 'Logro destacado',
          puntos: pts,
        },
      ])
      .select()
      .single();
    if (error) {
      notificar(`No se pudo otorgar la insignia: ${error.message}`);
      return;
    }
    setInsigniasOtorgadas((prev) => [data, ...prev]);

    if (objetivo) {
      const totalPuntos = (Number(objetivo.puntos) || 0) + pts;
      await supabase.from('alumnos').update({ puntos: totalPuntos }).eq('id', objetivo.id);
      setAlumnos((prev) =>
        prev
          .map((a) => (a.id === objetivo.id ? { ...a, puntos: totalPuntos } : a))
          .sort((a, b) => (b.puntos || 0) - (a.puntos || 0))
      );
    }
    notificar(`Insignia "${asignarInsignia.insignia}" asignada a ${asignarInsignia.alumno}.`);
  };

  const agregarMaterial = async (e) => {
    e.preventDefault();
    if (!formMaterial.titulo.trim()) return;
    const { data, error } = await supabase
      .from('materiales')
      .insert([
        {
          titulo: formMaterial.titulo.trim(),
          tipo: formMaterial.tipo,
          curso: formMaterial.curso,
          recurso: formMaterial.recurso.trim(),
        },
      ])
      .select()
      .single();
    if (error) {
      notificar(`No se pudo guardar el material: ${error.message}`);
      return;
    }
    setMateriales((prev) => [data, ...prev]);
    setFormMaterial({ ...formMaterial, titulo: '', recurso: '' });
    notificar('Recurso guardado para alumnos.');
  };

  const eliminarMaterial = async (m) => {
    if (!window.confirm(`¿Eliminar "${m.titulo}"?`)) return;
    const { error } = await supabase.from('materiales').delete().eq('id', m.id);
    if (error) {
      notificar(`No se pudo eliminar: ${error.message}`);
      return;
    }
    setMateriales((prev) => prev.filter((x) => x.id !== m.id));
  };

  const reservasDe = (slotId) =>
    clasesMuestra.filter((c) => c.horario_id === slotId && c.estado !== 'Cancelada').length;

  const agregarSlot = async (e) => {
    e.preventDefault();
    if (!formSlot.fecha || !formSlot.hora.trim()) return;
    const { data, error } = await supabase
      .from('clase_muestra_horarios')
      .insert([
        {
          fecha: formSlot.fecha,
          hora: formSlot.hora.trim(),
          programa: formSlot.programa,
          profesor: formSlot.profesor,
          cupo: Number(formSlot.cupo) || 1,
        },
      ])
      .select()
      .single();
    if (error) {
      notificar(`No se pudo guardar el horario: ${error.message}`);
      return;
    }
    setSlots((prev) =>
      [...prev, data].sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`))
    );
    notificar('Horario de clase muestra publicado en el enlace.');
  };

  const alternarSlot = async (slot) => {
    const { error } = await supabase
      .from('clase_muestra_horarios')
      .update({ activo: !slot.activo })
      .eq('id', slot.id);
    if (error) {
      notificar(`No se pudo actualizar: ${error.message}`);
      return;
    }
    setSlots((prev) => prev.map((s) => (s.id === slot.id ? { ...s, activo: !slot.activo } : s)));
  };

  const eliminarSlot = async (slot) => {
    if (!window.confirm('¿Eliminar este horario? Las reservas ya hechas se conservan.')) return;
    const { error } = await supabase.from('clase_muestra_horarios').delete().eq('id', slot.id);
    if (error) {
      notificar(`No se pudo eliminar: ${error.message}`);
      return;
    }
    setSlots((prev) => prev.filter((s) => s.id !== slot.id));
    setClasesMuestra((prev) => prev.map((c) => (c.horario_id === slot.id ? { ...c, horario_id: null } : c)));
  };

  const agregarClaseMuestra = async (e) => {
    e.preventDefault();
    const slot = slots.find((s) => String(s.id) === String(formClase.horario_id));
    if (!slot || !formClase.alumno.trim() || !formClase.tutor.trim()) {
      notificar('Elige un horario y captura el alumno y el tutor.');
      return;
    }
    const { data, error } = await supabase
      .from('clases_muestra')
      .insert([
        {
          horario_id: slot.id,
          alumno: formClase.alumno.trim(),
          edad: Number(formClase.edad) || null,
          tutor: formClase.tutor.trim(),
          telefono: formClase.telefono.trim(),
          correo: formClase.correo.trim(),
          programa: slot.programa,
          fecha: slot.fecha,
          hora: slot.hora,
          profesor: slot.profesor,
          estado: 'Confirmada',
        },
      ])
      .select()
      .single();
    if (error) {
      notificar(`No se pudo registrar la reserva: ${error.message}`);
      return;
    }
    setClasesMuestra((prev) => [...prev, data]);
    setFormClase({ ...formClase, alumno: '', tutor: '', telefono: '', correo: '' });
    notificar('Reserva de clase muestra registrada.');
  };

  const actualizarCampoClase = async (id, campo, valor) => {
    const { error } = await supabase.from('clases_muestra').update({ [campo]: valor }).eq('id', id);
    if (error) {
      notificar(`No se pudo actualizar: ${error.message}`);
      return;
    }
    setClasesMuestra((prev) => prev.map((c) => (c.id === id ? { ...c, [campo]: valor } : c)));
    notificar('Reserva de clase muestra actualizada.');
  };

  const encabezados = {
    cursos: {
      titulo: 'Cursos · Ramas, Cursos y Niveles',
      subtitulo: 'Crear y administrar ramas, cursos y niveles.',
    },
    modulos: {
      titulo: 'Módulos por Curso',
      subtitulo: 'Crear, ordenar y administrar los módulos de cada curso.',
    },
    grupos: {
      titulo: 'Grupos',
      subtitulo: 'Crear grupos, asignar profesor, curso y alumnos.',
    },
    horarios: {
      titulo: 'Horarios por Día y Profesor Asignado',
      subtitulo: 'Configurar horarios por día de la semana y asignar profesor.',
    },
    reportes: {
      titulo: 'Reportes',
      subtitulo: 'Consultar reportes de alumnos y verificar reportes pendientes.',
    },
    puntos: {
      titulo: 'Puntos',
      subtitulo: 'Configurar o administrar reglas y valores de puntos.',
    },
    insignias: {
      titulo: 'Insignias',
      subtitulo: 'Crear, editar y administrar catálogo de insignias y criterios.',
    },
    ranking: {
      titulo: 'Ranking y Reconocimiento',
      subtitulo: 'Consultar clasificación por grupo/curso/periodo y gestionar reconocimientos.',
    },
    materiales: {
      titulo: 'Materiales',
      subtitulo: 'Administrar documentos, videos y recursos disponibles para los alumnos.',
    },
    'clases-muestra': {
      titulo: 'Clases muestra',
      subtitulo: 'Enviar enlace para agendar clase muestra, asignar profesor y administrar reservas.',
    },
    calendario: {
      titulo: 'Calendario',
      subtitulo: 'Visualizar las clases muestra y horarios asignados.',
    },
  };

  const meta = encabezados[seccion] || encabezados.cursos;

  const reportesFiltrados = reportes.filter((r) =>
    filtroReporte === 'pendientes' ? r.estado === 'Pendiente' : true
  );

  const gruposRanking = Array.from(
    new Set(alumnos.map((a) => a.grupo).filter(Boolean))
  );
  const alumnosRankingFiltrados = alumnos.filter((a) =>
    filtroGrupoRanking === 'Todos' ? true : (a.grupo || '') === filtroGrupoRanking
  );
  const liderGeneral = alumnos[0] || null;

  return (
    <div style={{ color: '#0F172A' }} className="space-y-6 text-[#0F172A]">
      <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 ">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {seccion === 'clases-muestra' && (
            <button
              type="button"
              onClick={copiarEnlaceClaseMuestra}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0057FF] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0041C4]"
            >
              <span>Copiar enlace para agendar clase muestra</span>
              <span aria-hidden="true">↗</span>
            </button>
          )}
        </div>

        <h2 style={{ color: '#0F172A' }} className="mt-2 text-xl font-semibold text-[#0F172A]">
          {meta.titulo}
        </h2>
        <p className="mt-1 text-sm text-[#334155]">{meta.subtitulo}</p>
      </div>

      {aviso && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm font-bold text-[#166534] shadow-lg">
          {aviso}
        </div>
      )}

      {seccion === 'cursos' && (
        <div className="space-y-6">
          <form
            onSubmit={guardarCurso}
            className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4"
          >
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              {editCursoId !== null ? 'Editar Curso' : 'Registrar Rama, Curso y Nivel'}
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Rama</label>
                <select
                  value={formCurso.rama}
                  onChange={(e) => setFormCurso({ ...formCurso, rama: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                >
                  <option value="Robótica">Robótica</option>
                  <option value="Programación">Programación</option>
                  <option value="Idiomas">Idiomas</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Curso *</label>
                <input
                  type="text"
                  required
                  value={formCurso.nombre}
                  onChange={(e) => setFormCurso({ ...formCurso, nombre: e.target.value })}
                  placeholder="Ej. Robótica con ESP32"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Nivel</label>
                <select
                  value={formCurso.nivel}
                  onChange={(e) => setFormCurso({ ...formCurso, nivel: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                >
                  <option value="Básico">Básico</option>
                  <option value="Intermedio">Intermedio</option>
                  <option value="Avanzado">Avanzado</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-xl bg-[#0057FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0041C4]"
              >
                {editCursoId !== null ? 'Guardar cambios' : 'Agregar curso'}
              </button>
              {editCursoId !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setEditCursoId(null);
                    setFormCurso({ rama: 'Robótica', nombre: '', nivel: 'Básico' });
                  }}
                  className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A]"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
                  <th className="px-3 py-2">Rama</th>
                  <th className="px-3 py-2">Curso</th>
                  <th className="px-3 py-2">Nivel</th>
                  <th className="px-3 py-2 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {cursos.map((c) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2.5 font-semibold text-[#0057FF]">{c.rama}</td>
                    <td className="px-3 py-2.5 font-medium text-[#0F172A]">{c.nombre}</td>
                    <td className="px-3 py-2.5 text-[#334155]">{c.nivel}</td>
                    <td className="px-3 py-2.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditCursoId(c.id);
                          setFormCurso({ rama: c.rama, nombre: c.nombre, nivel: c.nivel });
                        }}
                        className="rounded-lg border border-[#FDE68A] bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => eliminarCurso(c.id)}
                        className="rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-1 text-xs font-semibold text-[#991B1B]"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      
{seccion === 'modulos' && (
  <div className="space-y-6">
    <form
      onSubmit={agregarModulo}
      className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4"
    >
      <h3 style={{ color: '#0F172A' }} className="text-base font-semibold">
        Nuevo Módulo de Curso
      </h3>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
            Curso
          </label>

          <select
            value={formModulo.curso_id || ''}
            onChange={(e) =>
              setFormModulo({
                ...formModulo,
                curso_id: e.target.value,
              })
            }
            required
            className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
          >
            <option value="">Selecciona un curso</option>

            {cursos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
            Título del módulo *
          </label>

          <input
            type="text"
            required
            value={formModulo.titulo}
            onChange={(e) =>
              setFormModulo({
                ...formModulo,
                titulo: e.target.value,
              })
            }
            placeholder="Ej. Módulo 1: Introducción"
            className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={cursos.length === 0}
        className="rounded-xl bg-[#0057FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0041C4] disabled:opacity-50"
      >
        Agregar módulo
      </button>

      {cursos.length === 0 && (
        <p className="text-sm text-amber-600">
          Primero debes registrar un curso.
        </p>
      )}
    </form>

    <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3">
      <h3 style={{ color: '#0F172A' }} className="text-base font-semibold">
        Orden de Módulos Registrados
      </h3>

      {[...modulos]
        .sort((a, b) => a.orden - b.orden)
        .map((m) => {
          const cursoRelacionado = cursos.find(
            (c) => Number(c.id) === Number(m.curso_id)
          );

          return (
            <div
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm"
            >
              <div>
                <span className="font-bold text-[#0057FF]">
                  #{m.orden}
                </span>
                {' · '}
                <span className="font-semibold text-[#0F172A]">
                  {m.nombre}
                </span>
                <span className="text-xs text-[#475569]">
                  {' '}({cursoRelacionado?.nombre || 'Curso no encontrado'})
                </span>
              </div>

              <div className="space-x-1.5">
                <button
                  type="button"
                  onClick={() => moverModulo(m.id, 'arriba')}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A]"
                >
                  Subir
                </button>

                <button
                  type="button"
                  onClick={() => moverModulo(m.id, 'abajo')}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A]"
                >
                  Bajar
                </button>
              </div>
            </div>
          );
        })}
    </div>
  </div>
)}


      {seccion === 'grupos' && (
        <div className="space-y-6">
          <form
            onSubmit={agregarGrupo}
            className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4"
          >
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Crear Grupo y Asignar Curso, Profesor y Alumnos
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Nombre del grupo *</label>
                <input
                  type="text"
                  required
                  value={formGrupo.nombre}
                  onChange={(e) => setFormGrupo({ ...formGrupo, nombre: e.target.value })}
                  placeholder="Ej. Grupo Vespertino"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Curso</label>
                <select
                  value={formGrupo.curso}
                  onChange={(e) => setFormGrupo({ ...formGrupo, curso: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                >
                  {cursos.map((c) => (
                    <option key={c.id} value={c.nombre}>{c.nombre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Profesor</label>
                <select
                  value={formGrupo.profesor}
                  onChange={(e) => setFormGrupo({ ...formGrupo, profesor: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                >
                  <option value="">Por asignar</option>
                  {profesores.map((p) => (
                    <option key={p.id} value={p.nombre}>{p.nombre}</option>
                  ))}
                </select>
              </div>
              <div>
  <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
    Alumnos asignados
  </label>

  <select
    multiple
    value={formGrupo.alumnos}
    onChange={(e) =>
      setFormGrupo({
        ...formGrupo,
        alumnos: Array.from(
          e.target.selectedOptions,
          (option) => option.value
        ),
      })
    }
    className="w-full min-h-[120px] rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
  >
    {alumnos.map((a) => (
      <option key={a.id} value={a.nombre}>
        {a.nombre}
      </option>
    ))}
  </select>

  <p className="mt-1 text-xs text-[#64748B]">
    Puedes seleccionar varios alumnos manteniendo presionada la tecla Ctrl.
  </p>
</div>
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#0057FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0041C4]"
            >
              Guardar grupo
            </button>
          </form>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3">
            {grupos.map((g) => (
              <div
                key={g.id}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm space-y-1"
              >
                <p className="font-bold text-[#0F172A]">
                  {g.nombre} · <span className="text-[#0057FF]">{g.curso}</span>
                </p>
                <p className="text-xs text-[#334155]">Profesor: {g.profesor || 'Por asignar'}</p>
                <p className="text-xs text-[#475569]">
  Alumnos:{' '}
  {Array.isArray(g.alumnos)
    ? g.alumnos.join(', ') || 'Sin alumnos asignados'
    : g.alumnos || 'Sin alumnos asignados'}
</p>
                <button
                  type="button"
                  onClick={() => eliminarGrupo(g)}
                  className="mt-1 rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-1 text-xs font-semibold text-[#991B1B]"
                >
                  Eliminar grupo
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {seccion === 'horarios' && (
        <div className="space-y-6">
          <form
            onSubmit={agregarHorario}
            className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4"
          >
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Configurar Horario por Día y Profesor Asignado
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
              
<div>
  <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
    Grupo *
  </label>
  <select
    required
    value={formHorario.referencia}
    onChange={(e) =>
      setFormHorario({
        ...formHorario,
        referencia: e.target.value,
      })
    }
    className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
  >
    <option value="">Selecciona un grupo</option>
    {grupos.map((g) => (
      <option key={g.id} value={g.nombre}>
        {g.nombre}
      </option>
    ))}
  </select>
</div>


              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Día de la semana</label>
                <select
                  value={formHorario.dias}
                  onChange={(e) => setFormHorario({ ...formHorario, dias: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                >
                  {DIAS_SEMANA.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Profesor asignado</label>
                <select
                  value={formHorario.profesor}
                  onChange={(e) => setFormHorario({ ...formHorario, profesor: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                >
                  <option value="Por asignar">Por asignar</option>
                  {profesores.map((p) => (
                    <option key={p.id} value={p.nombre}>{p.nombre}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Horario</label>
                <input
                  type="text"
                  value={formHorario.franja}
                  onChange={(e) => setFormHorario({ ...formHorario, franja: e.target.value })}
                  placeholder="Ej. 09:00 - 11:30"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="flex flex-col justify-end">
                <button
                  type="submit"
                  className="rounded-xl bg-[#0057FF] px-4 py-2 text-sm font-bold text-white hover:bg-[#0041C4]"
                >
                  Guardar horario
                </button>
              </div>
            </div>
          </form>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
                  <th className="px-3 py-2">Grupo / Curso</th>
                  <th className="px-3 py-2">Día</th>
                  <th className="px-3 py-2">Profesor asignado</th>
                  <th className="px-3 py-2">Franja horaria</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {horarios.map((h) => (
                  <tr key={h.id}>
                    <td className="px-3 py-2.5 font-bold text-[#0F172A]">{h.referencia}</td>
                    <td className="px-3 py-2.5 font-semibold text-[#0057FF]">{h.dias}</td>
                    <td className="px-3 py-2.5 text-[#334155]">{h.profesor || 'Por asignar'}</td>
                    <td className="px-3 py-2.5 text-[#334155]">{h.franja}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => eliminarHorario(h)}
                        className="rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-1 text-xs font-semibold text-[#991B1B]"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {seccion === 'reportes' && (
        <div className="space-y-6">
          <form
            onSubmit={agregarReporte}
            className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4"
          >
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Registrar Reporte de Alumno
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Alumno</label>
                <select
                  value={formReporte.alumno}
                  onChange={(e) => setFormReporte({ ...formReporte, alumno: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                >
                  {alumnos.map((a) => (
                    <option key={a.id} value={a.nombre}>{a.nombre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Periodo</label>
                <input
                  type="text"
                  value={formReporte.periodo}
                  onChange={(e) => setFormReporte({ ...formReporte, periodo: e.target.value })}
                  placeholder="Ej. Noviembre 2026"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Evaluación</label>
                <input
                  type="text"
                  value={formReporte.calificacion}
                  onChange={(e) => setFormReporte({ ...formReporte, calificacion: e.target.value })}
                  placeholder="Ej. 95/100"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Estado</label>
                <select
                  value={formReporte.estado}
                  onChange={(e) => setFormReporte({ ...formReporte, estado: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                >
                  <option value="Pendiente">Pendiente</option>
                  <option value="Entregado">Entregado</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Observaciones</label>
              <input
                type="text"
                value={formReporte.observaciones}
                onChange={(e) => setFormReporte({ ...formReporte, observaciones: e.target.value })}
                placeholder="Avances, pendientes o recomendaciones"
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#0057FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0041C4]"
            >
              Guardar reporte
            </button>
          </form>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
                Reportes de Alumnos ({reportesFiltrados.length})
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setFiltroReporte('todos')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    filtroReporte === 'todos' ? 'bg-[#0057FF] text-white' : 'bg-[#F1F5F9] text-[#0F172A]'
                  }`}
                >
                  Todos
                </button>
                <button
                  type="button"
                  onClick={() => setFiltroReporte('pendientes')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    filtroReporte === 'pendientes' ? 'bg-[#0057FF] text-white' : 'bg-[#F1F5F9] text-[#0F172A]'
                  }`}
                >
                  Pendientes
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {reportesFiltrados.map((rep) => (
                <div
                  key={rep.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1 text-sm">
                    <p className="font-bold text-[#0F172A]">
                      {rep.alumno} · <span className="font-normal text-[#475569]">{rep.periodo || 'General'}</span>
                    </p>
                    <p className="text-xs text-[#334155]">
                      Evaluación: {rep.calificacion || '—'} · {rep.observaciones || 'Sin observaciones'}
                    </p>
                  </div>
                  <select
                    value={rep.estado}
                    onChange={(e) => cambiarEstadoReporte(rep.id, e.target.value)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      rep.estado === 'Pendiente'
                        ? 'border-[#FDE68A] bg-[#FEF3C7] text-[#92400E]'
                        : 'border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]'
                    }`}
                  >
                    <option value="Pendiente">Pendiente</option>
                    <option value="Entregado">Entregado</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {seccion === 'puntos' && (
        <div className="space-y-6">
          <form
            onSubmit={agregarRegla}
            className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4"
          >
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Nueva Regla y Valor de Puntos
            </h3>
            <p className="text-xs text-[#334155]">
              Ejemplos base: asistencia, participación, actividades, retos, proyectos destacados o ayuda a compañeros.
            </p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Regla o criterio *</label>
                <input
                  type="text"
                  required
                  value={formRegla.regla}
                  onChange={(e) => setFormRegla({ ...formRegla, regla: e.target.value })}
                  placeholder="Ej. Ayuda a compañeros o proyecto destacado"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Valor en puntos</label>
                <input
                  type="number"
                  min="0"
                  value={formRegla.puntos}
                  onChange={(e) => setFormRegla({ ...formRegla, puntos: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#0057FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0041C4]"
            >
              Guardar regla
            </button>
          </form>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-2">
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Reglas de Puntos Configuradas
            </h3>
            {reglasPuntos.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm"
              >
                <span className="font-medium text-[#0F172A]">{r.regla}</span>
                <span className="font-bold text-[#0057FF]">+{r.puntos} pts</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {seccion === 'insignias' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form
            onSubmit={guardarInsigniaCatalogo}
            className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4"
          >
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              {editInsigniaId !== null ? 'Editar Insignia del Catálogo' : 'Catálogo de Insignias y Criterios'}
            </h3>
            <p className="text-xs text-[#334155]">
              Ejemplos base: Primer Robot, Problem Solver, Innovador, Proyecto Destacado.
            </p>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Nombre de insignia *</label>
              <input
                type="text"
                required
                value={formInsigniaCat.nombre}
                onChange={(e) => setFormInsigniaCat({ ...formInsigniaCat, nombre: e.target.value })}
                placeholder="Ej. Proyecto Destacado"
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Criterio de obtención</label>
              <input
                type="text"
                value={formInsigniaCat.criterio}
                onChange={(e) => setFormInsigniaCat({ ...formInsigniaCat, criterio: e.target.value })}
                placeholder="Ej. Completa retos o presenta proyecto destacado"
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Puntos de bonificación</label>
              <input
                type="number"
                min="0"
                value={formInsigniaCat.puntos}
                onChange={(e) => setFormInsigniaCat({ ...formInsigniaCat, puntos: e.target.value })}
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#0057FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0041C4]"
            >
              {editInsigniaId !== null ? 'Guardar cambios' : 'Guardar en catálogo'}
            </button>
          </form>

          <div className="space-y-6">
            <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3">
              <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
                Insignias Registradas
              </h3>
              {catalogoInsignias.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0F172A]">{item.nombre} (+{item.puntos} pts)</p>
                    <p className="text-[#475569]">{item.criterio || 'Criterio general'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditInsigniaId(item.id);
                      setFormInsigniaCat({
                        nombre: item.nombre,
                        criterio: item.criterio,
                        puntos: item.puntos,
                      });
                    }}
                    className="rounded-lg border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-1 font-semibold text-[#92400E]"
                  >
                    Editar
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={otorgarInsigniaAlumno}
              className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3"
            >
              <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
                Otorgar Insignia a Alumno
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  value={asignarInsignia.alumno}
                  onChange={(e) => setAsignarInsignia({ ...asignarInsignia, alumno: e.target.value })}
                  className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A]"
                >
                  {alumnos.map((a) => (
                    <option key={a.id} value={a.nombre}>{a.nombre}</option>
                  ))}
                </select>
                <select
                  value={asignarInsignia.insignia}
                  onChange={(e) => setAsignarInsignia({ ...asignarInsignia, insignia: e.target.value })}
                  className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A]"
                >
                  {catalogoInsignias.map((c) => (
                    <option key={c.id} value={c.nombre}>{c.nombre}</option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white"
              >
                Asignar insignia
              </button>
            </form>
          </div>
        </div>
      )}

      {seccion === 'ranking' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
                Clasificación por Grupo / Curso / Periodo
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filtroGrupoRanking}
                  onChange={(e) => setFiltroGrupoRanking(e.target.value)}
                  className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A]"
                >
                  <option value="Todos">Todos los grupos / cursos</option>
                  {gruposRanking.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <label className="text-xs font-semibold text-[#334155]">Periodo:</label>
                <input
                  type="text"
                  value={periodoRanking}
                  onChange={(e) => setPeriodoRanking(e.target.value)}
                  onBlur={(e) => guardarConfig('periodo_ranking', e.target.value)}
                  className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A]"
                />
              </div>
            </div>

            <p className="text-xs font-semibold text-[#0057FF]">Periodo activo: {periodoRanking}</p>

            <div className="divide-y divide-[#F1F5F9]">
              {alumnosRankingFiltrados.map((alum, idx) => (
                <div key={alum.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <span className="font-bold text-[#0F172A]">#{idx + 1} · {alum.nombre}</span>
                    <span className="ml-2 text-xs text-[#475569]">{alum.grupo || 'Sin grupo'}</span>
                  </div>
                  <span className="font-bold text-[#0057FF]">{alum.puntos ?? 0} pts</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3">
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Reconocimiento (Premio Anual / Mayor Puntuación)
            </h3>
            <p className="text-xs text-[#334155]">{reconocimiento.criterio}</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={reconocimiento.titulo}
                onChange={(e) => setReconocimiento({ ...reconocimiento, titulo: e.target.value })}
                onBlur={() => guardarConfig('reconocimiento', reconocimiento)}
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A]"
              />
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs">
                Mayor puntuación actual:{' '}
                <span className="font-bold text-[#0057FF]">
                  {liderGeneral ? `${liderGeneral.nombre} (${liderGeneral.puntos ?? 0} pts)` : 'Sin registros'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {seccion === 'materiales' && (
        <div className="space-y-6">
          <form
            onSubmit={agregarMaterial}
            className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4"
          >
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Nuevo Recurso o Material para Alumnos
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <input
                type="text"
                required
                value={formMaterial.titulo}
                onChange={(e) => setFormMaterial({ ...formMaterial, titulo: e.target.value })}
                placeholder="Título del recurso *"
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
              <select
                value={formMaterial.tipo}
                onChange={(e) => setFormMaterial({ ...formMaterial, tipo: e.target.value })}
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                <option value="Documento">Documento</option>
                <option value="Video">Video</option>
                <option value="Actividad">Actividad</option>
                <option value="Recurso">Recurso</option>
              </select>
              <select
                value={formMaterial.curso}
                onChange={(e) => setFormMaterial({ ...formMaterial, curso: e.target.value })}
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                {cursos.map((c) => (
                  <option key={c.id} value={c.nombre}>{c.nombre}</option>
                ))}
              </select>
              <input
                type="text"
                value={formMaterial.recurso}
                onChange={(e) => setFormMaterial({ ...formMaterial, recurso: e.target.value })}
                placeholder="Enlace o ruta del archivo"
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#0057FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0041C4]"
            >
              Guardar material
            </button>
          </form>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-2">
            {materiales.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm"
              >
                <p className="font-bold text-[#0F172A]">
                  {m.titulo} · <span className="text-xs font-semibold text-[#0057FF]">{m.tipo}</span>
                </p>
                <p className="text-xs text-[#475569]">Curso: {m.curso} · {m.recurso || 'Sin enlace'}</p>
                <button
                  type="button"
                  onClick={() => eliminarMaterial(m)}
                  className="mt-1.5 rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-1 text-xs font-semibold text-[#991B1B]"
                >
                  Eliminar
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {seccion === 'clases-muestra' && (
        <div className="space-y-6">
          <form
            onSubmit={agregarSlot}
            className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4"
          >
            <div>
              <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
                Horarios disponibles para clase muestra
              </h3>
              <p className="text-xs text-[#64748B]">
                Los prospectos solo verán estos horarios en el enlace público, hasta que se llene el cupo.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-6">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Fecha *</label>
                <input
                  type="date"
                  required
                  value={formSlot.fecha}
                  onChange={(e) => setFormSlot({ ...formSlot, fecha: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Horario *</label>
                <input
                  type="text"
                  required
                  value={formSlot.hora}
                  onChange={(e) => setFormSlot({ ...formSlot, hora: e.target.value })}
                  placeholder="09:30 - 10:30"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Programa</label>
                <select
                  value={formSlot.programa}
                  onChange={(e) => setFormSlot({ ...formSlot, programa: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                >
                  <option value="Robótica">Robótica</option>
                  <option value="Programación">Programación</option>
                  <option value="Idiomas">Idiomas</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Profesor</label>
                <select
                  value={formSlot.profesor}
                  onChange={(e) => setFormSlot({ ...formSlot, profesor: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                >
                  <option value="Por asignar">Por asignar</option>
                  {profesores.map((p) => (
                    <option key={p.id} value={p.nombre}>{p.nombre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Cupo</label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={formSlot.cupo}
                  onChange={(e) => setFormSlot({ ...formSlot, cupo: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="flex flex-col justify-end">
                <button
                  type="submit"
                  className="rounded-xl bg-[#0057FF] px-4 py-2 text-sm font-bold text-white hover:bg-[#0041C4]"
                >
                  Publicar horario
                </button>
              </div>
            </div>
          </form>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
                  <th className="px-3 py-2">Fecha</th>
                  <th className="px-3 py-2">Horario</th>
                  <th className="px-3 py-2">Programa</th>
                  <th className="px-3 py-2">Profesor</th>
                  <th className="px-3 py-2">Reservas</th>
                  <th className="px-3 py-2">Estado</th>
                  <th className="px-3 py-2 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {slots.length === 0 && (
                  <tr>
                    <td colSpan="7" className="px-3 py-4 text-sm text-[#64748B]">
                      Aún no hay horarios publicados.
                    </td>
                  </tr>
                )}
                {slots.map((sl) => (
                  <tr key={sl.id}>
                    <td className="px-3 py-2.5 font-semibold">{sl.fecha}</td>
                    <td className="px-3 py-2.5">{sl.hora}</td>
                    <td className="px-3 py-2.5 font-semibold text-[#0057FF]">{sl.programa}</td>
                    <td className="px-3 py-2.5 text-[#334155]">{sl.profesor}</td>
                    <td className="px-3 py-2.5">
                      {reservasDe(sl.id)} / {sl.cupo}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          sl.activo ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#F1F5F9] text-[#475569]'
                        }`}
                      >
                        {sl.activo ? 'Visible' : 'Pausado'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => alternarSlot(sl)}
                        className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1 text-xs font-semibold"
                      >
                        {sl.activo ? 'Pausar' : 'Activar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => eliminarSlot(sl)}
                        className="rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-1 text-xs font-semibold text-[#991B1B]"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form
            onSubmit={agregarClaseMuestra}
            className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4"
          >
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Registrar una reserva manualmente
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <select
                required
                value={formClase.horario_id}
                onChange={(e) => setFormClase({ ...formClase, horario_id: e.target.value })}
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
              >
                <option value="">Selecciona fecha y horario *</option>
                {slots
                  .filter((sl) => sl.activo)
                  .map((sl) => (
                    <option key={sl.id} value={sl.id}>
                      {sl.fecha} · {sl.hora} · {sl.programa}
                    </option>
                  ))}
              </select>
              <input
                type="text"
                required
                value={formClase.alumno}
                onChange={(e) => setFormClase({ ...formClase, alumno: e.target.value })}
                placeholder="Nombre del alumno *"
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
              />
              <input
                type="number"
                min="3"
                max="99"
                value={formClase.edad}
                onChange={(e) => setFormClase({ ...formClase, edad: e.target.value })}
                placeholder="Edad"
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={formClase.tutor}
                onChange={(e) => setFormClase({ ...formClase, tutor: e.target.value })}
                placeholder="Nombre del tutor *"
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={formClase.telefono}
                onChange={(e) => setFormClase({ ...formClase, telefono: e.target.value })}
                placeholder="Teléfono"
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
              />
              <input
                type="email"
                value={formClase.correo}
                onChange={(e) => setFormClase({ ...formClase, correo: e.target.value })}
                placeholder="Correo electrónico"
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#0057FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0041C4]"
            >
              Guardar reserva
            </button>
          </form>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3">
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Reservas recibidas ({clasesMuestra.length})
            </h3>
            {clasesMuestra.length === 0 && (
              <p className="text-sm text-[#64748B]">Todavía no hay reservas.</p>
            )}
            {clasesMuestra.map((c) => (
              <div
                key={c.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm lg:flex-row lg:items-center"
              >
                <div className="space-y-0.5">
                  <p className="font-bold text-[#0F172A]">
                    {c.alumno} {c.edad ? `(${c.edad} años)` : ''} ·{' '}
                    <span className="text-[#0057FF]">{c.programa}</span>
                  </p>
                  <p className="text-xs text-[#334155]">
                    Tutor: {c.tutor} {c.telefono ? `· Tel: ${c.telefono}` : ''}{' '}
                    {c.correo ? `· ${c.correo}` : ''}
                  </p>
                  <p className="text-xs text-[#475569]">
                    Fecha: {c.fecha || 'Por definir'} · Horario: {c.hora || 'Por definir'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <select
                    value={c.profesor || 'Por asignar'}
                    onChange={(e) => actualizarCampoClase(c.id, 'profesor', e.target.value)}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold"
                  >
                    <option value="Por asignar">Profesor: Por asignar</option>
                    {profesores.map((p) => (
                      <option key={p.id} value={p.nombre}>{p.nombre}</option>
                    ))}
                  </select>

                  <select
                    value={c.estado || 'Pendiente'}
                    onChange={(e) => actualizarCampoClase(c.id, 'estado', e.target.value)}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold"
                  >
                    {ESTADOS_CLASE_MUESTRA.map((est) => (
                      <option key={est} value={est}>{est}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {seccion === 'calendario' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4">
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Clases Muestra Programadas
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {clasesMuestra.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm space-y-1"
                >
                  <p className="text-xs font-bold uppercase text-[#0057FF]">
                    {c.fecha || 'Sin fecha'} · {c.hora || 'Sin hora'}
                  </p>
                  <p className="font-bold text-[#0F172A]">
                    {c.alumno} ({c.programa})
                  </p>
                  <p className="text-xs text-[#334155]">
                    Profesor: {c.profesor || 'Por asignar'} · Estado: {c.estado || 'Pendiente'}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3">
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Horarios Registrados
            </h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {horarios.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs"
                >
                  <p className="font-bold text-[#0F172A]">
                    {h.referencia} · {h.dias}
                  </p>
                  <p className="text-[#475569]">
                    Profesor: {h.profesor || 'Por asignar'} · {h.franja}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3">
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Cancelaciones y reagendaciones de alumnos ({clasesAgenda.length})
            </h3>
            {clasesAgenda.length === 0 && (
              <p className="text-sm text-[#64748B]">Sin cambios registrados.</p>
            )}
            {clasesAgenda.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#0F172A]">
                    {c.alumno || 'Alumno'} · {c.referencia} · {c.fecha}
                  </p>
                  <p className="text-[#475569]">
                    {c.franja}
                    {c.estado === 'Reagendada' && c.nueva_fecha ? ` → nueva fecha: ${c.nueva_fecha} ${c.nueva_hora || ''}` : ''}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${
                    c.estado === 'Cancelada tardía'
                      ? 'bg-[#FEE2E2] text-[#991B1B]'
                      : c.estado === 'Reagendada'
                      ? 'bg-[#E0F2FE] text-[#0057FF]'
                      : 'bg-[#FEF3C7] text-[#92400E]'
                  }`}
                >
                  {c.estado}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}