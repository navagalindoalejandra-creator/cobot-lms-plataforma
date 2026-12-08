// Catálogo oficial de Cobot Academy (volante "Programas de Formación").
export const RAMAS = [
  { nombre: 'Tecnología & IA', horas: 2, cursos: ['Robótica', 'Programación', 'Minecraft', 'Inteligencia Artificial'] },
  { nombre: 'Idiomas', horas: 3, cursos: ['Inglés', 'Francés', 'Japonés'] },
  { nombre: 'Diseño Digital', horas: 2, cursos: ['Canva', 'Diseño con IA', 'Adobe'] },
  { nombre: 'Pensamiento Estratégico', horas: 2, cursos: ['Matemáticas', 'LectuBot'] },
];
export const NOMBRES_RAMAS = RAMAS.map((r) => r.nombre);

export const NIVELES = ['Spark', 'Builder', 'Master'];
export const NIVELES_CURSO = [...NIVELES, 'Todos los niveles'];

// Edades por rama y nivel (según el volante)
export const EDADES = {
  'Tecnología & IA': { Spark: '5-8 años', Builder: '8-12 años', Master: '12+ años' },
  Idiomas: { Spark: '5-8 años', Builder: '9-14 años', Master: '15+ años' },
  'Diseño Digital': { Spark: '8-10 años', Builder: '11-15 años', Master: '16+ años' },
  'Pensamiento Estratégico': { Spark: '5-7 años', Builder: '8-11 años', Master: '12+ años' },
};

// Mensualidad por rama y nivel
export const PRECIOS = {
  'Tecnología & IA': { Spark: 1350, Builder: 1450, Master: 1600 },
  Idiomas: { Spark: 1400, Builder: 1500, Master: 1650 },
  'Diseño Digital': { Spark: 1300, Builder: 1400, Master: 1600 },
  'Pensamiento Estratégico': { Spark: 1200, Builder: 1300, Master: 1450 },
};

export const PAQUETES = {
  'Paquete Futuro (Tecnología + Idioma)': { Spark: 2600, Builder: 2850, Master: 3100 },
  'Paquete Élite (2 ramas a elegir)': { Spark: 2550, Builder: 2800, Master: 3050 },
  'Paquete Global (2 idiomas)': { Spark: 2650, Builder: 2850, Master: 3100 },
};

export const INSCRIPCION = 1100; // incluye evaluación diagnóstica, kit de bienvenida, material inicial y proceso de integración
export const MODALIDAD_PERSONALIZADA = 700; // costo adicional
