export const COURSE_CATEGORIES = [
  "Programación",
  "Datos",
  "Cloud",
  "IA",
  "Diseño",
  "Productividad",
] as const;

export type CourseCategory = (typeof COURSE_CATEGORIES)[number];
export type ReviewStatus = "Completado" | "En curso" | "Abandonado";
export type CourseAccent = "violet" | "blue" | "cyan" | "amber";

export interface RatingDistribution {
  stars: number;
  percentage: number;
}

export interface CourseMetrics {
  content: number;
  updated: number;
  value: number;
}

export interface Course {
  id: string;
  title: string;
  platform: string;
  instructor: string;
  category: CourseCategory;
  level: "Principiante" | "Intermedio" | "Avanzado";
  price: "Gratis" | "De pago";
  practical: boolean;
  duration: string;
  verdict: string;
  rating: number;
  reviewCount: number;
  distribution: RatingDistribution[];
  metrics: CourseMetrics;
  url: string;
  monogram: string;
  accent: CourseAccent;
  isExample?: boolean;
  ownerPros?: string;
  ownerCons?: string;
  ownerStatus?: ReviewStatus;
}

export interface Review {
  id: string;
  courseId: string;
  author: string;
  date: string;
  timestamp: number;
  rating: number;
  status: ReviewStatus;
  pros: string;
  cons: string;
  comment: string;
  helpful: number;
  isOwn?: boolean;
}

export interface NewReviewInput {
  courseId?: string;
  courseName: string;
  platform: string;
  instructor: string;
  category: CourseCategory;
  courseUrl?: string;
  rating: number;
  status: ReviewStatus;
  pros: string;
  cons: string;
  comment: string;
  anonymous: boolean;
  author?: string;
}

export const RATING_LEVELS = [5, 4, 3, 2, 1] as const;

