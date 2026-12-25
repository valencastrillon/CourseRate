import type { Course, CourseCategory, Review, ReviewStatus } from "@/lib/courses";

export type Language = "es" | "en";

const es = {
  personal: {
    admin: "Admin",
    access: "Acceso de administradora",
    password: "Contraseña privada",
    signIn: "Entrar",
    signOut: "Cerrar sesión",
    loginDescription: "Solo la administradora puede crear, modificar y calificar cursos.",
    loginError: "No se pudo entrar. Comprueba tu contraseña.",
    attempts: "Demasiados intentos. Inténtalo más tarde.",
    setup: "Configura una contraseña de al menos 12 caracteres.",
    myRating: "Calificación de la administradora",
    unrated: "Sin calificar",
    example: "Ejemplo",
    exampleNote: "Curso y nota de ejemplo; no representan una experiencia de la administradora.",
    add: "Añadir curso",
    edit: "Editar curso",
    delete: "Borrar curso",
    deleteTitle: "¿Borrar este curso?",
    deleteDescription:
      "Se borrarán el curso, su calificación y todos sus comentarios. No se puede deshacer.",
    cancel: "Cancelar",
    error: "No se pudo guardar. Inténtalo de nuevo.",
    comments: "Comentarios",
    comment: "Comentar",
    commentTitle: "Deja un comentario",
    commentDescription:
      "Puedes comentar con tu nombre o de forma anónima. Los comentarios no cambian la calificación.",
    commentLabel: "Tu comentario",
    publishComment: "Publicar comentario",
    commentPublished: "Comentario publicado",
    commentRateLimited: "Has enviado demasiados comentarios. Inténtalo de nuevo más tarde.",
    emptyComments: "Todavía no hay comentarios. Puedes dejar el primero.",
    more: "Cargar más",
    saved: "Curso guardado",
    save: "Guardar curso",
    ownerNote: "Tu calificación reemplaza la anterior; no es un promedio de visitantes.",
    ownerReview: "Experiencia de la administradora",
    noVerdict: "Aún no hay una experiencia personal para este curso.",
  },
  categories: {
    all: "Todas",
    Programación: "Programación",
    Datos: "Datos",
    Cloud: "Cloud",
    IA: "IA",
    Diseño: "Diseño",
    Productividad: "Productividad",
  } satisfies Record<"all" | CourseCategory, string>,
  statuses: {
    Completado: "Completado",
    "En curso": "En curso",
    Abandonado: "Abandonado",
    completedLong: "Curso completado",
  } satisfies Record<ReviewStatus | "completedLong", string>,
  levels: {
    Principiante: "Principiante",
    Intermedio: "Intermedio",
    Avanzado: "Avanzado",
  },
  prices: {
    Gratis: "Gratis",
    "De pago": "De pago",
  },
  common: {
    practical: "Práctico",
    anonymous: "Anónimo",
    member: "Miembro de CourseRate",
    justNow: "Ahora mismo",
    close: "Cerrar",
    reviews: "reseñas",
    stars: "estrellas",
    ratingLabel: "{value} de 5 estrellas",
  },
  language: {
    group: "Idioma",
    switchToEnglish: "Cambiar a inglés",
    switchToSpanish: "Cambiar a español",
  },
  nav: {
    main: "Navegación principal",
    home: "CourseRate, inicio",
    searchLabel: "Buscar cursos, instructores o plataformas",
    searchPlaceholder: "Busca un curso, instructor o plataforma…",
    search: "Buscar",
    writeReview: "Escribir reseña",
  },
  home: {
    badge: "Mi diario de cursos",
    titleStart: "Descubre si ese curso",
    titleAccent: "realmente vale la pena.",
    description:
      "Cursos que veo, mis calificaciones y experiencias. Tú puedes participar dejando un comentario, con tu nombre o de forma anónima.",
    categoryFilter: "Filtrar por categoría",
    houseRule: "La regla de la casa",
    houseTitle: "Elegir mejor empieza con contexto.",
    rules: [
      "Solo la administradora califica los cursos.",
      "Los visitantes comentan, sin cambiar las notas.",
      "Opiniones anónimas cuando lo prefieras.",
    ],
    featuredCourses: "cursos destacados",
    countedReviews: "reseñas contadas",
    explore: "Explora con confianza",
    topCourses: "Cursos mejor calificados",
    filteredCourses: "Resultados para ti",
    oneCourse: "curso encontrado",
    manyCourses: "cursos encontrados",
    forQuery: "para “{query}”",
    starFilter: "Filtrar por estrellas",
    allStars: "Todas las estrellas",
    stars45: "4,5 estrellas o más",
    stars4: "4 estrellas o más",
    stars3: "3 estrellas o más",
    noCourses: "No encontramos ese curso",
    noCoursesDescription: "Prueba otra búsqueda o quita algún filtro.",
    clearFilters: "Limpiar filtros",
    addReview: "Añadir una reseña",
    community: "La comunidad opina",
    recentReviews: "Reseñas recientes",
    communityNote: "Experiencias sin filtros comerciales",
  },
  course: {
    by: "por",
    viewCourse: "Ver curso",
    viewDetail: "Ver detalle de {title}",
    notFound: "No encontramos este curso",
    notFoundDescription: "Puede que el enlace haya cambiado o que el curso ya no esté disponible.",
    backCatalog: "Volver al catálogo",
    backCourses: "Volver a cursos",
    taughtBy: "Impartido por {instructor}",
    goToCourse: "Ir al curso",
    realExperiences: "Experiencias reales",
    communityOpinions: "Opiniones de la comunidad",
    featuredOpinions: "opiniones destacadas",
    tookCourse: "¿Tomaste este curso?",
    helpOthers: "Tu experiencia puede ahorrarle horas a otra persona.",
    shareOpinion: "Compartir opinión",
    ratingBreakdown: "Desglose de calificaciones",
    metricsTitle: "Lo que evalúan los alumnos",
    contentQuality: "Calidad del contenido",
    updatedMaterial: "Actualización del material",
    valueForMoney: "Relación calidad-precio",
    quickVerdict: "Veredicto rápido",
  },
  review: {
    reviewOf: "Reseña de",
    pros: "Pros",
    cons: "Contras",
    helpfulQuestion: "¿Te sirvió esta opinión?",
    helpful: "Útil · {count}",
  },
  composer: {
    title: "Añade tu curso y calificación",
    description: "Comparte lo que te habría gustado saber antes de inscribirte.",
    aboutCourse: "Sobre el curso",
    courseName: "Nombre del curso",
    courseNamePlaceholder: "Ej. React desde cero",
    platform: "Plataforma",
    platformPlaceholder: "Ej. Udemy",
    instructor: "Instructor",
    instructorPlaceholder: "Nombre o escuela",
    category: "Categoría",
    categoryLabel: "Categoría del curso",
    courseUrl: "Enlace del curso",
    optional: "(opcional)",
    experience: "Tu experiencia",
    overallRating: "Calificación general",
    rateWith: "Calificar con {value} {stars}",
    oneStar: "estrella",
    manyStars: "estrellas",
    ratingError: "Selecciona una puntuación de 1 a 5 estrellas.",
    courseStatus: "Estado del curso",
    prosLabel: "Pros · Lo mejor",
    prosPlaceholder: "¿Qué hace especialmente bien?",
    consLabel: "Contras · Qué falta",
    consPlaceholder: "¿Qué mejorarías o qué esperabas encontrar?",
    commentLabel: "Comentario general",
    commentPlaceholder: "Resume tu experiencia y a quién recomendarías este curso…",
    anonymous: "Publicar de forma anónima",
    anonymousDescription: "Tu nombre no aparecerá junto al comentario.",
    yourName: "Tu nombre",
    namePlaceholder: "Cómo quieres aparecer",
    sessionNote: "Tu curso y calificación se guardan permanentemente.",
    publish: "Publicar reseña",
    published: "Reseña publicada",
    publishedDescription: "Tu opinión ya forma parte de la comunidad.",
    instructorTbc: "Instructor por confirmar",
    durationTbc: "Duración por confirmar",
  },
  profile: {
    open: "Abrir mi perfil",
    trigger: "Mi perfil",
    title: "Tu actividad",
    description: "Tus contribuciones de esta sesión, sin necesidad de crear una cuenta.",
    guest: "Invitado de CourseRate",
    local: "Perfil local",
    publishedReviews: "Reseñas publicadas",
    helpfulVotes: "Votos recibidos",
    yourReviews: "Tus reseñas",
    empty:
      "Aún no has publicado ninguna. Comparte tu experiencia y ayuda a otra persona a elegir mejor.",
  },
  root: {
    notFoundTitle: "Página no encontrada",
    notFoundDescription: "La página que buscas no existe o ha cambiado de dirección.",
    backHome: "Volver al inicio",
    errorTitle: "Esta página no pudo cargarse",
    errorDescription: "Algo salió mal. Puedes intentarlo de nuevo o volver al catálogo.",
    retry: "Intentar de nuevo",
    footerTagline: "Decisiones de aprendizaje con contexto, no con publicidad.",
    footerNote: "Hecho para aprender mejor.",
  },
  validation: {
    form: {
      validation: "Revisa los campos marcados antes de enviar.",
      profanity:
        "Tu comentario incluye lenguaje inapropiado. Edita el texto para poder publicarlo.",
      rate_limit:
        "Has enviado demasiados comentarios. Espera unos minutos antes de intentarlo de nuevo.",
      course_not_found: "No encontramos este curso. Recarga la página e inténtalo de nuevo.",
      unauthorized:
        "Tu sesión de administradora no está activa. Vuelve a iniciar sesión para guardar.",
    },
    fields: {
      course_name_required:
        "Escribe el nombre del curso (no puede quedar vacío ni solo con espacios).",
      course_name_too_long: "El nombre del curso debe tener como máximo 200 caracteres.",
      platform_required: "Indica la plataforma del curso, por ejemplo Udemy o Coursera.",
      platform_too_long: "La plataforma debe tener como máximo 100 caracteres.",
      instructor_too_long: "El nombre del instructor debe tener como máximo 150 caracteres.",
      category_invalid: "Selecciona una categoría válida de la lista.",
      course_url_invalid:
        "Ingresa un enlace válido que empiece por http:// o https://, o deja el campo vacío.",
      rating_required: "Selecciona una puntuación de 1 a 5 estrellas.",
      status_invalid: "Selecciona un estado válido para el curso.",
      pros_too_long: "Los pros deben tener como máximo 2000 caracteres.",
      cons_too_long: "Las contras deben tener como máximo 2000 caracteres.",
      verdict_too_short:
        "Escribe al menos 20 caracteres (sin contar espacios al inicio o al final).",
      verdict_too_long: "El comentario general debe tener como máximo 4000 caracteres.",
      author_too_long: "Tu nombre debe tener como máximo 80 caracteres.",
      comment_too_short:
        "Escribe al menos 3 caracteres (sin contar espacios al inicio o al final).",
      comment_too_long: "Tu comentario debe tener como máximo 2000 caracteres.",
      invalid_value: "Revisa este campo e ingresa un valor válido.",
    },
  },
};

