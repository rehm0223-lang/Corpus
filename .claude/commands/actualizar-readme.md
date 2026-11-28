Analiza el repositorio ORGANISMO (`backend/` y `frontend/`), actualiza automáticamente `README.md` y ejecuta la suite de pruebas de integridad para garantizar que no se rompa antes de subir cambios a GitHub.

Sigue estos pasos en orden:

1. Ejecuta `node scripts/actualizar_readme.mjs --check` para inspeccionar los órganos, endpoints REST/WebSocket y dependencias actuales.
2. Ejecuta `node scripts/actualizar_readme.mjs` para actualizar `README.md` con cualquier cambio nuevo del código.
3. Ejecuta `node scripts/test_readme.mjs` y verifica que **todas las pruebas pasen (`[PASS]`)**.
4. Si `git status` muestra cambios en `README.md`, informa al usuario y prepáralo para el commit (`git add README.md`).