export const INITIAL_COURSES: Course[] = [
  {
    id: "react-basics-meta",
    title: "React Basics",
    platform: "Coursera",
    instructor: "Meta",
    category: "Programación",
    level: "Intermedio",
    price: "De pago",
    practical: true,
    duration: "26 horas",
    verdict: "Una base sólida y muy práctica; conviene llegar con JavaScript.",
    rating: 4.8,
    reviewCount: 1284,
    distribution: [
      { stars: 5, percentage: 76 },
      { stars: 4, percentage: 17 },
      { stars: 3, percentage: 5 },
      { stars: 2, percentage: 1 },
      { stars: 1, percentage: 1 },
    ],
    metrics: { content: 4.9, updated: 4.5, value: 4.7 },
    url: "https://www.coursera.org/learn/react-basics",
    monogram: "Re",
    accent: "cyan",
  },
  {
    id: "python-data-science",
    title: "Python para Data Science y Machine Learning",
    platform: "Udemy",
    instructor: "José Portilla",
    category: "Datos",
    level: "Intermedio",
    price: "De pago",
    practical: true,
    duration: "25 horas",
    verdict: "Muchísimo contenido y buenos ejercicios; algunas librerías piden repaso.",
    rating: 4.7,
    reviewCount: 893,
    distribution: [
      { stars: 5, percentage: 70 },
      { stars: 4, percentage: 22 },
      { stars: 3, percentage: 6 },
      { stars: 2, percentage: 1 },
      { stars: 1, percentage: 1 },
    ],
    metrics: { content: 4.8, updated: 4.3, value: 4.8 },
    url: "https://www.udemy.com/course/python-for-data-science-and-machine-learning-bootcamp/",
    monogram: "Py",
    accent: "blue",
  },
  {
    id: "sql-data-science",
    title: "SQL for Data Science",
    platform: "Coursera",
    instructor: "UC Davis",
    category: "Datos",
    level: "Principiante",
    price: "De pago",
    practical: true,
    duration: "14 horas",
    verdict: "Explica SQL sin dar nada por sabido, aunque el ritmo final es exigente.",
    rating: 4.6,
    reviewCount: 642,
    distribution: [
      { stars: 5, percentage: 64 },
      { stars: 4, percentage: 26 },
      { stars: 3, percentage: 7 },
      { stars: 2, percentage: 2 },
      { stars: 1, percentage: 1 },
    ],
    metrics: { content: 4.6, updated: 4.4, value: 4.7 },
    url: "https://www.coursera.org/learn/sql-for-data-science",
    monogram: "SQ",
    accent: "violet",
  },
  {
    id: "prompt-engineering-chatgpt",
    title: "Prompt Engineering para ChatGPT",
    platform: "Coursera",
    instructor: "Vanderbilt University",
    category: "IA",
    level: "Principiante",
    price: "De pago",
    practical: true,
    duration: "18 horas",
    verdict: "Buen sistema para escribir prompts; algunos ejemplos ya se sienten simples.",
    rating: 4.5,
    reviewCount: 419,
    distribution: [
      { stars: 5, percentage: 60 },
      { stars: 4, percentage: 27 },
      { stars: 3, percentage: 9 },
      { stars: 2, percentage: 3 },
      { stars: 1, percentage: 1 },
    ],
    metrics: { content: 4.5, updated: 4.1, value: 4.6 },
    url: "https://www.coursera.org/learn/prompt-engineering",
    monogram: "AI",
    accent: "violet",
  },
  {
    id: "oracle-cloud-foundations",
    title: "Oracle Cloud Infrastructure Foundations",
    platform: "Oracle University",
    instructor: "Oracle University",
    category: "Cloud",
    level: "Principiante",
    price: "Gratis",
    practical: false,
    duration: "12 horas",
    verdict: "Ideal para preparar la certificación, con teoría clara y pocos laboratorios.",
    rating: 4.4,
    reviewCount: 287,
    distribution: [
      { stars: 5, percentage: 55 },
      { stars: 4, percentage: 30 },
      { stars: 3, percentage: 10 },
      { stars: 2, percentage: 3 },
      { stars: 1, percentage: 2 },
    ],
    metrics: { content: 4.4, updated: 4.2, value: 4.9 },
    url: "https://mylearn.oracle.com/",
    monogram: "OC",
    accent: "amber",
  },
  {
    id: "unity-junior-programmer",
    title: "Junior Programmer: Unity",
    platform: "Unity Learn",
    instructor: "Unity Technologies",
    category: "Programación",
    level: "Intermedio",
    price: "Gratis",
    practical: true,
    duration: "30 horas",
    verdict: "Aprendes construyendo; se agradece tener nociones básicas de C#.",
    rating: 4.7,
    reviewCount: 356,
    distribution: [
      { stars: 5, percentage: 71 },
      { stars: 4, percentage: 21 },
      { stars: 3, percentage: 6 },
      { stars: 2, percentage: 1 },
      { stars: 1, percentage: 1 },
    ],
    metrics: { content: 4.8, updated: 4.4, value: 4.9 },
    url: "https://learn.unity.com/pathway/junior-programmer",
    monogram: "Un",
    accent: "blue",
  },
  {
    id: "figma-ui-ux-essentials",
    title: "Figma UI UX Design Essentials",
    platform: "Udemy",
    instructor: "Daniel Scott",
    category: "Diseño",
    level: "Principiante",
    price: "De pago",
    practical: true,
    duration: "12 horas",
    verdict: "Proyectos atractivos y explicaciones amenas; el tramo UX es más introductorio.",
    rating: 4.6,
    reviewCount: 508,
    distribution: [
      { stars: 5, percentage: 66 },
      { stars: 4, percentage: 24 },
      { stars: 3, percentage: 7 },
      { stars: 2, percentage: 2 },
      { stars: 1, percentage: 1 },
    ],
    metrics: { content: 4.7, updated: 4.5, value: 4.6 },
    url: "https://www.udemy.com/course/figma-ui-ux-design-essentials/",
    monogram: "Fi",
    accent: "violet",
  },
  {
    id: "notion-productividad",
    title: "Notion: Organiza tu Vida y Trabajo",
    platform: "YouTube",
    instructor: "Better Creating",
    category: "Productividad",
    level: "Principiante",
    price: "Gratis",
    practical: true,
    duration: "3 horas",
    verdict: "Directo y aplicable desde el primer día; no esperes un sistema empresarial.",
    rating: 4.3,
    reviewCount: 94,
    distribution: [
      { stars: 5, percentage: 48 },
      { stars: 4, percentage: 32 },
      { stars: 3, percentage: 14 },
      { stars: 2, percentage: 4 },
      { stars: 1, percentage: 2 },
    ],
    metrics: { content: 4.3, updated: 4.0, value: 4.9 },
    url: "https://www.youtube.com/@BetterCreating",
    monogram: "No",
    accent: "cyan",
  },
];