const en: typeof es = {
  personal: {
    admin: "Administrator",
    access: "Administrator access",
    password: "Private password",
    signIn: "Sign in",
    signOut: "Sign out",
    loginDescription: "Only the administrator can create, edit and rate courses.",
    loginError: "Could not sign in. Check your password.",
    attempts: "Too many attempts. Try again later.",
    setup: "Set a password of at least 12 characters.",
    myRating: "Administrator rating",
    unrated: "Not rated",
    example: "Example",
    exampleNote: "Sample course and rating; not the administrator's experience.",
    add: "Add course",
    edit: "Edit course",
    delete: "Delete course",
    deleteTitle: "Delete this course?",
    deleteDescription:
      "The course, its rating and all comments will be deleted. This cannot be undone.",
    cancel: "Cancel",
    error: "Could not save. Please try again.",
    comments: "Comments",
    comment: "Comment",
    commentTitle: "Leave a comment",
    commentDescription: "Comment with your name or anonymously. Comments do not change the rating.",
    commentLabel: "Your comment",
    publishComment: "Publish comment",
    commentPublished: "Comment published",
    commentRateLimited: "You have posted too many comments. Please try again later.",
    emptyComments: "No comments yet. You can leave the first one.",
    more: "Load more",
    saved: "Course saved",
    save: "Save course",
    ownerNote: "Your rating replaces the previous one; it is not an average of visitor ratings.",
    ownerReview: "Administrator experience",
    noVerdict: "No personal experience has been added to this course yet.",
  },
  categories: {
    all: "All",
    Programación: "Programming",
    Datos: "Data",
    Cloud: "Cloud",
    IA: "AI",
    Diseño: "Design",
    Productividad: "Productivity",
  },
  statuses: {
    Completado: "Completed",
    "En curso": "In progress",
    Abandonado: "Dropped",
    completedLong: "Course completed",
  },
  levels: {
    Principiante: "Beginner",
    Intermedio: "Intermediate",
    Avanzado: "Advanced",
  },
  prices: {
    Gratis: "Free",
    "De pago": "Paid",
  },
  common: {
    practical: "Hands-on",
    anonymous: "Anonymous",
    member: "CourseRate member",
    justNow: "Just now",
    close: "Close",
    reviews: "reviews",
    stars: "stars",
    ratingLabel: "{value} out of 5 stars",
  },
  language: {
    group: "Language",
    switchToEnglish: "Switch to English",
    switchToSpanish: "Switch to Spanish",
  },
  nav: {
    main: "Main navigation",
    home: "CourseRate, home",
    searchLabel: "Search courses, instructors or platforms",
    searchPlaceholder: "Search for a course, instructor or platform…",
    search: "Search",
    writeReview: "Write a review",
  },
  home: {
    badge: "My course journal",
    titleStart: "Find out if that course is",
    titleAccent: "really worth it.",
    description:
      "Courses I take, my ratings and experiences. Join the conversation with your name or anonymously.",
    categoryFilter: "Filter by category",
    houseRule: "Our house rule",
    houseTitle: "Better choices start with context.",
    rules: [
      "Only the administrator rates courses.",
      "Visitors comment without changing ratings.",
      "Anonymous opinions whenever you prefer.",
    ],
    featuredCourses: "featured courses",
    countedReviews: "reviews counted",
    explore: "Explore with confidence",
    topCourses: "Top-rated courses",
    filteredCourses: "Results for you",
    oneCourse: "course found",
    manyCourses: "courses found",
    forQuery: "for “{query}”",
    starFilter: "Filter by stars",
    allStars: "All stars",
    stars45: "4.5 stars or more",
    stars4: "4 stars or more",
    stars3: "3 stars or more",
    noCourses: "We couldn't find that course",
    noCoursesDescription:
      "Try another search, remove a filter or be the first person to review it.",
    clearFilters: "Clear filters",
    addReview: "Add a review",
    community: "What the community says",
    recentReviews: "Recent reviews",
    communityNote: "Experiences without commercial filters",
  },
  course: {
    by: "by",
    viewCourse: "View course",
    viewDetail: "View details for {title}",
    notFound: "We couldn't find this course",
    notFoundDescription: "The link may have changed or the course may no longer be available.",
    backCatalog: "Back to catalog",
    backCourses: "Back to courses",
    taughtBy: "Taught by {instructor}",
    goToCourse: "Go to course",
    realExperiences: "Real experiences",
    communityOpinions: "Community opinions",
    featuredOpinions: "featured opinions",
    tookCourse: "Have you taken this course?",
    helpOthers: "Your experience could save someone else hours.",
    shareOpinion: "Share your opinion",
    ratingBreakdown: "Rating breakdown",
    metricsTitle: "What students evaluate",
    contentQuality: "Content quality",
    updatedMaterial: "Up-to-date material",
    valueForMoney: "Value for money",
    quickVerdict: "Quick verdict",
  },
  review: {
    reviewOf: "Review of",
    pros: "Pros",
    cons: "Cons",
    helpfulQuestion: "Was this opinion helpful?",
    helpful: "Helpful · {count}",
  },
  composer: {
    title: "Add your course and rating",
    description: "Share what you wish you had known before enrolling.",
    aboutCourse: "About the course",
    courseName: "Course name",
    courseNamePlaceholder: "E.g. React from scratch",
    platform: "Platform",
    platformPlaceholder: "E.g. Udemy",
    instructor: "Instructor",
    instructorPlaceholder: "Name or school",
    category: "Category",
    categoryLabel: "Course category",
    courseUrl: "Course link",
    optional: "(optional)",
    experience: "Your experience",
    overallRating: "Overall rating",
    rateWith: "Rate with {value} {stars}",
    oneStar: "star",
    manyStars: "stars",
    ratingError: "Select a rating from 1 to 5 stars.",
    courseStatus: "Course status",
    prosLabel: "Pros · The best part",
    prosPlaceholder: "What does it do especially well?",
    consLabel: "Cons · What's missing",
    consPlaceholder: "What would you improve or what did you expect to find?",
    commentLabel: "General comment",
    commentPlaceholder: "Sum up your experience and who you would recommend this course to…",
    anonymous: "Post anonymously",
    anonymousDescription: "Your name will not appear next to the review.",
    yourName: "Your name",
    namePlaceholder: "How you want to appear",
    sessionNote: "Your course and rating are saved permanently.",
    publish: "Publish review",
    published: "Review published",
    publishedDescription: "Your opinion is now part of the community.",
    instructorTbc: "Instructor to be confirmed",
    durationTbc: "Duration to be confirmed",
  },
  profile: {
    open: "Open my profile",
    trigger: "My profile",
    title: "Your activity",
    description: "Your contributions from this session, without creating an account.",
    guest: "CourseRate guest",
    local: "Local profile",
    publishedReviews: "Published reviews",
    helpfulVotes: "Helpful votes received",
    yourReviews: "Your reviews",
    empty:
      "You haven't published any yet. Share your experience and help someone else choose better.",
  },
  root: {
    notFoundTitle: "Page not found",
    notFoundDescription: "The page you're looking for doesn't exist or has moved.",
    backHome: "Back to home",
    errorTitle: "This page couldn't load",
    errorDescription: "Something went wrong. You can try again or return to the catalog.",
    retry: "Try again",
    footerTagline: "Learning decisions with context, not advertising.",
    footerNote: "Made to help you learn better.",
  },
  validation: {
    form: {
      validation: "Review the highlighted fields before submitting.",
      profanity: "Your comment contains inappropriate language. Edit the text to publish it.",
      rate_limit:
        "You have posted too many comments. Please wait a few minutes before trying again.",
      course_not_found: "We couldn't find this course. Reload the page and try again.",
      unauthorized: "Your administrator session is not active. Sign in again to save.",
    },
    fields: {
      course_name_required: "Enter the course name (it cannot be blank or only spaces).",
      course_name_too_long: "The course name must be 200 characters or fewer.",
      platform_required: "Enter the course platform, for example Udemy or Coursera.",
      platform_too_long: "The platform must be 100 characters or fewer.",
      instructor_too_long: "The instructor name must be 150 characters or fewer.",
      category_invalid: "Select a valid category from the list.",
      course_url_invalid:
        "Enter a valid link starting with http:// or https://, or leave the field blank.",
      rating_required: "Select a rating from 1 to 5 stars.",
      status_invalid: "Select a valid course status.",
      pros_too_long: "Pros must be 2000 characters or fewer.",
      cons_too_long: "Cons must be 2000 characters or fewer.",
      verdict_too_short: "Write at least 20 characters (excluding leading or trailing spaces).",
      verdict_too_long: "The general comment must be 4000 characters or fewer.",
      author_too_long: "Your name must be 80 characters or fewer.",
      comment_too_short: "Write at least 3 characters (excluding leading or trailing spaces).",
      comment_too_long: "Your comment must be 2000 characters or fewer.",
      invalid_value: "Check this field and enter a valid value.",
    },
  },
};

