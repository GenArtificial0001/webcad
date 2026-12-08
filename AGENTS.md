# Reglas obligatorias de desarrollo de WebCAD

Aplican a toda persona y asistente de IA que modifique este repositorio.

- Antes de cambiar código, revisar la rama `main`, los requisitos existentes, la arquitectura, el historial reciente y las pruebas. No reemplazar ni quitar funcionalidades por incorporar otras sin una decisión explícita del usuario.
- Trabajar en una rama propia basada en el último `main`. No sobrescribir cambios concurrentes ni forzar la rama principal.
- Por cada requisito nuevo o defecto corregido, agregar pruebas de regresión que demuestren el comportamiento esperado. Conservar todas las pruebas previas; no eliminarlas, omitirlas, debilitarlas ni modificar expectativas para ocultar una regresión.
- Ejecutar **el conjunto completo de pruebas anteriores y nuevas**: `npm test` (núcleo e interfaz en las tres configuraciones del arnés) y `npm run check` (dist reproducible). Subir los cambios de src y dist juntos.
- Revisar el diff, la compatibilidad con documentos previos y las dependencias entre funciones. Cuando corresponda, verificar importación/exportación, edición paramétrica, deshacer/rehacer y casos límite. Para cambios visuales, añadir evidencia en navegador real o declarar expresamente que no pudo obtenerse.
- Antes de fusionar, confirmar que GitHub Actions aprobó el conjunto completo para el commit exacto de la rama y el pull request, que main no cambió desde la base evaluada y que no hay conflictos. Si main cambió, integrar sus cambios y volver a ejecutar todas las pruebas. Si falla una prueba, corregir el problema y repetir el conjunto completo; no fusionar con fallas.
- Después de fusionar, verificar el commit en main y su ejecución de CI. Informar las pruebas realizadas, sus resultados y cualquier limitación de cobertura. No afirmar que se probó algo sin evidencia.
- Mantener trazabilidad entre requerimiento, implementación y prueba. Los cambios futuros deben preservar estas reglas y las funciones ya incorporadas.

Referencias: `docs/ARQUITECTURA.md`, `tests/run.sh`, `.github/workflows/ci.yml`.

## Traspaso entre IAs

Antes de modificar código leer `docs/REQUIREMENTS.md`, `docs/PROGRESS.md` y `docs/CHANGELOG.md`. Al terminar (o quedar bloqueado), actualizar los tres según corresponda: identificador del requisito, versión, estado real, rama/PR/commit, archivos, evidencia de pruebas, errores reproducibles, próximos pasos y decisiones. Nunca declarar completado un requisito sin su evidencia; no borrar pendientes ni historial. El estado del commit y de CI en GitHub prevalece sobre un informe desactualizado.
