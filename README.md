<div align="center">

# CourseRate

**Tu plataforma para calificar, reseñar y organizar cursos online.**  
Explora un catálogo de reseñas detalladas con pros, contras y veredictos, consulta comentarios de la comunidad y gestiona tus valoraciones desde un solo lugar.

[Repositorio](https://github.com/valencastrillon/CourseRate) · [Reportar un issue](https://github.com/valencastrillon/CourseRate/issues)

![React](https://img.shields.io/badge/React-19-20232A?style=flat&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-Bundler-646CFF?style=flat&logo=vite&logoColor=white)
![TanStack Start](https://img.shields.io/badge/TanStack_Start-Fullstack-FF4154?style=flat&logo=react&logoColor=white)
![Neon](https://img.shields.io/badge/Neon-PostgreSQL-00E599?style=flat&logo=postgresql&logoColor=white)
![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-Database-C5F74F?style=flat&logo=drizzle&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-Styles-06B6D4?style=flat&logo=tailwindcss&logoColor=white)
![Netlify](https://img.shields.io/badge/Netlify-Deployed-00C7B7?style=flat&logo=netlify&logoColor=white)

</div>

---

## ¿Qué es CourseRate?

CourseRate es una aplicación web full-stack diseñada para documentar y compartir reseñas honestas de cursos en línea, compuesta por tres pilares principales:

1. **Catálogo y Reseñas:** Explora cursos por plataforma, categoría, estado y calificación, con fichas detalladas que incluyen pros, contras, veredicto y enlace directo al curso.
2. **Panel de Administración:** Espacio protegido para crear, editar y eliminar reseñas de cursos, manteniendo el catálogo actualizado.
3. **Comentarios de la Comunidad:** Sección interactiva en cada curso para que los visitantes publiquen sus propias opiniones y experiencias.

---

## Inicio rápido

1. **Clona el repositorio e instala las dependencias:**
   ```bash
   git clone https://github.com/valencastrillon/CourseRate.git
   cd CourseRate
   pnpm install
   ```

2. **Configura tus variables de entorno (`.env`):**
   ```env
   DATABASE_URL="postgresql://..."
   # Opcional en despliegues detrás de un proxy inverso de confianza:
   # - Netlify: TRUSTED_IP_HEADER="x-nf-client-connection-ip"
   # - Cloudflare: TRUSTED_IP_HEADER="cf-connecting-ip"
   # Omítelo en desarrollo local para usar la dirección del socket del cliente.
   TRUSTED_IP_HEADER=""
   ```

3. **Sincroniza el esquema con Neon y ejecuta en desarrollo:**
   ```bash
   pnpm exec drizzle-kit push
   pnpm dev
   ```