export const translations: Record<Language, typeof es> = { es, en };

interface CourseTranslation {
  title?: string;
  verdict: string;
  duration: string;
}

const COURSE_TRANSLATIONS_EN: Record<string, CourseTranslation> = {
  "react-basics-meta": {
    verdict: "A solid, highly practical foundation; it helps to know some JavaScript first.",
    duration: "26 hours",
  },
  "python-data-science": {
    title: "Python for Data Science and Machine Learning",
    verdict: "Lots of content and good exercises; some libraries require a refresher.",
    duration: "25 hours",
  },
  "sql-data-science": {
    verdict: "Explains SQL without assuming prior knowledge, though the final pace is demanding.",
    duration: "14 hours",
  },
  "prompt-engineering-chatgpt": {
    title: "Prompt Engineering for ChatGPT",
    verdict: "A good system for writing prompts; some examples already feel basic.",
    duration: "18 hours",
  },
  "oracle-cloud-foundations": {
    verdict: "Ideal for certification prep, with clear theory and few hands-on labs.",
    duration: "12 hours",
  },
  "unity-junior-programmer": {
    verdict: "You learn by building; a basic understanding of C# is helpful.",
    duration: "30 hours",
  },
  "figma-ui-ux-essentials": {
    verdict: "Engaging projects and enjoyable lessons; the UX section is more introductory.",
    duration: "12 hours",
  },
  "notion-productividad": {
    title: "Notion: Organize Your Life and Work",
    verdict: "Direct and useful from day one; don't expect an enterprise-grade system.",
    duration: "3 hours",
  },
};