export const INITIAL_REVIEWS: Review[] = [
  {
    id: "r-react-1",
    courseId: "react-basics-meta",
    author: "Lucía Fernández",
    date: "16 dic 2026",
    timestamp: Date.UTC(2026, 11, 16),
    rating: 5,
    status: "Completado",
    pros: "Los laboratorios explican componentes y estado con ejemplos que sí puedes reutilizar.",
    cons: "La parte de hooks avanza rápido si nunca has trabajado con JavaScript moderno.",
    comment:
      "Pasé de copiar tutoriales a entender cómo organizar una interfaz. El proyecto final fue el punto de inflexión.",
    helpful: 47,
  },
  {
    id: "r-react-2",
    courseId: "react-basics-meta",
    author: "Anónimo",
    date: "8 dic 2026",
    timestamp: Date.UTC(2026, 11, 8),
    rating: 4,
    status: "Completado",
    pros: "Buenas explicaciones, subtítulos correctos y ejercicios con retroalimentación inmediata.",
    cons: "Me faltó un módulo sobre consumo de APIs y manejo de errores.",
    comment:
      "Muy recomendable como primer curso de React, pero después necesitarás una segunda parte más aplicada.",
    helpful: 31,
  },
  {
    id: "r-react-3",
    courseId: "react-basics-meta",
    author: "Diego Ríos",
    date: "29 nov 2026",
    timestamp: Date.UTC(2026, 10, 29),
    rating: 3,
    status: "Abandonado",
    pros: "La introducción a JSX es clara y los vídeos son cortos.",
    cons: "Esperaba proyectos más cercanos a una aplicación real.",
    comment:
      "No es malo, pero se queda corto si ya has hecho algún proyecto con React. Lo dejé en el módulo tres.",
    helpful: 18,
  },
  {
    id: "r-python-1",
    courseId: "python-data-science",
    author: "Martín Vidal",
    date: "14 dic 2026",
    timestamp: Date.UTC(2026, 11, 14),
    rating: 5,
    status: "Completado",
    pros: "La progresión de NumPy a machine learning es natural y las notebooks ahorran mucho tiempo.",
    cons: "Algunas versiones de las librerías han cambiado y toca ajustar pequeñas líneas.",
    comment:
      "Es denso, pero cada bloque añade una herramienta útil. Los ejercicios de Pandas merecen especialmente la pena.",
    helpful: 39,
  },
  {
    id: "r-python-2",
    courseId: "python-data-science",
    author: "Anónimo",
    date: "3 dic 2026",
    timestamp: Date.UTC(2026, 11, 3),
    rating: 4,
    status: "En curso",
    pros: "El instructor explica bien el porqué, no solo el código que hay que escribir.",
    cons: "La sección de machine learning necesita más contexto matemático para principiantes.",
    comment:
      "Voy por la mitad y ya pude automatizar varios reportes. Requiere constancia, no es un curso para ver a doble velocidad.",
    helpful: 22,
  },
  {
    id: "r-sql-1",
    courseId: "sql-data-science",
    author: "Camila Torres",
    date: "17 dic 2026",
    timestamp: Date.UTC(2026, 11, 17),
    rating: 5,
    status: "Completado",
    pros: "Empieza desde cero y las consultas de práctica tienen soluciones muy bien explicadas.",
    cons: "El último examen da un salto de dificultad respecto a los vídeos.",
    comment:
      "Por fin entendí los JOIN. Ahora puedo defender cada consulta que escribo en el trabajo.",
    helpful: 35,
  },
  {
    id: "r-sql-2",
    courseId: "sql-data-science",
    author: "Sergio Mora",
    date: "30 nov 2026",
    timestamp: Date.UTC(2026, 10, 30),
    rating: 4,
    status: "Completado",
    pros: "Buen equilibrio entre teoría y práctica, con datasets fáciles de entender.",
    cons: "Eché en falta optimización de consultas y más ejemplos con PostgreSQL.",
    comment:
      "Cumple muy bien como introducción. Para analistas con experiencia puede resultar demasiado básico.",
    helpful: 19,
  },
  {
    id: "r-prompt-1",
    courseId: "prompt-engineering-chatgpt",
    author: "Anónimo",
    date: "11 dic 2026",
    timestamp: Date.UTC(2026, 11, 11),
    rating: 4,
    status: "Completado",
    pros: "Enseña patrones concretos y muestra cómo pequeñas instrucciones cambian la respuesta.",
    cons: "Varios ejemplos usan versiones antiguas de la interfaz de ChatGPT.",
    comment:
      "Salí con una plantilla de prompts que uso a diario. Los conceptos siguen siendo útiles aunque cambie la herramienta.",
    helpful: 28,
  },
  {
    id: "r-prompt-2",
    courseId: "prompt-engineering-chatgpt",
    author: "Elena Cruz",
    date: "1 dic 2026",
    timestamp: Date.UTC(2026, 11, 1),
    rating: 3,
    status: "Completado",
    pros: "La estructura es clara y no necesitas conocimientos técnicos.",
    cons: "Esperaba más casos avanzados y evaluación sistemática de respuestas.",
    comment:
      "Buen punto de partida, pero si ya experimentas con IA a diario gran parte te sonará conocida.",
    helpful: 21,
  },
  {
    id: "r-oracle-1",
    courseId: "oracle-cloud-foundations",
    author: "Pablo Navarro",
    date: "9 dic 2026",
    timestamp: Date.UTC(2026, 11, 9),
    rating: 5,
    status: "Completado",
    pros: "Cubre justo los temas del examen y el coste cero es difícil de mejorar.",
    cons: "La consola ha cambiado en algunas capturas y hay que explorar un poco.",
    comment:
      "Aprobé Foundations usando este material y los simuladores. Perfecto si tu objetivo es la certificación.",
    helpful: 33,
  },
  {
    id: "r-oracle-2",
    courseId: "oracle-cloud-foundations",
    author: "Anónimo",
    date: "22 nov 2026",
    timestamp: Date.UTC(2026, 10, 22),
    rating: 3,
    status: "Completado",
    pros: "La terminología queda clara y los resúmenes por módulo son útiles.",
    cons: "Demasiada teoría; necesitas laboratorios externos para sentirte cómodo en la consola.",
    comment:
      "Sirve para el examen, no para aprender administración cloud en profundidad. Con esa expectativa cumple.",
    helpful: 16,
  },
  {
    id: "r-unity-1",
    courseId: "unity-junior-programmer",
    author: "Iker Salas",
    date: "15 dic 2026",
    timestamp: Date.UTC(2026, 11, 15),
    rating: 5,
    status: "Completado",
    pros: "Cada unidad termina en algo jugable y el editor se explica con mucho detalle.",
    cons: "Algunos proyectos tardan bastante en descargarse y compilar la primera vez.",
    comment:
      "El mejor recurso gratuito que probé para Unity. Terminé con tres prototipos que puedo enseñar.",
    helpful: 26,
  },
  {
    id: "r-unity-2",
    courseId: "unity-junior-programmer",
    author: "Anónimo",
    date: "5 dic 2026",
    timestamp: Date.UTC(2026, 11, 5),
    rating: 4,
    status: "En curso",
    pros: "Los retos opcionales obligan a pensar en lugar de seguir pasos mecánicamente.",
    cons: "Conviene hacer antes una introducción a C#; no todo el código se explica a fondo.",
    comment:
      "Muy completo y bien producido. Mi consejo es pausar y modificar cada ejercicio por tu cuenta.",
    helpful: 14,
  },
  {
    id: "r-figma-1",
    courseId: "figma-ui-ux-essentials",
    author: "Nerea Gil",
    date: "13 dic 2026",
    timestamp: Date.UTC(2026, 11, 13),
    rating: 5,
    status: "Completado",
    pros: "Auto layout y componentes se explican mientras construyes pantallas reales.",
    cons: "La investigación de usuarios aparece muy por encima.",
    comment:
      "Perfecto para dominar Figma y ordenar tu flujo. Mi portafolio mejoró mucho con el proyecto final.",
    helpful: 24,
  },
  {
    id: "r-figma-2",
    courseId: "figma-ui-ux-essentials",
    author: "Anónimo",
    date: "27 nov 2026",
    timestamp: Date.UTC(2026, 10, 27),
    rating: 4,
    status: "Completado",
    pros: "Ritmo ameno, archivos bien preparados y muchos atajos útiles.",
    cons: "No profundiza en accesibilidad ni en sistemas de diseño complejos.",
    comment:
      "Muy bueno para empezar o dejar de pelearte con la herramienta. UX estratégico queda para otro curso.",
    helpful: 17,
  },
  {
    id: "r-notion-1",
    courseId: "notion-productividad",
    author: "Álvaro León",
    date: "10 dic 2026",
    timestamp: Date.UTC(2026, 11, 10),
    rating: 4,
    status: "Completado",
    pros: "Explica una estructura sencilla que puedes copiar sin pasarte días configurando.",
    cons: "Algunas funciones han cambiado de sitio en las versiones recientes de Notion.",
    comment:
      "En una tarde monté mi panel de proyectos. Me gustó que no convierta la productividad en una obsesión estética.",
    helpful: 12,
  },
  {
    id: "r-notion-2",
    courseId: "notion-productividad",
    author: "Anónimo",
    date: "24 nov 2026",
    timestamp: Date.UTC(2026, 10, 24),
    rating: 3,
    status: "Abandonado",
    pros: "Es gratuito, claro y no exige conocimientos previos.",
    cons: "Busco automatizaciones y bases de datos relacionadas; aquí apenas se mencionan.",
    comment:
      "Está bien para organización básica, pero no era el nivel que necesitaba. Aun así rescato varias ideas.",
    helpful: 8,
  },
];

