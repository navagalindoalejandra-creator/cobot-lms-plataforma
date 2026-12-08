import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { BTN, CARD, Encabezado, INPUT, LABEL, Vacio, useToast } from './ui';
import ProfAviso from './ProfAviso';
import useMiProfesor from './useMiProfesor';

const RUBROS = ['Práctica de laboratorio', 'Proyecto', 'Participación', 'Habilidades técnicas', 'Trabajo en equipo', 'Otro'];

export default function ProfPuntos() {
  const { cargando, correo, prof, alumnos, recargar } = useMiProfesor();
  const [reglas, setReglas] = useState([]);
  const [catalogo, setCatalogo] = useState([]);
  const [otorgadas, setOtorgadas] = useState([]);
  const [evals, setEvals] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [fp, setFp] = useState({ alumno: '', regla: '' });
  const [fi, setFi] = useState({ alumno: '', insignia: '' });
  const [fe, setFe] = useState({ alumno: '', rubro: RUBROS[0], calificacion: '', comentario: '' });
  const [reco, setReco] = useState({ titulo: 'Reconocimiento Anual al Mayor Puntaje Cobot', criterio: '' });
  const [notificar, toast] = useToast();

  const cargar = async () => {
    const [r, c, o, e, h, cfg] = await Promise.all([
      supabase.from('reglas_puntos').select('*').order('id'),
      supabase.from('catalogo_insignias').select('*').order('id'),
      supabase.from('insignias_otorgadas').select('*').order('id', { ascending: false }),
      supabase.from('evaluaciones_alumno').select('*').order('id', { ascending: false }),
      supabase.from('puntos_historial').select('*').order('id', { ascending: false }),
      supabase.from('config_app').select('valor').eq('clave', 'reconocimiento').maybeSingle(),
    ]);
    setReglas(r.data || []); setCatalogo(c.data || []); setOtorgadas(o.data || []); setEvals(e.data || []); setHistorial(h.data || []);
    if (cfg.data?.valor) setReco((p) => ({ ...p, ...cfg.data.valor }));
  };
  useEffect(() => { cargar(); }, []);

  useEffect(() => {
    if (!alumnos.length) return;
    const a = alumnos[0].nombre;
    setFp((p) => ({ ...p, alumno: p.alumno || a })); setFi((p) => ({ ...p, alumno: p.alumno || a })); setFe((p) => ({ ...p, alumno: p.alumno || a }));
  }, [alumnos]);
  useEffect(() => { if (reglas.length) setFp((p) => ({ ...p, regla: p.regla || String(reglas[0].id) })); }, [reglas]);
  useEffect(() => { if (catalogo.length) setFi((p) => ({ ...p, insignia: p.insignia || String(catalogo[0].id) })); }, [catalogo]);

  const mios = useMemo(() => new Set(alumnos.map((a) => String(a.id))), [alumnos]);
  const ranking = useMemo(() => [...alumnos].sort((a, b) => (b.puntos || 0) - (a.puntos || 0)), [alumnos]);
  const misHist = historial.filter((h) => mios.has(String(h.alumno_id))).slice(0, 6);
  const misEvals = evals.filter((h) => mios.has(String(h.alumno_id))).slice(0, 6);
  const misIns = otorgadas.filter((h) => mios.has(String(h.alumno_id))).slice(0, 6);

  const otorgarPuntos = async (e) => {
    e.preventDefault();
    const al = alumnos.find((a) => a.nombre === fp.alumno);
    const r = reglas.find((x) => String(x.id) === String(fp.regla));
    if (!al || !r) return notificar('Elige alumno y regla.', 'error');
    const { error } = await supabase.from('puntos_historial').insert([{ alumno_id: String(al.id), alumno: al.nombre, motivo: r.regla, puntos: r.puntos }]);
    if (error) return notificar(`No se pudieron asignar los puntos: ${error.message}`);
    await supabase.from('alumnos').update({ puntos: (Number(al.puntos) || 0) + r.puntos }).eq('id', al.id);
    notificar(`+${r.puntos} pts para ${al.nombre} (${r.regla}).`);
    cargar(); recargar();
  };

  const otorgarInsignia = async (e) => {
    e.preventDefault();
    const al = alumnos.find((a) => a.nombre === fi.alumno);
    const ins = catalogo.find((x) => String(x.id) === String(fi.insignia));
    if (!al || !ins) return notificar('Elige alumno e insignia.', 'error');
    if (otorgadas.some((o) => String(o.alumno_id) === String(al.id) && o.insignia === ins.nombre))
      return notificar(`${al.nombre} ya tiene la insignia "${ins.nombre}".`, 'error');
    const { error } = await supabase.from('insignias_otorgadas').insert([{ alumno_id: String(al.id), alumno: al.nombre, insignia: ins.nombre, criterio: ins.criterio || 'Logro alcanzado en clase', puntos: ins.puntos || 0 }]);
    if (error) return notificar(`No se pudo otorgar la insignia: ${error.message}`);
    await supabase.from('alumnos').update({ puntos: (Number(al.puntos) || 0) + (ins.puntos || 0) }).eq('id', al.id);
    notificar(`Insignia "${ins.nombre}" otorgada a ${al.nombre}.`);
    cargar(); recargar();
  };

  const guardarEval = async (e) => {
    e.preventDefault();
    const al = alumnos.find((a) => a.nombre === fe.alumno);
    const n = Number(fe.calificacion);
    if (!al) return notificar('Elige un alumno.', 'error');
    if (!(n >= 0 && n <= 100) || fe.calificacion === '') return notificar('La calificación debe ser un número de 0 a 100.', 'error');
    const { error } = await supabase.from('evaluaciones_alumno').insert([{ alumno_id: String(al.id), alumno: al.nombre, rubro: fe.rubro, calificacion: `${n}/100`, comentario: fe.comentario }]);
    if (error) return notificar(`No se pudo guardar la evaluación: ${error.message}`);
    notificar(`Evaluación registrada para ${al.nombre}.`);
    setFe({ ...fe, calificacion: '', comentario: '' });
    cargar();
  };

  if (!prof) return <ProfAviso cargando={cargando} correo={correo} />;
  const AlumnoSel = ({ v, on }) => (
    <select className={INPUT} value={v} onChange={(e) => on(e.target.value)}>{alumnos.map((a) => <option key={a.id}>{a.nombre}</option>)}</select>
  );
  const insSel = catalogo.find((x) => String(x.id) === String(fi.insignia));
  const regSel = reglas.find((x) => String(x.id) === String(fp.regla));

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado titulo="Puntos, Insignias y Evaluaciones" subtitulo="Premia a tus alumnos con las reglas que define Administración y registra sus valoraciones." />

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={otorgarPuntos} className={`${CARD} space-y-3`}>
          <h3 className="text-base font-semibold">Asignar puntos (según reglas)</h3>
          <div><label className={LABEL}>Alumno</label><AlumnoSel v={fp.alumno} on={(v) => setFp({ ...fp, alumno: v })} /></div>
          <div>
            <label className={LABEL}>Regla</label>
            <select className={INPUT} value={fp.regla} onChange={(e) => setFp({ ...fp, regla: e.target.value })}>{reglas.map((r) => <option key={r.id} value={r.id}>{r.regla} (+{r.puntos})</option>)}</select>
          </div>
          {regSel && <p className="text-xs text-[#475569]">Se sumarán <b>{regSel.puntos} pts</b> por “{regSel.regla}”.</p>}
          <button type="submit" className={BTN} disabled={!alumnos.length || !reglas.length}>Sumar puntos</button>
        </form>

        <form onSubmit={otorgarInsignia} className={`${CARD} space-y-3`}>
          <h3 className="text-base font-semibold">Otorgar insignia</h3>
          <div><label className={LABEL}>Alumno</label><AlumnoSel v={fi.alumno} on={(v) => setFi({ ...fi, alumno: v })} /></div>
          <div>
            <label className={LABEL}>Insignia</label>
            <select className={INPUT} value={fi.insignia} onChange={(e) => setFi({ ...fi, insignia: e.target.value })}>{catalogo.map((i) => <option key={i.id} value={i.id}>{i.nombre} (+{i.puntos})</option>)}</select>
          </div>
          {insSel && <p className="text-xs text-[#475569]">Criterio: {insSel.criterio || 'Sin criterio definido'}. Úsala solo si el alumno lo cumplió.</p>}
          <button type="submit" className={BTN} disabled={!alumnos.length || !catalogo.length}>Otorgar insignia</button>
        </form>
      </div>

      <form onSubmit={guardarEval} className={`${CARD} space-y-3`}>
        <h3 className="text-base font-semibold">Registrar evaluación o valoración</h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div><label className={LABEL}>Alumno</label><AlumnoSel v={fe.alumno} on={(v) => setFe({ ...fe, alumno: v })} /></div>
          <div><label className={LABEL}>Rubro</label><select className={INPUT} value={fe.rubro} onChange={(e) => setFe({ ...fe, rubro: e.target.value })}>{RUBROS.map((r) => <option key={r}>{r}</option>)}</select></div>
          <div><label className={LABEL}>Calificación (0-100)</label><input type="number" min="0" max="100" className={INPUT} value={fe.calificacion} onChange={(e) => setFe({ ...fe, calificacion: e.target.value })} /></div>
          <div><label className={LABEL}>Valoración breve</label><input className={INPUT} value={fe.comentario} onChange={(e) => setFe({ ...fe, comentario: e.target.value })} /></div>
        </div>
        <button type="submit" className={BTN} disabled={!alumnos.length}>Guardar evaluación</button>
      </form>

      <div className="grid gap-6 lg:grid-cols-3">
        {[['Últimos puntos', misHist.map((h) => `${h.alumno}: +${h.puntos} · ${h.motivo}`)],
          ['Insignias otorgadas', misIns.map((h) => `${h.alumno}: 🏅 ${h.insignia}`)],
          ['Evaluaciones recientes', misEvals.map((h) => `${h.alumno}: ${h.rubro} · ${h.calificacion}`)]].map(([t, l]) => (
          <div key={t} className={`${CARD} space-y-1.5`}>
            <h3 className="text-sm font-semibold">{t}</h3>
            {l.length === 0 && <Vacio>Sin registros.</Vacio>}
            {l.map((x, i) => <p key={i} className="border-b border-[#F1F5F9] pb-1.5 text-xs text-[#334155] last:border-0">{x}</p>)}
          </div>
        ))}
      </div>

      <div className={`${CARD} space-y-2`}>
        <h3 className="text-base font-semibold">Ranking de mis alumnos</h3>
        <p className="text-xs text-[#475569]">{reco.titulo}{reco.criterio ? `: ${reco.criterio}` : ''}</p>
        {ranking.length === 0 && <Vacio>Sin alumnos.</Vacio>}
        {ranking.map((a, i) => (
          <div key={a.id} className="flex items-center justify-between border-b border-[#F1F5F9] py-2 text-sm last:border-0">
            <span><b className="mr-2">{['🥇', '🥈', '🥉'][i] || `#${i + 1}`}</b>{a.nombre}</span><span className="font-bold text-[#0057FF]">{a.puntos ?? 0} pts</span>
          </div>
        ))}
      </div>
    </div>
  );
}