interface ReviewTranslation {
  pros: string;
  cons: string;
  comment: string;
}

const REVIEW_TRANSLATIONS_EN: Record<string, ReviewTranslation> = {
  "r-react-1": {
    pros: "The labs explain components and state with examples you can actually reuse.",
    cons: "The hooks section moves quickly if you've never worked with modern JavaScript.",
    comment:
      "I went from copying tutorials to understanding how to structure an interface. The final project was the turning point.",
  },
  "r-react-2": {
    pros: "Clear explanations, accurate subtitles and exercises with immediate feedback.",
    cons: "I missed a module about consuming APIs and handling errors.",
    comment:
      "Highly recommended as a first React course, but you'll need a more applied follow-up afterward.",
  },
  "r-react-3": {
    pros: "The JSX introduction is clear and the videos are short.",
    cons: "I expected projects closer to a real-world application.",
    comment:
      "It isn't bad, but it falls short if you've already built something with React. I dropped it in module three.",
  },
  "r-python-1": {
    pros: "The progression from NumPy to machine learning feels natural and the notebooks save a lot of time.",
    cons: "Some library versions have changed and a few small lines need adjusting.",
    comment:
      "It's dense, but every block adds a useful tool. The Pandas exercises are especially worthwhile.",
  },
  "r-python-2": {
    pros: "The instructor explains the reasoning, not just the code you need to write.",
    cons: "The machine learning section needs more mathematical context for beginners.",
    comment:
      "I'm halfway through and have already automated several reports. It takes consistency; this isn't a course to watch at double speed.",
  },
  "r-sql-1": {
    pros: "It starts from zero and the practice queries have very well-explained solutions.",
    cons: "The final exam is a big difficulty jump from the videos.",
    comment: "I finally understood JOINs. Now I can explain every query I write at work.",
  },
  "r-sql-2": {
    pros: "A good balance of theory and practice, with easy-to-understand datasets.",
    cons: "I missed query optimization and more PostgreSQL examples.",
    comment: "It works very well as an introduction. Experienced analysts may find it too basic.",
  },
  "r-prompt-1": {
    pros: "It teaches concrete patterns and shows how small instructions change the response.",
    cons: "Several examples use older versions of the ChatGPT interface.",
    comment:
      "I left with a prompt template I use every day. The concepts remain useful even as the tool changes.",
  },
  "r-prompt-2": {
    pros: "The structure is clear and you don't need technical knowledge.",
    cons: "I expected more advanced cases and systematic response evaluation.",
    comment:
      "A good starting point, but if you already experiment with AI daily, much of it will feel familiar.",
  },
  "r-oracle-1": {
    pros: "It covers exactly the exam topics and the zero cost is hard to beat.",
    cons: "The console has changed in some screenshots, so a little exploration is needed.",
    comment:
      "I passed Foundations using this material and the practice tests. Perfect if certification is your goal.",
  },
  "r-oracle-2": {
    pros: "The terminology is clear and the module summaries are useful.",
    cons: "Too much theory; you need external labs to feel comfortable in the console.",
    comment:
      "It's for the exam, not for learning cloud administration in depth. With that expectation, it delivers.",
  },
  "r-unity-1": {
    pros: "Every unit ends with something playable and the editor is explained in great detail.",
    cons: "Some projects take a while to download and compile the first time.",
    comment:
      "The best free Unity resource I've tried. I finished with three prototypes I can show.",
  },
  "r-unity-2": {
    pros: "The optional challenges make you think instead of following steps mechanically.",
    cons: "A C# introduction first is helpful; not all the code is explained in depth.",
    comment:
      "Very complete and well produced. My advice is to pause and modify every exercise yourself.",
  },
  "r-figma-1": {
    pros: "Auto layout and components are explained while you build real screens.",
    cons: "User research is only covered very briefly.",
    comment:
      "Perfect for mastering Figma and organizing your workflow. My portfolio improved a lot with the final project.",
  },
  "r-figma-2": {
    pros: "Enjoyable pace, well-prepared files and many useful shortcuts.",
    cons: "It doesn't go deep into accessibility or complex design systems.",
    comment:
      "Great for getting started or stopping fighting with the tool. Strategic UX belongs in another course.",
  },
  "r-notion-1": {
    pros: "It explains a simple structure you can copy without spending days configuring it.",
    cons: "Some features have moved in recent versions of Notion.",
    comment:
      "I built my project dashboard in one afternoon. I liked that it doesn't turn productivity into an aesthetic obsession.",
  },
  "r-notion-2": {
    pros: "It's free, clear and requires no prior knowledge.",
    cons: "I was looking for automations and relational databases; they're barely mentioned here.",
    comment:
      "It's fine for basic organization, but it wasn't the level I needed. I still took away several ideas.",
  },
};

