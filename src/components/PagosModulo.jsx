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

export default function PagosModulo({ rol = 'Administración' }) {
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
      const { data } = await supabase
        .from('alumnos')
        .select('id, nombre, grupo')
        .order('nombre', { ascending: true });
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

  const totalPagado = pagos
    .filter((p) => p.estado === 'Pagado')
    .reduce((acc, p) => acc + (Number(p.monto) || 0), 0);

  return (
    <div style={{ color: '#0F172A' }} className="space-y-6 text-[#0F172A]">
      <div className="rounded-3xl border border-[#BAE6FD] bg-white p-6 shadow-md shadow-[#0057FF]/5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#E0F2FE] px-3.5 py-1 text-xs font-extrabold text-[#0057FF]">
            <span className="h-2 w-2 rounded-full bg-[#0057FF]" />
            {rol} · Cobot Academy
          </span>
          <span className="rounded-full border border-[#BAE6FD] bg-[#F0F9FF] px-3 py-1 text-xs font-bold text-[#0057FF]">
            Total validado: ${totalPagado.toLocaleString('es-MX')} MXN
          </span>
        </div>

        <h2 style={{ color: '#0F172A' }} className="mt-3 text-2xl font-black tracking-tight text-[#0F172A]">
          Pagos · Transferencia, Efectivo y Tarjeta
        </h2>
        <p className="mt-1 text-sm font-medium text-[#334155]">
          {rol === 'Administración'
            ? 'Registra, consulta y valida pagos realizados por transferencia, efectivo o tarjeta.'
            : 'Registra o consulta pagos para papás/tutores y alumnos mediante transferencia, efectivo o tarjeta.'}
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] p-3.5 text-xs">
            <p className="font-extrabold text-[#0057FF]">Transferencia</p>
            <p className="mt-0.5 text-[#334155]">SPEI / Cuenta Cobot Academy · Clave o folio</p>
          </div>
          <div className="rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] p-3.5 text-xs">
            <p className="font-extrabold text-[#0057FF]">Efectivo</p>
            <p className="mt-0.5 text-[#334155]">Pago directo en recepción / caja de Cobot</p>
          </div>
          <div className="rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] p-3.5 text-xs">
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

      <form
        onSubmit={registrarPago}
        className="rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-sm space-y-4"
      >
        <h3 style={{ color: '#0F172A' }} className="text-lg font-bold text-[#0F172A]">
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
              </select>
            </div>
          )}
        </div>

        <button
          type="submit"
          className="rounded-xl bg-[#0057FF] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0041C4]"
        >
          Guardar pago ({formPago.metodo})
        </button>
      </form>

      <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-sm space-y-3">
        <h3 style={{ color: '#0F172A' }} className="text-base font-bold text-[#0F172A]">
          Historial de Pagos ({pagos.length})
        </h3>
        {pagos.map((p) => (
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
                <option value="Reportado por tutor">Reportado por tutor</option>
              </select>
            ) : (
              <span className="rounded-full bg-[#E0F2FE] px-3 py-1 text-xs font-bold text-[#0057FF]">
                {p.estado}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}