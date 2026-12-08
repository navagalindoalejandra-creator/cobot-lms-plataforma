import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
export const mesActualEtiqueta = (d = new Date()) => `${MESES[d.getMonth()]} ${d.getFullYear()}`;
export const mesActualValor = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const listaMeses = () => {
  const y = new Date().getFullYear();
  const out = [];
  for (let a = y - 1; a <= y + 1; a++)
    MESES.forEach((m, i) => out.push({ valor: `${a}-${String(i + 1).padStart(2, '0')}`, etiqueta: `${m} ${a}` }));
  return out;
};
export const listaPeriodos = () => listaMeses().map((m) => m.etiqueta);

const sinAc = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const DOW = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6 };
export const diasNumero = (txt) => Object.keys(DOW).filter((d) => sinAc(txt).includes(d)).map((d) => DOW[d]);

/**
 * Identifica al profesor por el correo con el que inició sesión
 * (debe coincidir con el correo registrado por Administración en "Profesores").
 * Devuelve SOLO sus grupos, alumnos y horarios.
 */
export default function useMiProfesor() {
  const [estado, setEstado] = useState({
    cargando: true, correo: '', prof: null, grupos: [], alumnos: [], horarios: [],
  });

  const cargar = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser();
    const correo = (u?.user?.email || '').toLowerCase();
    const { data: lista } = await supabase.from('profesores').select('*');
    const prof = (lista || []).find((p) => (p.email || p.correo || '').toLowerCase() === correo) || null;
    if (!prof) return setEstado({ cargando: false, correo, prof: null, grupos: [], alumnos: [], horarios: [] });

    const [g, h, a] = await Promise.all([
      supabase.from('grupos_clase').select('*').order('nombre'),
      supabase.from('horarios_clase').select('*'),
      supabase.from('alumnos').select('id, nombre, grupo, nivel, asistencia, puntos, progreso, estado').order('nombre'),
    ]);
    const grupos = (g.data || []).filter((x) => x.profesor === prof.nombre);
    const nombresGrupos = grupos.map((x) => x.nombre);
    const nombresAlumnos = new Set(grupos.flatMap((x) => (Array.isArray(x.alumnos) ? x.alumnos : [])));
    const alumnos = (a.data || []).filter((x) => nombresAlumnos.has(x.nombre) || nombresGrupos.includes(x.grupo));
    const horarios = (h.data || []).filter((x) => x.profesor === prof.nombre || nombresGrupos.includes(x.referencia));
    setEstado({ cargando: false, correo, prof, grupos, alumnos, horarios });
  }, []);

  useEffect(() => { cargar(); }, [cargar]);
  return { ...estado, recargar: cargar };
}

export const grupoDeAlumno = (alumno, grupos) =>
  grupos.find((g) => (g.alumnos || []).includes(alumno.nombre))?.nombre || alumno.grupo || 'Sin grupo';