export function normalizeSearchText(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function filterCourses(
  courses: Course[],
  options: {
    query?: string;
    category?: string;
    minRating?: number;
    getLocalizedSearchText?: (course: Course) => string;
  },
) {
  const query = normalizeSearchText(options.query ?? "");
  const category = options.category ?? "Todas";
  const minRating = Math.max(0, Math.min(5, options.minRating ?? 0));

  return courses.filter((course) => {
    const searchable = normalizeSearchText(
      [
        course.title,
        course.platform,
        course.instructor,
        course.category,
        course.level,
        options.getLocalizedSearchText?.(course) ?? "",
      ].join(" "),
    );
    const matchesQuery = query.length === 0 || searchable.includes(query);
    const matchesCategory = category === "Todas" || course.category === category;
    return matchesQuery && matchesCategory && course.rating >= minRating;
  });
}

export function getUpdatedRating(currentRating: number, currentCount: number, newRating: number) {
  if (currentCount < 0) return newRating;
  const total = currentRating * currentCount + newRating;
  return Math.round((total / (currentCount + 1)) * 10) / 10;
}

export function getUpdatedDistribution(
  distribution: RatingDistribution[],
  currentCount: number,
  newRating: number,
) {
  const nextCount = currentCount + 1;
  return distribution.map((item) => {
    const previousVotes = (item.percentage / 100) * currentCount;
    const nextVotes = previousVotes + (item.stars === newRating ? 1 : 0);
    return { ...item, percentage: Math.round((nextVotes / nextCount) * 1000) / 10 };
  });
}

export function slugifyCourseName(value: string) {
  return (
    normalizeSearchText(value)
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "curso"
  );
}

export function getInitials(name: string) {
  if (name === "Anónimo") return "AN";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}