export function getCourseTitle(course: Course, language: Language) {
  if (language === "es" || course.isExample === false) return course.title;
  return COURSE_TRANSLATIONS_EN[course.id]?.title ?? course.title;
}

export function getCourseInstructor(course: Course, language: Language) {
  if (language === "en" && course.instructor === "Instructor por confirmar") {
    return en.composer.instructorTbc;
  }
  return course.instructor;
}

export function getCourseVerdict(course: Course, language: Language) {
  if (language === "es" || course.isExample === false) return course.verdict;
  return COURSE_TRANSLATIONS_EN[course.id]?.verdict ?? course.verdict;
}

export function getCourseDuration(course: Course, language: Language) {
  if (language === "es") return course.duration;
  if (course.duration === "Duración por confirmar") return en.composer.durationTbc;
  return course.isExample === false
    ? course.duration
    : (COURSE_TRANSLATIONS_EN[course.id]?.duration ?? course.duration);
}

export function getCourseSearchText(course: Course, language: Language) {
  const copy = translations[language];
  return [
    getCourseTitle(course, language),
    copy.categories[course.category],
    copy.levels[course.level],
    copy.prices[course.price],
  ].join(" ");
}

export function getReviewContent(review: Review, language: Language) {
  if (language === "en") {
    const translated = REVIEW_TRANSLATIONS_EN[review.id];
    if (translated) return translated;
  }
  return { pros: review.pros, cons: review.cons, comment: review.comment };
}

export function getReviewAuthor(review: Review, language: Language) {
  if (language === "es") return review.author;
  if (review.author === "Anónimo") return en.common.anonymous;
  if (review.author === "Miembro de CourseRate") return en.common.member;
  return review.author;
}

export function formatReviewDate(review: Review, language: Language) {
  if (review.date === "Ahora mismo") return translations[language].common.justNow;
  return new Intl.DateTimeFormat(language === "es" ? "es-ES" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(review.timestamp));
}
