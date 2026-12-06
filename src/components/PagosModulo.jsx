import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

const PAGOS_KEY = 'cobot_lms_pagos_v1';

const leerLista = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const guardarLista = (key, val) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Sin acción si localStorage no está disponible
  }
};

export default function PagosModulo({ rol = 'Administración', alumnoId = null }) {
  const [alumnos, setAlumnos] = useState([]);
  const [pagos, setPagos] = useState(() =>
    leerLista(PAGOS_KEY, [
      {
        id: 1,
        alumno: 'Alejandra Nava Galindo',
        tutor: 'Tutor registrado',
        concepto: 'Mensualidad Robótica',
        monto: 850,
        metodo: 'Transferencia',
        referencia: 'TRF-2026-001',
        fecha: '2026-11-05',
        estado: 'Pagado',
      },
    ])
  );
  const [aviso, setAviso] = useState(null);
  const [formPago, setFormPago] = useState({
    alumno: 'Alejandra Nava Galindo',
    tutor: '',
    concepto: 'Mensualidad / Colegiatura',
    monto: '',
    metodo: 'Transferencia',
    referencia: '',
    fecha: new Date().toISOString().slice(0, 10),
    estado: rol === 'Administración' ? 'Pagado' : 'Pendiente de validación',
  });

  useEffect(() => {
    const cargarAlumnos = async () => {
      let consulta = supabase
        .from('alumnos')
        .select('id, nombre, grupo')
        .order('nombre', { ascending: true });
      if (rol === 'Alumno') consulta = consulta.eq('id', alumnoId ?? -1);
      const { data } = await consulta;
      const lista = data || [];
      setAlumnos(lista);
      if (lista.length > 0) {
        setFormPago((prev) => ({ ...prev, alumno: prev.alumno || lista[0].nombre }));
      }
    };
    cargarAlumnos();
  }, []);

  const notificar = (msg) => {
    setAviso(msg);
    setTimeout(() => setAviso(null), 3200);
  };

  const registrarPago = (e) => {
    e.preventDefault();
    if (!formPago.alumno.trim() || !formPago.monto) return;

    const nuevo = {
      id: Date.now(),
      alumno: formPago.alumno.trim(),
      tutor: formPago.tutor.trim() || (rol === 'Alumno' ? 'Padre / Tutor' : 'Administración'),
      concepto: formPago.concepto.trim() || 'Colegiatura',
      monto: Number(formPago.monto) || 0,
      metodo: formPago.metodo,
      referencia:
        formPago.referencia.trim() ||
        (formPago.metodo === 'Efectivo' ? 'CAJA-COBOT' : `REF-${Date.now().toString().slice(-5)}`),
      fecha: formPago.fecha,
      estado: rol === 'Administración' ? formPago.estado : 'Reportado por tutor',
    };

    const actualizada = [nuevo, ...pagos];
    setPagos(actualizada);
    guardarLista(PAGOS_KEY, actualizada);
    setFormPago((prev) => ({ ...prev, monto: '', referencia: '', tutor: '' }));
    notificar(`Pago por ${nuevo.metodo} registrado.`);
  };

  const cambiarEstadoPago = (id, nuevoEstado) => {
    const actualizada = pagos.map((p) => (p.id === id ? { ...p, estado: nuevoEstado } : p));
    setPagos(actualizada);
    guardarLista(PAGOS_KEY, actualizada);
    notificar(`Estado del pago actualizado a "${nuevoEstado}".`);
  };

  const miNombre = rol === 'Alumno' ? (alumnos[0]?.nombre || '') : null;
  const pagosVisibles =
    rol === 'Alumno'
      ? pagos.filter((p) => (p.alumno || '').toLowerCase() === miNombre.toLowerCase())
      : pagos;

  const totalPagado = pagosVisibles
    .filter((p) => p.estado === 'Pagado')
    .reduce((acc, p) => acc + (Number(p.monto) || 0), 0);

  return (
    <div style={{ color: '#0F172A' }} className="space-y-6 text-[#0F172A]">
      <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 ">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="rounded-full border border-[#E5E9F2] bg-[#F0F9FF] px-3 py-1 text-xs font-bold text-[#0057FF]">
            Total validado: ${totalPagado.toLocaleString('es-MX')} MXN
          </span>
        </div>

        <h2 style={{ color: '#0F172A' }} className="mt-3 text-xl font-semibold text-[#0F172A]">
          Pagos · Transferencia, Efectivo y Tarjeta
        </h2>
        <p className="mt-1 text-sm font-medium text-[#334155]">
          {rol === 'Administración'
            ? 'Registra, consulta y valida pagos realizados por transferencia, efectivo o tarjeta.'
            : 'Consulta el historial de pagos, el comprobante o folio y el estado de cada pago (al corriente, pendiente o atrasado).'}
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E5E9F2] bg-[#F0F9FF] p-3.5 text-xs">
            <p className="font-extrabold text-[#0057FF]">Transferencia</p>
            <p className="mt-0.5 text-[#334155]">SPEI / Cuenta Cobot Academy · Clave o folio</p>
          </div>
          <div className="rounded-xl border border-[#E5E9F2] bg-[#F0F9FF] p-3.5 text-xs">
            <p className="font-extrabold text-[#0057FF]">Efectivo</p>
            <p className="mt-0.5 text-[#334155]">Pago directo en recepción / caja de Cobot</p>
          </div>
          <div className="rounded-xl border border-[#E5E9F2] bg-[#F0F9FF] p-3.5 text-xs">
            <p className="font-extrabold text-[#0057FF]">Tarjeta</p>
            <p className="mt-0.5 text-[#334155]">Débito o crédito · Comprobante o autorización</p>
          </div>
        </div>
      </div>

      {aviso && (
        <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm font-bold text-[#166534]">
          {aviso}
        </div>
      )}

      {rol === 'Administración' && (
      <form
        onSubmit={registrarPago}
        className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4"
      >
        <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
          Registrar Pago
        </h3>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F172A]">Alumno *</label>
            {alumnos.length > 0 ? (
              <select
                value={formPago.alumno}
                onChange={(e) => setFormPago({ ...formPago, alumno: e.target.value })}
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                {alumnos.map((a) => (
                  <option key={a.id} value={a.nombre}>
                    {a.nombre}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                value={formPago.alumno}
                onChange={(e) => setFormPago({ ...formPago, alumno: e.target.value })}
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F172A]">Papá / Tutor</label>
            <input
              type="text"
              value={formPago.tutor}
              onChange={(e) => setFormPago({ ...formPago, tutor: e.target.value })}
              placeholder="Nombre del padre o tutor"
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F172A]">Método de pago</label>
            <select
              value={formPago.metodo}
              onChange={(e) => setFormPago({ ...formPago, metodo: e.target.value })}
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-semibold text-[#0F172A]"
            >
              <option value="Transferencia">Transferencia</option>
              <option value="Efectivo">Efectivo</option>
              <option value="Tarjeta">Tarjeta</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F172A]">Monto (MXN) *</label>
            <input
              type="number"
              min="1"
              step="0.01"
              required
              value={formPago.monto}
              onChange={(e) => setFormPago({ ...formPago, monto: e.target.value })}
              placeholder="Ej. 850"
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F172A]">Concepto</label>
            <input
              type="text"
              value={formPago.concepto}
              onChange={(e) => setFormPago({ ...formPago, concepto: e.target.value })}
              placeholder="Mensualidad, kit, inscripción..."
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F172A]">
              Folio / Referencia / Últimos 4 dígitos
            </label>
            <input
              type="text"
              value={formPago.referencia}
              onChange={(e) => setFormPago({ ...formPago, referencia: e.target.value })}
              placeholder="Opcional si es efectivo"
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F172A]">Fecha</label>
            <input
              type="date"
              value={formPago.fecha}
              onChange={(e) => setFormPago({ ...formPago, fecha: e.target.value })}
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
            />
          </div>

          {rol === 'Administración' && (
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0F172A]">Estado</label>
              <select
                value={formPago.estado}
                onChange={(e) => setFormPago({ ...formPago, estado: e.target.value })}
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                <option value="Pagado">Pagado</option>
                <option value="Pendiente">Pendiente</option>
<option value="Atrasado">Atrasado</option>
              </select>
            </div>
          )}
        </div>

        <button
          type="submit"
          className="rounded-xl bg-[#0057FF] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0041C4]"
        >
          Guardar pago ({formPago.metodo})
        </button>
      </form>
      )}

      <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3">
        <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
          Historial de Pagos ({pagosVisibles.length})
        </h3>
        {pagosVisibles.map((p) => (
          <div
            key={p.id}
            className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs sm:flex-row sm:items-center"
          >
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-[#0F172A]">
                {p.alumno} · <span className="text-[#0057FF]">${Number(p.monto).toLocaleString('es-MX')} MXN</span>
              </p>
              <p className="text-[#334155]">
                Método: <span className="font-bold text-[#0F172A]">{p.metodo}</span> · Concepto:{' '}
                {p.concepto} · Tutor: {p.tutor}
              </p>
              <p className="text-[#475569]">
                Fecha: {p.fecha} · Referencia: {p.referencia}
              </p>
            </div>

            {rol === 'Administración' ? (
              <select
                value={p.estado}
                onChange={(e) => cambiarEstadoPago(p.id, e.target.value)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-bold text-[#0F172A]"
              >
                <option value="Pagado">Pagado</option>
                <option value="Pendiente">Pendiente</option>
<option value="Atrasado">Atrasado</option>
                
              </select>
            ) : (
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  p.estado === 'Pagado'
                    ? 'bg-[#DCFCE7] text-[#166534]'
                    : p.estado === 'Atrasado'
                      ? 'bg-[#FEE2E2] text-[#991B1B]'
                      : 'bg-[#FEF3C7] text-[#92400E]'
                }`}
              >
                {p.estado}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}