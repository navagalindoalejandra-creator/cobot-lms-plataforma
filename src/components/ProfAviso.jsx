import { CARD } from './ui';

export default function ProfAviso({ cargando, correo }) {
  if (cargando) return <p className="text-sm text-[#64748B]">Cargando tu información…</p>;
  return (
    <div className={`${CARD} space-y-2 border-amber-300 bg-amber-50`}>
      <h3 className="text-base font-semibold text-amber-800">Tu cuenta aún no está ligada a un profesor</h3>
      <p className="text-sm text-amber-800">
        Tu correo ({correo || 'sin correo'}) no aparece en la lista de Profesores. Pide a Administración que te registre
        en <b>Profesores</b> con exactamente ese correo y te asigne grupos.
      </p>
    </div>
  );
}
