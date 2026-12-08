import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { BTN, CARD, Encabezado, INPUT, LABEL, iniciales, useToast } from './ui';
import ProfAviso from './ProfAviso';
import useMiProfesor from './useMiProfesor';

const Dato = ({ label, children }) => (
  <div>
    <p className={LABEL}>{label}</p>
    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm">{children || '—'}</div>
  </div>
);

export default function ProfDatos() {
  const { cargando, correo, prof, grupos, recargar } = useMiProfesor();
  const [tel, setTel] = useState('');
  const [notificar, toast] = useToast();
  useEffect(() => { setTel(prof?.telefono || ''); }, [prof]);

  if (!prof) return <ProfAviso cargando={cargando} correo={correo} />;
  const activo = (prof.estado || 'Activo').toLowerCase() === 'activo';

  const guardar = async (e) => {
    e.preventDefault();
    const { error } = await supabase.rpc('actualizar_mi_telefono', { p_telefono: tel.trim() });
    if (error) return notificar(`No se pudo guardar: ${error.message}`);
    notificar('Teléfono actualizado.');
    recargar();
  };

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado titulo="Datos del Profesor" subtitulo="Tu información la registra Administración. Aquí solo puedes actualizar tu teléfono de contacto." />
      <div className={`${CARD} space-y-5`}>
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#0057FF] text-xl font-bold text-white">{iniciales(prof.nombre)}</div>
          <div>
            <h3 className="text-lg font-semibold">{prof.nombre}</h3>
            <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${activo ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#F1F5F9] text-[#334155]'}`}>Cuenta {activo ? 'activa' : 'inactiva'}</span>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Dato label="Nombre completo">{prof.nombre}</Dato>
          <Dato label="Especialidad / Área">{prof.especialidad}</Dato>
          <Dato label="Correo institucional">{prof.email || correo}</Dato>
          <Dato label="Grupos asignados">{grupos.length ? grupos.map((g) => g.nombre).join(', ') : 'Ninguno por ahora'}</Dato>
          <Dato label="Permisos operativos">{prof.permisos || 'Grupos y seguimiento'}</Dato>
        </div>
        <form onSubmit={guardar} className="flex flex-wrap items-end gap-3 border-t border-[#E2E8F0] pt-4">
          <div className="w-full max-w-xs">
            <label className={LABEL}>Teléfono de contacto</label>
            <input className={INPUT} value={tel} onChange={(e) => setTel(e.target.value)} placeholder="10 dígitos" />
          </div>
          <button type="submit" className={BTN}>Guardar teléfono</button>
        </form>
      </div>
    </div>
  );
}
