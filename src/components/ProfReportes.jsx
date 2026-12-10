import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { BTN, BTN_SEC, CARD, Encabezado, INPUT, LABEL, MINI_EDIT, MINI_VER, Vacio, useToast } from './ui';
import ProfAviso from './ProfAviso';
import { descargarReportePdf } from './reportePdf';
import useMiProfesor, { grupoDeAlumno, listaPeriodos, mesActualEtiqueta } from './useMiProfesor';

const vacio = (alumno = '') => ({
  alumno, tipo: 'Mensual', periodo: mesActualEtiqueta(), modulo: '', calificacion: '',
  fortalezas: '', areasOportunidad: '', recomendaciones: '', observaciones: '',
});
const COLOR = { Pendiente: 'bg-[#FEF3C7] text-[#92400E]', Entregado: 'bg-[#E0F2FE] text-[#0057FF]', Revisado: 'bg-[#DCFCE7] text-[#166534]' };

export default function ProfReportes() {
  const { cargando, correo, prof, grupos, alumnos } = useMiProfesor();
  const [reportes, setReportes] = useState([]);
  const [asistencias, setAsistencias] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [modulos, setModulos] = useState([]);
  const [form, setForm] = useState(vacio());
  const [editId, setEditId] = useState(null);
  const [filtro, setFiltro] = useState('todos');
  const [verId, setVerId] = useState(null);
  const [notificar, toast] = useToast();
  const periodos = useMemo(listaPeriodos, []);

  const cargar = async () => {
    const [r, a, c, m] = await Promise.all([
      supabase.from('reportes_alumno').select('*').order('id', { ascending: false }),
      supabase.from('asistencias_alumno').select('*').order('fecha', { ascending: false }),
      supabase.from('cursos').select('id, nombre'),
      supabase.from('modulos').select('id, curso_id, nombre, orden').order('orden'),
    ]);
    setReportes(r.data || []); setAsistencias(a.data || []); setCursos(c.data || []); setModulos(m.data || []);
  };
  useEffect(() => { cargar(); }, []);
  useEffect(() => { if (alumnos.length && !form.alumno) setForm((f) => ({ ...f, alumno: alumnos[0].nombre })); }, [alumnos]);

  const nombres = useMemo(() => new Set(alumnos.map((a) => a.nombre)), [alumnos]);
  const misReportes = reportes.filter((r) => nombres.has(r.alumno));
  const visibles = misReportes.filter((r) => filtro === 'todos' || r.alumno === filtro);
  const periodoActual = mesActualEtiqueta();
  const pendientes = alumnos.filter((a) => !misReportes.some((r) => r.alumno === a.nombre && r.periodo === periodoActual && (r.tipo || 'Mensual') === 'Mensual'));

  const modulosDeAlumno = useMemo(() => {
    const al = alumnos.find((a) => a.nombre === form.alumno);
    if (!al) return [];
    const g = grupos.find((x) => x.nombre === grupoDeAlumno(al, grupos));
    const curso = cursos.find((c) => c.nombre === g?.curso);
    return curso ? modulos.filter((m) => Number(m.curso_id) === Number(curso.id)) : [];
  }, [form.alumno, alumnos, grupos, cursos, modulos]);

  const cancelar = () => { setEditId(null); setForm(vacio(alumnos[0]?.nombre || '')); };

  const guardar = async (e) => {
    e.preventDefault();
    const al = alumnos.find((a) => a.nombre === form.alumno);
    const n = Number(form.calificacion);
    if (!al) return notificar('Elige un alumno.', 'error');
    if (form.calificacion === '' || !(n >= 0 && n <= 100)) return notificar('La calificación debe ser un número de 0 a 100.', 'error');
    if (form.tipo === 'Por módulo' && !form.modulo) return notificar('Elige el módulo del reporte.', 'error');
    if (editId === null && misReportes.some((r) => r.alumno === al.nombre && r.tipo === form.tipo && r.periodo === form.periodo && (r.modulo || '') === (form.modulo || '')))
      return notificar('Ya existe un reporte igual para este alumno. Edítalo desde el historial.', 'error');
    const fila = {
      alumno_id: String(al.id), alumno: al.nombre, tipo: form.tipo, periodo: form.periodo,
      modulo: form.tipo === 'Por módulo' ? form.modulo : null, calificacion: `${n}/100`,
      fortalezas: form.fortalezas, areasOportunidad: form.areasOportunidad, recomendaciones: form.recomendaciones,
      observaciones: form.observaciones || 'Reporte registrado por el docente.',
    };
    const { error } = editId !== null
      ? await supabase.from('reportes_alumno').update(fila).eq('id', editId)
      : await supabase.from('reportes_alumno').insert([{ ...fila, estado: 'Entregado', profesor: prof.nombre }]);
    if (error) return notificar(`No se pudo guardar el reporte: ${error.message}`);
    notificar(editId !== null ? 'Reporte actualizado.' : `Reporte elaborado para ${al.nombre}.`);
    cancelar(); cargar();
  };

  const editar = (r) => {
    setEditId(r.id);
    setForm({
      alumno: r.alumno, tipo: r.tipo || 'Mensual', periodo: r.periodo || periodoActual, modulo: r.modulo || '',
      calificacion: String(r.calificacion || '').split('/')[0], fortalezas: r.fortalezas || '',
      areasOportunidad: r.areasOportunidad || '', recomendaciones: r.recomendaciones || '', observaciones: r.observaciones || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!prof) return <ProfAviso cargando={cargando} correo={correo} />;
  const area = (k, label) => (
    <div><label className={LABEL}>{label}</label><textarea rows="2" className={INPUT} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></div>
  );
  const histAsist = filtro === 'todos' ? [] : asistencias.filter((a) => a.alumno === filtro).slice(0, 8);

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado titulo="Reportes e Historial" subtitulo="Elabora el reporte mensual o por módulo de tus alumnos y consulta los reportes y avances anteriores." />

      <div className={`${CARD} space-y-2`}>
        <h3 className="text-base font-semibold">Pendientes de {periodoActual} ({pendientes.length})</h3>
        {pendientes.length === 0 ? <p className="text-sm text-[#166534]">¡Todos tus alumnos tienen reporte mensual este mes!</p> : (
          <div className="flex flex-wrap gap-2">
            {pendientes.map((a) => (
              <button key={a.id} type="button" onClick={() => { setEditId(null); setForm({ ...vacio(a.nombre) }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className="rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">{a.nombre} · Elaborar</button>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={guardar} className={`${CARD} space-y-4`}>
        <h3 className="text-base font-semibold">{editId !== null ? 'Editar reporte' : 'Elaborar reporte'}</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div><label className={LABEL}>Alumno *</label><select className={INPUT} value={form.alumno} disabled={editId !== null} onChange={(e) => setForm({ ...form, alumno: e.target.value, modulo: '' })}>{alumnos.map((a) => <option key={a.id}>{a.nombre}</option>)}</select></div>
          <div><label className={LABEL}>Tipo de reporte</label><select className={INPUT} value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}><option>Mensual</option><option>Por módulo</option></select></div>
          <div><label className={LABEL}>Periodo</label><select className={INPUT} value={form.periodo} onChange={(e) => setForm({ ...form, periodo: e.target.value })}>{periodos.map((p) => <option key={p}>{p}</option>)}</select></div>
          <div><label className={LABEL}>Calificación (0-100) *</label><input type="number" min="0" max="100" className={INPUT} value={form.calificacion} onChange={(e) => setForm({ ...form, calificacion: e.target.value })} /></div>
        </div>
        {form.tipo === 'Por módulo' && (
          <div className="md:max-w-sm">
            <label className={LABEL}>Módulo *</label>
            <select className={INPUT} value={form.modulo} onChange={(e) => setForm({ ...form, modulo: e.target.value })}>
              <option value="">Selecciona un módulo</option>{modulosDeAlumno.map((m) => <option key={m.id}>{m.nombre}</option>)}
            </select>
            {modulosDeAlumno.length === 0 && <p className="mt-1 text-xs text-amber-600">El curso de este alumno aún no tiene módulos registrados.</p>}
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {area('fortalezas', 'Fortalezas')}{area('areasOportunidad', 'Áreas de oportunidad')}{area('recomendaciones', 'Recomendaciones')}{area('observaciones', 'Observaciones generales')}
        </div>
        <div className="flex gap-2">
          <button type="submit" className={BTN} disabled={!alumnos.length}>{editId !== null ? 'Guardar cambios' : 'Guardar reporte'}</button>
          {editId !== null && <button type="button" className={BTN_SEC} onClick={cancelar}>Cancelar edición</button>}
        </div>
      </form>

      <div className={`${CARD} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold">Historial de reportes ({visibles.length})</h3>
          <select className={`${INPUT} !w-auto`} value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value="todos">Todos mis alumnos</option>{alumnos.map((a) => <option key={a.id}>{a.nombre}</option>)}
          </select>
        </div>
        {visibles.length === 0 && <Vacio>No hay reportes todavía.</Vacio>}
        {visibles.map((r) => (
          <div key={r.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold">{r.alumno} · {r.tipo === 'Por módulo' ? `Módulo: ${r.modulo}` : r.periodo}</p>
                <p className="text-xs text-[#475569]">{r.tipo || 'Mensual'} · {r.periodo} · Calificación: {r.calificacion || '—'}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${COLOR[r.estado] || COLOR.Entregado}`}>{r.estado}</span>
                <button type="button" className={MINI_VER} onClick={() => setVerId(verId === r.id ? null : r.id)}>{verId === r.id ? 'Ocultar' : 'Ver detalle'}</button>
                <button type="button" className={MINI_EDIT} onClick={() => editar(r)}>Editar</button>
                <button type="button" className={MINI_VER} onClick={() => descargarReportePdf(r)}>Descargar PDF</button>
              </div>
            </div>
            {verId === r.id && (
              <div className="mt-3 grid gap-2 border-t border-[#E2E8F0] pt-3 text-xs text-[#334155] md:grid-cols-2">
                <p><b>Fortalezas:</b> {r.fortalezas || '—'}</p><p><b>Áreas de oportunidad:</b> {r.areasOportunidad || '—'}</p>
                <p><b>Recomendaciones:</b> {r.recomendaciones || '—'}</p><p><b>Observaciones:</b> {r.observaciones || '—'}</p>
              </div>
            )}
          </div>
        ))}
        {histAsist.length > 0 && (
          <div className="border-t border-[#E2E8F0] pt-3">
            <h4 className="mb-1 text-sm font-semibold">Avance y asistencia anteriores de {filtro}</h4>
            {histAsist.map((a) => <p key={a.id} className="text-xs text-[#334155]">{a.fecha} · {a.estado} · avance {a.progreso ?? 0}%</p>)}
          </div>
        )}
      </div>
    </div>
  );
}
