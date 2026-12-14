# Enrutamiento Automático de Skills (ES / EN)

Antes de editar código cuando la petición del usuario (en español o inglés) coincida con cualquiera de estas áreas, **lee obligatoriamente el `SKILL.md` correspondiente** en `.agents/skills/`:

| Si el usuario pide (ES / EN) | Skill obligatorio |
| :--- | :--- |
| Modal, drawer/cajón, menú, popover, tooltip, tabs, bottom sheet móvil, toast o confirmación destructiva | `atlas-gcp-ui-primitives` |
| Nuevo PDF, packing list, ficha técnica, lista de precios, etiqueta, vial, COA o Labels Studio | `atlas-pdf-and-labels` |
| Firestore, Zod, formulario (`react-hook-form`), API Route, caché/React Query o exportación HL7 FHIR | `atlas-canonical-data-firestore` |
| Blog, artículo clínico, Clinical Journal, editor Tiptap o MDX | `atlas-clinical-blog-authoring` |
| Correo electrónico, email transaccional, notificación a paciente/médico/B2B | `atlas-clinical-email-templates` |
| Commit, push, PR, tests CI, E2E o deploy a producción | `atlas-release-gatekeeper` |
| Nueva pantalla o pestaña en Admin, Doctor, Patient o Wholesaler (`PanelShell`, `PageHeader`, `DataTable`) | `atlas-panel-screen` |
| Traducciones, textos UI en español/inglés o `useSyncedLanguage()` | `atlas-i18n-single-language` |
