import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { CARD, Encabezado, INPUT, LABEL, Vacio, useToast } from './ui';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const construirPeriodos = () => {
  const y = new Date().getFullYear();
  const lista = [];
  for (let a = y - 1; a <= y + 1; a++) {
    MESES.forEach((m) => lista.push(`${m} ${a}`));
    lista.push(`Anual ${a}`);
  }
  return lista;
};

export default function AdminRanking() {
  const [alumnos, setAlumnos] = useState([]);
  const [periodo, setPeriodo] = useState('');
  const [grupo, setGrupo] = useState('Todos');
  const [reconocimiento, setReconocimiento] = useState({
    titulo: 'Reconocimiento Anual al Mayor Puntaje Cobot',
    criterio: 'Otorgado al alumno con mayor puntuación acumulada según las reglas de Cobot.',
  });
  const [notificar, toast] = useToast();
  const periodos = useMemo(construirPeriodos, []);

  useEffect(() => {
    (async () => {
      const [a, c] = await Promise.all([
        supabase.from('alumnos').select('id, nombre, grupo, puntos').order('puntos', { ascending: false }),
        supabase.from('config_app').select('*'),
      ]);
      setAlumnos(a.data || []);
      (c.data || []).forEach((x) => {
        if (x.clave === 'periodo_ranking' && typeof x.valor === 'string') setPeriodo(x.valor);
        if (x.clave === 'reconocimiento' && x.valor) setReconocimiento((p) => ({ ...p, ...x.valor }));
      });
    })();
  }, []);

  const guardarConfig = async (clave, valor, msg) => {
    const { error } = await supabase.from('config_app').upsert({ clave, valor });
    notificar(error ? `No se pudo guardar: ${error.message}` : msg);
  };

  const grupos = useMemo(() => [...new Set(alumnos.map((a) => a.grupo).filter((g) => g && g !== 'General'))].sort(), [alumnos]);
  const lista = useMemo(
    () => alumnos.filter((a) => grupo === 'Todos' || a.grupo === grupo).sort((x, y) => (y.puntos || 0) - (x.puntos || 0)),
    [alumnos, grupo]
  );
  const lider = alumnos.length ? [...alumnos].sort((x, y) => (y.puntos || 0) - (x.puntos || 0))[0] : null;
  const medalla = (i) => ['🥇', '🥈', '🥉'][i] || `#${i + 1}`;

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado
        titulo="Ranking"
        subtitulo="Clasificación por puntos. El periodo que elijas aquí es el que verán los alumnos en su ranking."
      />

      <div className={`${CARD} space-y-4`}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className={LABEL}>Periodo del ranking (visible para alumnos)</label>
            <select
              className={INPUT}
              value={periodo}
              onChange={(e) => { setPeriodo(e.target.value); guardarConfig('periodo_ranking', e.target.value, 'Periodo actualizado.'); }}
            >
              {!periodo && <option value="">Selecciona un periodo</option>}
              {periodo && !periodos.includes(periodo) && <option value={periodo}>{periodo}</option>}
              {periodos.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL}>Filtrar por grupo</label>
            <select className={INPUT} value={grupo} onChange={(e) => setGrupo(e.target.value)}>
              <option value="Todos">Todos los grupos</option>
              {grupos.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
        </div>

        {lista.length === 0 ? (
          <Vacio>No hay alumnos para este filtro.</Vacio>
        ) : (
          <div className="divide-y divide-[#F1F5F9]">
            {lista.map((a, i) => (
              <div key={a.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <span className="mr-2 inline-block w-8 font-bold">{medalla(i)}</span>
                  <span className="font-semibold">{a.nombre}</span>
                  <span className="ml-2 text-xs text-[#475569]">{a.grupo || 'Sin grupo'}</span>
                </div>
                <span className="font-bold text-[#0057FF]">{a.puntos ?? 0} pts</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={`${CARD} space-y-3`}>
        <h3 className="text-base font-semibold">Reconocimiento (premio anual / mayor puntuación)</h3>
        <p className="text-xs text-[#334155]">{reconocimiento.criterio}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            className={INPUT}
            value={reconocimiento.titulo}
            onChange={(e) => setReconocimiento({ ...reconocimiento, titulo: e.target.value })}
            onBlur={() => guardarConfig('reconocimiento', reconocimiento, 'Reconocimiento guardado.')}
          />
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm">
            Mayor puntuación actual:{' '}
            <span className="font-bold text-[#0057FF]">{lider ? `${lider.nombre} (${lider.puntos ?? 0} pts)` : 'Sin registros'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
