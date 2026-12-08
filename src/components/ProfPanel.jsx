import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { CARD, Encabezado, Vacio, iniciales } from './ui';
import ProfAviso from './ProfAviso';
import useMiProfesor, { diasNumero, grupoDeAlumno, mesActualEtiqueta } from './useMiProfesor';

const Barra = ({ valor, color = '#0057FF' }) => {
  const v = Math.max(0, Math.min(100, Number(valor) || 0));
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-20 rounded-full bg-[#E5E9F2]"><div className="h-2 rounded-full" style={{ width: `${v}%`, background: color }} /></div>
      <span className="text-xs font-semibold text-[#334155]">{v}%</span>
    </div>
  );
};

export default function ProfPanel() {
  const { cargando, correo, prof, grupos, alumnos, horarios } = useMiProfesor();
  const [reportes, setReportes] = useState([]);
  const [muestras, setMuestras] = useState([]);
  const [planeaciones, setPlaneaciones] = useState([]);

  useEffect(() => {
    (async () => {
      const [r, m, p] = await Promise.all([
        supabase.from('reportes_alumno').select('alumno, periodo'),
        supabase.from('clases_muestra').select('profesor, fecha, estado'),
        supabase.from('planeaciones').select('profesor'),
      ]);
      setReportes(r.data || []);
      setMuestras(m.data || []);
      setPlaneaciones(p.data || []);
    })();
  }, []);

  const periodo = mesActualEtiqueta();
  const hoy = new Date();

  const stats = useMemo(() => {
    if (!prof) return null;
    let clases = 0;
    const dias = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate();
    horarios.forEach((h) => {
      const d = diasNumero(h.dias);
      for (let i = 1; i <= dias; i++) if (d.includes(new Date(hoy.getFullYear(), hoy.getMonth(), i).getDay())) clases++;
    });
    const mesIso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
    const mias = muestras.filter((c) => c.profesor === prof.nombre && (c.fecha || '').startsWith(mesIso) && c.estado !== 'Cancelada').length;
    const conReporte = new Set(reportes.filter((r) => r.periodo === periodo).map((r) => r.alumno));
    return {
      clases, mias,
      pendientes: alumnos.filter((a) => !conReporte.has(a.nombre)).length,
      conReporte,
      planeaciones: planeaciones.filter((p) => p.profesor === prof.nombre).length,
    };
  }, [prof, horarios, muestras, reportes, alumnos, planeaciones]);

  if (!prof) return <ProfAviso cargando={cargando} correo={correo} />;

  const tarjetas = [
    ['Grupos asignados', grupos.length, '#0057FF'],
    ['Alumnos en mis grupos', alumnos.length, '#16A34A'],
    [`Clases programadas · ${periodo}`, stats.clases, '#0EA5E9'],
    [`Reportes pendientes · ${periodo}`, stats.pendientes, '#D97706'],
  ];

  return (
    <div className="space-y-6 text-[#0F172A]">
      <Encabezado titulo={`Hola, ${prof.nombre}`} subtitulo="Vista rápida de tus alumnos, su progreso y los reportes que faltan por entregar." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tarjetas.map(([t, v, c]) => (
          <div key={t} className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm" style={{ borderLeft: `4px solid ${c}` }}>
            <p className="text-xs font-medium text-[#475569]">{t}</p>
            <p className="text-3xl font-bold">{v}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-[#64748B]">Clases muestra asignadas este mes: {stats.mias} · Planeaciones registradas: {stats.planeaciones}</p>

      <div className={`${CARD} overflow-x-auto`}>
        <h3 className="mb-3 text-base font-semibold">Seguimiento de mis alumnos</h3>
        {alumnos.length === 0 ? <Vacio>Todavía no tienes alumnos en tus grupos.</Vacio> : (
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
              <th className="px-3 py-2">Alumno</th><th className="px-3 py-2">Grupo</th><th className="px-3 py-2">Nivel</th>
              <th className="px-3 py-2">Asistencia</th><th className="px-3 py-2">Puntos</th><th className="px-3 py-2">Progreso</th><th className="px-3 py-2">Reporte {periodo}</th>
            </tr></thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {alumnos.map((a) => (
                <tr key={a.id}>
                  <td className="px-3 py-3"><div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EAF1FF] text-xs font-bold text-[#0057FF]">{iniciales(a.nombre)}</span><b>{a.nombre}</b></div></td>
                  <td className="px-3 py-3 text-xs">{grupoDeAlumno(a, grupos)}</td>
                  <td className="px-3 py-3 text-xs">{a.nivel || '—'}</td>
                  <td className="px-3 py-3"><Barra valor={a.asistencia} color="#16A34A" /></td>
                  <td className="px-3 py-3"><span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-bold text-[#92400E]">{a.puntos ?? 0} pts</span></td>
                  <td className="px-3 py-3"><Barra valor={a.progreso} /></td>
                  <td className="px-3 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${stats.conReporte.has(a.nombre) ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#FEF3C7] text-[#92400E]'}`}>
                      {stats.conReporte.has(a.nombre) ? 'Entregado' : 'Pendiente'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
