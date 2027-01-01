# Architecture Rules & Best Practices

> **Enrutamiento Automático de Skills (ES/EN — leer `SKILL.md` en `.agents/skills/` antes de editar)**
> - **Modal, cajón/drawer, menú, tabs, móvil/bottom sheet, toast, confirmación destructiva** → `atlas-gcp-ui-primitives`
> - **PDF, packing list, ficha técnica, lista de precios, etiqueta, vial, COA** → `atlas-pdf-and-labels`
> - **Firestore, Zod, formulario, API Route, caché/React Query, FHIR** → `atlas-canonical-data-firestore`
> - **Blog, artículo clínico, Journal, editor Tiptap, MDX** → `atlas-clinical-blog-authoring`
> - **Correo, email transaccional, notificación paciente/médico/B2B** → `atlas-clinical-email-templates`
> - **Commit, push, CI tests, E2E, deploy a producción** → `atlas-release-gatekeeper`
> - **Pantalla/pestaña en Admin, Doctor, Patient o Wholesaler** → `atlas-panel-screen`
> - **Traducciones o textos UI** → `atlas-i18n-single-language`
> - **IA, Atlas AI, Gemini, modelo saturado/429/503, fallback, cuota gratuita** → `atlas-ai-resilience`
> - **Metadatos, WhatsApp/OG, compartir, imagen de post, autor del blog, alias de producto** → `atlas-social-metadata`
> - **Alta de proveedor, licencias/PDFs regulatorios, contactos Bigin** → `atlas-supplier-onboarding`
> - **Vídeo, video, HeyGen, Kling, invideo, GIF, watermark, campaña vídeo Bigin** → `atlas-video-production`

> **Matriz de Precedencia y Compatibilidad (Resolución de Solapes)**
> 1. **Atlas AI sin duplicados (Reglas #59 + #63)**: En páginas de monografía/colección con dock inferior fijo (`/p/*`, `/raw/*`, `/c/*`), `PublicUnifiedHeader` oculta automáticamente su botón superior de Atlas AI para que viva únicamente en el dock inferior (Regla #59). En el resto de páginas públicas, `PublicUnifiedHeader` muestra `Atlas AI` y `GlobalPublicAtlasDrawer` lo atiende globalmente (Regla #63).
> 2. **Botones Monocromáticos + Clases Estándar (Reglas #40 + #57)**: Toda barra de herramientas usa `gcp-btn-primary` (único CTA sólido por vista) y `gcp-btn-secondary` / `.puh-btn-ghost` (reposo neutro `#5f6368` / borde sutil); el color semántico (verde WhatsApp, violeta IA, rojo peligro) solo aparece en `:hover` y en `<StatusBadge />`.
> 3. **IDs Técnicos vs. Códigos de Negocio (Reglas #11 + #38)**: Los UIDs internos de Firestore usan `<CopyableId value={row.id} displayValue="ID" />` (Regla #38); los códigos operativos visibles (`SKU`, `PO-XXXXXX`, `RX-XXXX`) muestran su código completo con `<CopyableId />` (Regla #11).
> 4. **RSC vs. Caché Cliente (Reglas #2 + #21)**: Solo las vistas de lectura pura se promueven a Server Components; las vistas con filtros/caché local mantienen el Server Component como contenedor que pasa datos iniciales al Client Component.

## 1. Paginación y Carga Lenta Obligatoria (Golden Rule)
- **Nunca traigas todos los documentos de golpe desde Firestore.**
- Elementos como Productos, Protocolos, Prescripciones, Cotizaciones, Proveedores, Médicos, etc., DEBEN usar siempre limit() (por ejemplo, `limit(50)` o `limit(100)`) y, preferiblemente, paginación real.
- Esto evita el bloqueo (congelamiento) del hilo principal de React en módulos masivos.
- Cualquier tabla o lista nueva debe construirse usando la estrategia modular (`DataTable.jsx` o similar) con estados de carga ("Skeletons") controlados por el padre.

## 2. Firestore es la Única Fuente de Verdad (Golden Rule)
- **Nunca uses archivos locales (JSON, JS estático) como fuente de datos en producción.** Archivos como `/data/products.json`, bundles de protocolos locales, o cualquier JSON estático son solo herramientas de seeding/importación inicial — nunca la fuente activa de datos.
- La base de datos (Firestore) es siempre la fuente autoritativa para: Productos, Péptidos, Protocolos, Prescripciones, Proveedores, Médicos, Pacientes, Pedidos, etc.
- **Toda modificación de datos debe escribirse en Firestore.** Nunca modificar archivos locales y esperar que "se sincronicen".
- **Estrategia de rendimiento obligatoria** para evitar penalizaciones de latencia:
  1. **Capa 1 — Memoria RAM**: Variable de módulo con TTL (el más rápido, 0ms de red). 
  2. **Capa 2 — `localStorage`**: Persiste entre recargas de página. TTL recomendado: 30-60 minutos.
  3. **Capa 3 — React Query**: `staleTime` alineado con el TTL del repositorio. Evita re-fetches innecesarios.
  4. **Capa 4 — Firestore**: Solo se consulta cuando las capas anteriores están expiradas o se llama `forceRefresh: true`.
- **Los repositorios deben exponer `invalidateXxxCache()`** para que el Admin Panel pueda forzar la recarga inmediata tras ediciones manuales o escrituras de IA.
- **Los archivos locales JSON pueden existir como fallback de emergencia** (si Firestore es inaccesible), pero NUNCA como la fuente primaria.

## 3. Uso Exclusivo de DataTable para Renderizado Tabular (Golden Rule)
- **Bajo ninguna circunstancia se deben crear etiquetas `<table HTML>` sueltas o personalizadas.**
- Todo dato tabular en la plataforma DEBE renderizarse a través del componente unificado `src/components/ui/DataTable.jsx`.
- Cualquier customización visual, anidación de componentes, o edición en línea (inline editing) debe inyectarse a través de la propiedad `render` de las definiciones de columnas (`columns`) de `DataTable`.
- **Beneficios forzados**: Al usar `DataTable`, heredamos automáticamente virtualización, paginación, filtros, y responsividad móvil (conversión a tarjetas vía `.gcp-table-container` y `data-label`). No rompas este estándar creando tablas ad-hoc.

## 4. Consolidación de UI y Evitación de Modales (Master-Detail en Tabla)
- **Nunca abandones el contexto de la tabla a menos que sea estrictamente necesario.**
- En lugar de abrir pantallas nuevas o modales a pantalla completa para ver detalles de un registro, utiliza la propiedad `expandableRender` de `DataTable` para mostrar paneles de detalle (Master-Detail) integrados directamente bajo la fila.
- Los modales solo deben usarse para flujos de trabajo aislados (subir un archivo, advertencias), no para la exploración de datos.

## 5. Edición en Línea (Inline Editing) Estándar
- **No crees formularios separados para ediciones simples.** Para editar campos escalares o directos (cantidades, precios, márgenes, estados), integra elementos como `<input>` o selectores directamente en las celdas usando la función `render` de las columnas de `DataTable` (p.ej. usando `InlineEditableCell`).
- **Visibilidad clara de la acción de edición**: El icono indicador (como un lápiz) de que un campo es editable debe estar siempre visible (por ejemplo, con una opacidad mínima, `opacity: 0.4`) y protegido contra desbordamientos (`flex-shrink: 0`) para que el usuario identifique instantáneamente qué celdas puede editar sin tener que pasar el ratón.
- **Botones de confirmación explícita (Golden Rule)**: Siempre que una celda entre en modo edición, DEBEN aparecer pequeños iconos de "Guardar" (✔️) y "Cancelar" (❌) directamente en la propia celda. Aunque el sistema guarde on-blur por comodidad, estos botones deben existir para dar seguridad al usuario sobre cómo confirmar o deshacer su cambio.
- Esto mantiene el flujo de trabajo rápido (similar a Excel) y reduce la fricción de la interfaz. Los cambios se pueden sincronizar on-blur o mediante un guardado general.

## 6. Búsqueda y Filtros Globales Integrados
- **Toda tabla debe ofrecer capacidad de búsqueda estándar.** Usa la propiedad `globalSearch={true}` y `searchPlaceholder` de `DataTable`, o conéctala a un `GlobalSearchBar` superior pasándole el `searchQuery`. 
- No reinventes barras de búsqueda por componente a menos que requieran filtros multicampo complejos (ej. rangos de fechas específicos). Esto unifica la UX en toda la plataforma.

## 7. Posicionamiento Prioritario del Buscador (Golden Rule)
- **El buscador es SIEMPRE lo primero visible en cualquier pantalla con datos.** Ningún botón de acción, título secundario, o filtro puede estar posicionado por encima o a la izquierda del campo de búsqueda principal.
- **Componente estándar exclusivo**: Toda búsqueda en la plataforma Admin debe usar `<GlobalSearchBar>` (ubicado en `src/components/ui/GlobalSearchBar.jsx`). Nunca se crea un `<input type="text">` ad-hoc para buscar.
- **Filtros integrados visualmente**: Cualquier filtro adicional (estado, tipo, fecha, categoría) debe renderizarse como chips/pills adheridos visualmente al `GlobalSearchBar`, usando la prop `filters` del componente. Los filtros no deben vivir en secciones separadas ni romperse visualmente con la barra de búsqueda.
- **UX consistente en todas las pantallas**: El buscador siempre tendrá:
  - Ícono de lupa a la izquierda.
  - Atajo de teclado `⌘K` / `Ctrl+K` para activarlo.
  - Badge de recuento de resultados a la derecha.
  - Historial de búsquedas recientes (localStorage por namespace).
  - Botón `×` para limpiar instantáneamente.
  - Filtros activos como chips removibles, justo debajo o a la derecha del input.
- **Tamaño**: usar siempre `size="lg"` para módulos principales (catálogo, clientes, prescripciones), y `size="md"` para submódulos o paneles laterales.

## 8. Sistema Unificado de Estado (Status Badge) — Inspirado en GCP
- **Nunca improvises colores para estados.** Google Cloud Console usa exactamente los mismos colores semánticos para cada estado en toda la plataforma. Nosotros debemos hacer lo mismo.
- **Componente exclusivo**: Usa siempre `<StatusBadge status="active" />` (ubicado en `src/components/ui/StatusBadge.jsx`). Nunca crees `<span style={{ color: 'green' }}>Active</span>` ad-hoc.
- **Mapa semántico obligatorio de colores**:
  - `active`, `approved`, `reconciled`, `published` → **Verde** (`#16a34a` / fondo `#f0fdf4`)
  - `pending`, `draft`, `awaiting`, `processing` → **Amarillo** (`#d97706` / fondo `#fffbeb`)
  - `error`, `rejected`, `disputed`, `failed`, `cancelled` → **Rojo** (`#dc2626` / fondo `#fef2f2`)
  - `inactive`, `archived`, `disabled` → **Gris** (`#64748b` / fondo `#f1f5f9`)
  - `po_created`, `synced`, `converted` → **Azul** (`#2563eb` / fondo `#eff6ff`)
- Este sistema garantiza que un operador de la clínica sepa **instantáneamente** el estado de cualquier registro sin leer el texto.

## 9. Cabecera de Página Fija con Acción Primaria Siempre Visible (Inspirado en GCP)
- **El botón de acción principal nunca debe perderse al hacer scroll.** Google Cloud mantiene siempre el título y el botón CTA ("Crear instancia", "Nuevo pedido") visibles en la cabecera fija.
- **Estructura obligatoria**: Todo módulo Admin debe usar `<AdminPageHeader title="..." subtitle="..." actions={<button>...</button>} />` con `position: sticky; top: 0; z-index: 20`.
- **No se permiten botones de acción flotando en medio del contenido** sin una ancla visual clara en la cabecera.
- El `AdminPageHeader` ya implementa este patrón. Cualquier módulo nuevo DEBE usarlo como primera línea del render.

## 10. Acción Destructiva con Confirmación Explícita (Golden Rule — Anti-Riesgo)
- **Cualquier acción irreversible** (eliminar un paciente, borrar un producto del catálogo, purgar pedidos, cancelar una prescripción activa) debe requerir que el usuario **escriba el nombre del recurso** antes de confirmar. Este es el patrón de GCP para eliminar proyectos o instancias críticas.
- **Implementación**: Usa siempre `notifier.confirmCritical(message, callback)` para operaciones de alto riesgo. Para operaciones que eliminan datos de Firestore de forma permanente, refuerza con un campo de texto: "Escribe el nombre del paciente para confirmar".
- **Nunca uses un `window.confirm()` nativo.** Es UX de los años 90 y no da contexto sobre la gravedad de la acción.
- **Stack de riesgo**: Las acciones peligrosas deben estar siempre al final de la lista de botones de acción, con color rojo/destructivo, y separadas visualmente del resto.

## 11. IDs y Códigos son Siempre Copy-on-Click (Inspirado en GCP)
- **En Google Cloud, cualquier ID, hash, o código se puede copiar con un clic.** Esto ahorra tiempo masivo a los operadores cuando necesitan referenciar un registro en otro sistema (Zoho, WhatsApp, email).
- **Implementación obligatoria**: Cualquier columna de tabla que muestre un ID, código de pedido (`PO-XXXXXX`), ID de RFQ, ID de prescripción, o UID de Firestore debe usar el patrón:
  ```jsx
  <CopyableId value={row.id} />  // src/components/ui/CopyableId.jsx
  ```
  Al pasar el cursor, se muestra un ícono de copia. Al hacer clic, se copia al portapapeles y aparece un toast "Copiado ✓".
- **Nunca muestres IDs técnicos sin este mecanismo.** Un ID sin copy-on-click es un ID inservible para el operador.

## 12. Shell de Navegación Único Parametrizable por Rol (Golden Rule)
- **Un solo `PanelShell.jsx`** en `src/components/shell/` actúa como layout compartido para Admin, Doctor, Patient y Wholeseller panels.
- Acepta props `navItems`, `role`, `theme` — cada panel solo parametriza lo que cambia.
- El TopBar y SideNav son idénticos en todos los paneles; solo el menú lateral varía.
- **Nunca duplicar** el TopBar o el Sidebar entre paneles. Si necesitas cambiar algo global, cámbialo en `PanelShell`, no en cada panel por separado.

## 13. Módulos Reutilizables via Props de Permisos (Golden Rule)
- Cada módulo de tabla acepta `readOnly`, `allowedActions[]`, `visibleColumns[]`.
- El mismo componente (p.ej. `ProductsTable`) sirve como catálogo de Admin (edición completa) y catálogo de Doctor (`readOnly + visibleColumns`).
- **Nunca crear un componente de tabla duplicado** para otro panel. Reutiliza y parametriza.
- Ejemplo: `<DataTable readOnly={role === 'doctor'} visibleColumns={['name','dose','stock']} />`

## 14. Hook `useRoleAccess()` Universal (Golden Rule)
- Toda verificación de permisos pasa por este hook — elimina `if(role === 'admin')` esparcidos en el código.
- ```js
  const { can, is } = useRoleAccess();
  can('edit:products')    // → true si Admin
  can('view:pricing')     // → false si Patient
  is('wholeseller')       // → true
  ```
- El hook consulta el claim de Firebase Auth o el campo `role` de Firestore.
- Ubicación: `src/hooks/useRoleAccess.js`

## 15. Temas CSS por Panel — Variables Override (Golden Rule)
- Cada panel tiene su propio archivo de tema en `src/styles/themes/`.
- Los componentes NO tienen colores hardcodeados — solo usan variables CSS como `var(--color-primary)`.
- Paleta por panel:
  - Admin: `--color-primary: #003666` (azul corporativo)
  - Doctor: `--color-primary: #0d9488` (teal médico)
  - Patient: `--color-primary: #7c3aed` (púrpura wellness)
  - Wholeseller: `--color-primary: #c2410c` (naranja comercial)
- Cambiar de panel = importar un archivo CSS diferente. Zero cambios en componentes.

## 16. `PageHeader` Universal — No Solo Admin (Golden Rule)
- **Renombrar `AdminPageHeader` → `PageHeader`** y moverlo a `src/components/ui/PageHeader.jsx`.
- Acepta prop opcional `panel` para aplicar acento de color correcto automáticamente.
- Todos los módulos existentes actualizarán el import de forma gradual.
- **Nunca crear una variante de `PageHeader` ad-hoc para otro panel.**

## 17. Breadcrumbs Siempre Visibles en Módulos con Profundidad > 1 (Golden Rule)
- Todo módulo que navegue a un detalle (paciente → prescripción → documento) DEBE mostrar `<Breadcrumb />`.
- Inspirado en GCP: `Compute Engine > VM Instances > my-vm-01`.
- Componente: `src/components/ui/Breadcrumb.jsx`
- ```jsx
  <Breadcrumb items={[
    { label: 'Patients', href: '/doctor/patients' },
    { label: 'Carlos Méndez', href: '/doctor/patients/carlos' },
    { label: 'Prescription #RX-001' }   // último ítem = sin href (activo)
  ]} />
  ```
- Nunca más de 3 niveles de profundidad sin breadcrumb.

## 18. Panel de Ayuda Contextual con `HelpDrawer` (Golden Rule)
- Un drawer lateral accesible con `?` o botón de ayuda en el `PageHeader`.
- Cada módulo registra su `helpTopic` (slug de markdown) y el drawer carga el contenido correcto.
- Componente: `src/components/ui/HelpDrawer.jsx`
- Funciona igual en todos los paneles; el contenido varía por `helpTopic` y `role`.

## 19. Notificaciones Cross-Panel con Filtro por Rol (Golden Rule)
- El `NotificationContext` existente se amplía para soportar `targetRole[]`.
- Admin puede enviar notificaciones a Doctor, Patient, Wholeseller o All.
- El `NotificationBell` del TopBar es idéntico en todos los paneles — solo filtra por rol.
- ```js
  notifier.send({ to: ['doctor', 'wholeseller'], message: '...', type: 'product' })
  ```
- **Nunca duplicar la lógica de notificaciones** entre paneles.

## 20. `EmptyState` Estándar — Nunca `<p>No data</p>` (Golden Rule)
- **Prohibido** usar texto plano o `null` cuando una lista/tabla está vacía.
- Usar siempre `<EmptyState />` en `src/components/ui/EmptyState.jsx`:
  ```jsx
  <EmptyState
    icon={FileText}
    title="No prescriptions yet"
    subtitle="Your prescriptions will appear here once a doctor creates one."
    action={{ label: 'Request Consultation', onClick: handleRequest }}
  />
  ```
- Mismo componente en todos los paneles; copy e icono varían por contexto.

## 21. Server Components — Promover Módulos de Solo Lectura (Golden Rule)
- **Los módulos que NO tienen interactividad del lado del cliente** (filtros locales, modales, formularios inline) DEBEN convertirse en React Server Components (RSC).
- Criterios para promover a Server Component:
  - No usa `useState`, `useEffect`, `useRef`, ni event handlers del cliente.
  - Solo fetcha datos de Firestore Admin SDK (no client SDK) o de una API Route.
  - No necesita el banner `"use client"`.
- **Patrón obligatorio**: El Server Component fetcha datos y los pasa como props al Client Component hijo que maneja la interactividad.
  ```
  AdminProtocolsPage.jsx (RSC — fetcha datos, no "use client")
    └── ProtocolsTableClient.jsx ("use client" — maneja filtros, edición inline)
  ```
- Beneficios: reducción de JS enviado al browser, mejor LCP, menor TTI.
- **Candidatos inmediatos**: páginas de listado de solo lectura — Audit Logs, Email Templates (vista), Analytics (widgets estáticos).
- **NO promover** módulos con: filtros cliente, infinite scroll, modales, inline editing, drag & drop.

## 22. KPIs por Defecto y Switch de Alcance (Scope) en Toda Pantalla (Golden Rule)
- **Toda pantalla o módulo principal debe mostrar 4 KPIs relevantes por defecto en la parte superior.**
- No se permiten pantallas de listado o gestión (como Pacientes, Catálogo, Prescripciones, Leads, Finanzas) que muestren solo una tabla sin un resumen métrico en la cabecera.
- **Implementación obligatoria**: Se debe usar un componente de tarjetas de métricas (ej. `MetricCard` o similar con `title`, `value`, `subtitle`, `icon`, `color`) justo debajo del `PageHeader` y antes del `GlobalSearchBar`.
- **Cálculo en Servidor (Golden Standard)**: Los KPIs deben calcularse en el servidor (a través de facet maps o metadata indexada como `_meta/*_facets`) para garantizar coherencia con la paginación y evitar cálculos pesados e inconsistentes en el cliente.
- **Transparencia de Alcance (Scope Switcher / Filter Indicator - Golden Rule)**:
  - Debe quedar siempre explícito si las métricas corresponden a los **filtros aplicados** (*Applied Filters View*) o a la **base de datos global** (*Global Database View*).
  - Toda sección de KPIs debe contar con:
    1. **Badge indicador de alcance**: `Matching Active Filters (X items)` vs `Entire Database (Unfiltered)`.
    2. **Selector de Alcance (Scope Switcher)**: Permite al usuario alternar entre ver los conteos del subconjunto filtrado o los totales globales de la base de datos sin perder su búsqueda.
- **Idioma estándar**: Todos los títulos, etiquetas y subtítulos de los KPIs deben formularse en **inglés** para mantener consistencia en la plataforma administrativa.

## 23. Mobile-First UX Compatibility (Golden Rule)
- **Toda interfaz o componente, tanto nuevo como existente, DEBE ser diseñado o adaptado pensando en su compatibilidad con dispositivos móviles.**
- Nunca diseñes pantallas o tablas que solo funcionen en monitores anchos (desktop). Utiliza enfoques responsivos, `flex-wrap`, media queries (`@media (max-width: 768px)`), y el sistema integrado de `DataTable` (que convierte filas en tarjetas móviles).
- Antes de implementar cualquier cambio visual o funcional, pregúntate: *¿Cómo se verá y usará esto en un teléfono móvil?*
- Evita anchos fijos (`width: 800px`), usa anchos fluidos (`width: 100%`, `max-width`) y asegura que los botones y áreas táctiles sean lo suficientemente grandes (mínimo 44x44px).

## 24. Filtros Activos y Temporales en Tablas (Golden Rule)
- **Toda tabla o listado de datos debe mostrar explícitamente los filtros que están aplicados actualmente.**
- **Visibilidad:** Los filtros activos (por ejemplo: "Estado: Pendiente", "Rol: Paciente") deben renderizarse como chips extraíbles debajo del buscador global o de la cabecera.
- **Filtro Temporal por Defecto:** Siempre debe existir un filtro temporal activo por defecto para limitar la carga inicial (ej. "Últimos 30 días", "Este mes") y para darle contexto al usuario de por qué está viendo esos datos en particular.
- **Reseteo fácil:** Debe haber un botón claro de "Limpiar filtros" o "Reset" que devuelva la vista al estado por defecto. Nunca el usuario debe sentirse "atrapado" en un listado vacío sin saber cómo quitar los filtros.
- **Sincronización de URL:** Idealmente, los filtros deben reflejarse en los parámetros de la URL (`?status=pending&range=30d`) para que al recargar o compartir la URL, la vista de la tabla se mantenga.


## 25. Operaciones Asíncronas No Bloqueantes (Idempotencia UI)
- **Las operaciones de red (guardar, crear, procesar) no deben bloquear completamente la interfaz.** Inspirado en GCP, donde lanzar una instancia no congela la pantalla, sino que muestra un estado de carga localizado.
- **Implementación obligatoria**: Los botones de acción deben entrar en estado `disabled` y mostrar un indicador visual ("Saving...", "Creating...") durante la operación para evitar envíos duplicados (idempotencia en el cliente). 
- No usar `window.alert()` ni modales bloqueantes para mostrar el progreso. El usuario debe poder seguir navegando o visualizando otros datos si es posible, o al menos ver un indicador claro de que el sistema está trabajando en segundo plano.

## 26. Divulgación Progresiva (Progressive Disclosure)
- **No abrumes al usuario con todas las opciones a la vez.** En formularios complejos (como crear un protocolo médico o dar de alta un producto avanzado), oculta las configuraciones secundarias, de bajo uso, o "Avanzadas" detrás de secciones colapsables (Accordions o botones de "Opciones Avanzadas").
- La ruta principal ("Happy Path") debe estar completamente libre de fricción, mostrando solo los campos obligatorios o más críticos.
- Este es el estándar de GCP, donde la creación de cualquier recurso básico requiere 2 campos, y el resto están ocultos bajo menús de configuración avanzada.

## 27. Feedback Explícito y Continuo de Operaciones (Toasts)
- **Todo cambio de estado en la base de datos debe reflejarse con una confirmación visual no intrusiva.** Si el usuario edita un paciente, crea una orden, o cambia un precio, se DEBE lanzar un Toast (`toast.success` o `notifier.info`).
- El mensaje debe ser específico: "Paciente Carlos guardado con éxito" en lugar de un genérico "Guardado".
- Esto da tranquilidad al operador de que la operación distribuida ha concluido.

## 28. Taxonomía Unificada de Estados Obligatoria (Golden Rule)
- **Para mantener consistencia en la base de datos y la UI**, toda entidad principal debe utilizar exclusivamente el siguiente vocabulario de estados (en minúsculas).
- **Prescripciones:** `draft`, `pending`, `approved`, `processing`, `en tránsito`, `completed`, `cancelled`.
- **Protocolos:** `draft`, `active`, `paused`, `archived`.
- **Pacientes:** `unverified`, `active`, `suspended`, `archived`.
- **Médicos/Clínicas:** `invited`, `pending`, `approved`, `rejected`, `inactive`.
- **Productos:** `draft`, `published`, `out of stock`, `hidden`, `archived`.
- **Pedidos/POs:** `draft`, `awaiting payment`, `processing`, `en tránsito`, `delivered`, `disputed`.
- **NUNCA** inventes nuevos estados. Si te ves forzado a crear uno nuevo, verifica primero si se puede mapear a uno existente.
- En la UI, todos los estados deben renderizarse exclusivamente a través del componente `<StatusBadge status={...} />`.

## 29. Taxonomía Universal de Filtros (Table Filters)
- **Todo módulo de listado (tablas) debe seguir una arquitectura de filtrado universal:**
  1. **GlobalSearchBar:** Obligatorio en la parte superior para búsquedas exactas.
  2. **Filtro Temporal por Defecto:** Obligatorio para limitar los registros cargados inicialmente (ej. "Últimos 30 días", "Este mes"). Ninguna tabla debe intentar cargar todo el historial por defecto.
  3. **Filtro de Estado:** Múltiple selector basado EXCLUSIVAMENTE en la taxonomía estricta de la Regla #28.
- **Representación Visual:** Los filtros aplicados deben mostrarse siempre como chips/pills removibles debajo del buscador global.
- **Sincronización:** Los filtros deben reflejarse en los parámetros de la URL (`?status=pending&range=30d`) para permitir vistas compartibles.
- **Empty State Inteligente:** Si una tabla está vacía debido a los filtros, el componente `EmptyState` debe indicar explícitamente "No hay resultados para estos filtros" y ofrecer un botón de "Limpiar filtros".

## 30. No Horizontal Scrolling on Desktop Tables (Golden Rule)
- **Las tablas nunca deben hacer scroll horizontal en resoluciones de escritorio.** 
- Todo el contenido debe ajustarse al ancho del contenedor (100%).
- **Implementación obligatoria**: El componente `<DataTable>` usa internamente `table-layout: fixed` y prohíbe el uso de `white-space: nowrap` de manera global para forzar el envoltorio natural (wrap) del texto.
- **Distribución de anchos**: Toda vista o módulo que defina un arreglo `columns` para pasarlo a `DataTable` DEBE definir explícitamente la propiedad `width` en cada columna (preferiblemente usando porcentajes, ej. `width: '35%'` o `width: '120px'` para acciones). Si no se hace, las columnas se distribuirán equitativamente, lo que arruinará la estética de datos asimétricos. Solo se permite `nowrap` en columnas técnicas muy estrechas (como checkboxes o iconos).

## 31. Cabeceras de Tabla y Ordenamiento Universal (Golden Rule)
- **Toda columna en una tabla DEBE mostrar su nombre en la cabecera.** Si se usa `DataTable`, asegúrate de definir `header` o `label` en la definición de la columna.
- **Ordenamiento (Sort) por defecto:** Todas las columnas de datos (alfabéticos, fechas, valores numéricos, estados) deben ser ordenables al hacer clic en su cabecera. En `DataTable`, esto se logra automáticamente si la columna tiene un `key` definido y no se deshabilita explícitamente (`sortable: false`).
- Esta es una regla universal para maximizar la explorabilidad de los datos en toda la plataforma.

## 32. Placeholders de Búsqueda Contextuales (Golden Rule)
- **El placeholder del buscador debe ser dinámico y descriptivo para cada pantalla.** Por ejemplo: "Buscar protocolos por nombre, categoría, objetivos..." en lugar de un simple "Buscar...".
- **Prohibido exponer terminología técnica a los usuarios.** Nunca incluyas nombres de herramientas o motores subyacentes (ej. "Algolia", "Firestore", "Elasticsearch") en la interfaz de usuario.
- Esta es una regla general obligatoria para todas las tablas y listados.

## 33. Búsqueda Confiable y Global (Golden Rule)
- **La búsqueda en cualquier módulo debe garantizar que busca en toda la base de datos de manera global**, no solo en los registros que se encuentran actualmente cargados en pantalla (datos paginados).
- **Optimistic Local Search Fallback:** Cuando se realizan búsquedas en tablas paginadas, el sistema DEBE implementar un fallback híbrido:
  1. Si un motor de full-text search externo (ej. Algolia) está configurado, la tabla delega en él para buscar en toda la base de datos (incluso lo que no se ha descargado).
  2. Independientemente de si Algolia responde bien o falla (o si está retrasado en su sincronización), la interfaz DEBE realizar además una búsqueda local (substring match) en los datos que el usuario ya tiene cargados en la tabla en ese momento.
  3. Los resultados de ambas fuentes (base de datos completa + datos locales en memoria) se combinan y se muestran juntos sin duplicados.
- De esta manera garantizamos una experiencia de búsqueda absolutamente fiable y a prueba de fallos de red o retrasos de indexación en toda la plataforma. Nunca el usuario buscará un ítem que está visible en su pantalla y no lo encontrará.

## 34. Densidad Visual en Drawers (Golden Rule)
- **La información presentada dentro de los Drawers (paneles laterales) debe ser condensada y densa.**
- Por regla general, el `StandardDrawer` y cualquier otro panel lateral deben utilizar una clase o estructura que reduzca los márgenes, paddings y tamaños de letra (ej. `font-size: 0.85rem`) en comparación con las vistas principales de página completa.
- Esto asegura que el operador pueda visualizar mucha información del detalle de un registro sin hacer scroll excesivo.
- **Implementación obligatoria**: El componente `StandardDrawer` inyecta automáticamente la clase `.drawer-condensed-layout` en su contenedor principal, la cual define esta densidad (ej. menores `gap`, `padding` ajustado, reducción de la escala tipográfica).

## 35. Soft Deletion y Archiving sobre Hard Deletion (Golden Rule)
- **Como norma general, promueve siempre el "Archive" (Archivar) por encima del "Delete" (Borrar).** Esto es especialmente crítico en entidades médicas y transaccionales (Prescripciones, Protocolos, Productos, Médicos, Pacientes).
- **Prohibición de borrado con dependencias activas**: Nunca se debe permitir el borrado duro (hard delete) de un elemento si este ha sido utilizado o referenciado en otro lugar. Por ejemplo: no se puede borrar un protocolo si ya existe una prescripción en curso que lo utiliza; no se puede borrar un médico si tiene pacientes asociados.
- **Implementación obligatoria**: Toda acción de borrado destructivo debe ir precedida de una consulta (query) a Firestore para verificar si el ítem tiene dependencias activas o un historial. Si las tiene, el borrado debe ser bloqueado mostrando un error claro (`toast.error`) y sugiriendo explícitamente al usuario que cambie el estado a `archived` o `inactive` usando los botones de estado.

## 36. Mejoras Visuales de Tablas: Chips y Texto Explícito (Golden Rule)
- **Categorías y Metadatos en "Chips"**: Cualquier columna de tabla que muestre una categoría (ej. Categoría Terapéutica, Tipo de Producto) o un rol (ej. Tipo de Usuario) no debe renderizarse como texto plano flotante. Debe renderizarse como un `chip` o `pill` (fondo gris claro o pastel, bordes redondeados, padding ajustado, texto sutil). Esto mejora el escaneo visual de las tablas.
- **Iconos con Texto Explícito (Evitar Ambigüedad)**: Nunca se debe renderizar un icono seguido únicamente de un número (ej. "🧪 2"), ya que esto es ambiguo para los nuevos usuarios. Siempre se debe acompañar del texto explícito en plural o singular dinámico (ej. "🧪 2 Phases" o "🧪 1 Phase").
- **Evitar el "Wrapping" Indeseado**: Utiliza `white-space: nowrap` en contenedores flexibles pequeños (como los de Icono + Texto) para evitar que el número y la palabra se rompan en múltiples líneas dentro de una celda de la tabla.

## 37. Unified Primary Action Dropdown (Golden Rule)
- **Las acciones principales de un módulo en la cabecera (Header Actions) no deben estar desperdigadas.**
- Si existen múltiples opciones para crear o importar algo (ej. "Nueva Prescripción" y "Importar Escaneada"), deben agruparse en un **único botón desplegable (Split Button)** en lugar de tener múltiples botones de colores distintos o botones separados compitiendo por la atención visual.
- **Color Estándar**: Todos los botones de acción principal (incluyendo FABs en móvil) deben usar siempre el color primario de la plataforma (`var(--color-primary)`), eliminando la paleta de colores variados (rojos, naranjas, verdes) para mantener una interfaz limpia y profesional.
- **Implementación**: Usar el componente `PrimarySplitButton` pasándolo a la prop `actions` de `DataModule`, o bien usar el soporte nativo de `PageHeader`. Si un módulo renderiza `actions` explícitas, el `PageHeader` ignorará el FAB global de escritorio para evitar duplicaciones.

## 38. IDs en Tablas (Consolidación Visual)
- **Nunca crear una columna dedicada exclusivamente para el ID** si la tabla ya tiene muchas columnas o si hay una columna principal (como Nombre del Paciente, Nombre del Protocolo, etc.) donde se pueda integrar visualmente.
- **Implementación (Golden Rule)**: El ID debe ocultarse y renderizarse ÚNICAMENTE como una capacidad de copiado utilizando la propiedad `displayValue` del componente. Usar el formato `<CopyableId value={row.id} displayValue="ID" />`. No se debe mostrar el valor largo del hash del ID, sino solo la palabra "ID" junto al icono de copiado, lo cual ahorra muchísimo espacio.

## 39. Acciones Rápidas (Quick Actions) y Tooltips en Tablas
- **Toda tabla debe incluir una columna final de Acciones Rápidas** que contenga botones de icono para las operaciones más frecuentes de cada fila (ej. Editar, Descargar, Duplicar, Eliminar), evitando que el usuario tenga que abrir una vista detallada para tareas simples.
- **Tooltips Obligatorios (Thumbtools)**: Cada uno de estos botones de acción debe incluir el atributo `title="..."` (o su equivalente en el componente que provea un tooltip nativo) explicando claramente qué hace esa acción (ej. `title="Descargar PDF"`).

## 40. Estilo Unificado de Botones (Golden Rule)
- **Todos los botones de la aplicación deben utilizar exclusivamente las clases estándar del sistema de diseño.**
- Se prohíbe el uso de estilos en línea (`style={{ background: "...", color: "..." }}`) o colores arbitrarios para definir la apariencia de un botón.
- **Primarios**: Usar `className="gcp-btn-primary"` para la acción principal de una vista o formulario.
- **Secundarios**: Usar `className="gcp-btn-secondary"` para acciones secundarias, exportaciones, cancelaciones o flujos alternativos.
- Esto aplica de manera retrospectiva a componentes antiguos y es mandatorio para todo el código nuevo.

## 41. Presentación Visual de KPIs (Golden Rule - Dashboard Cards)
- **Todos los cards (MetricCards) de todas las pantallas deben tener la misma presentación visual que los del Dashboard (Atlas Command Center).**
- El estilo obligatorio es:
  - Diseño horizontal.
  - A la izquierda: El icono dentro de una caja con esquinas redondeadas y fondo sutil tintado con el color semántico (`color`).
  - A la derecha: 
    - El valor principal (`value`) en grande.
    - (Opcional) El subtítulo (`subtitle`) como un valor secundario (ej. `≈ 409 USD`).
    - El título de la métrica (`title`) en texto menor describiendo el valor (ej. `Real Revenue Generated`).
- **Implementación**: Usar SIEMPRE el componente `src/components/ui/MetricCard.jsx`, el cual ha sido actualizado para forzar esta estructura de diseño internamente. No crear tarjetas de métricas personalizadas con `div` o `BaseCard` que no sigan este patrón.

## 42. Estilo Homogéneo en Botones de Acción Masiva (Bulk Actions) (Golden Rule)
- **Todos los botones de acciones masivas (Bulk Actions) deben utilizar el mismo estilo base (`gcp-btn-secondary`)**, sin aplicar colores personalizados en los bordes, fondos o textos.
- Esto mantiene la consistencia visual y evita un "efecto arcoíris" en las barras de herramientas.
- La única excepción permitida es para acciones explícitamente destructivas (como "Archive" o "Delete"), que pueden utilizar una variante de peligro (`color: var(--color-danger)` o `gcp-btn-danger`), pero siempre respetando la forma y espaciado estándar del resto de los botones.

## 43. Estandarización de Botones de Acción en Tablas (AppActionGroup) (Golden Rule)
- **Prohibido crear botones de acción ad-hoc (`<button>`) en las columnas de cualquier tabla.**
- Toda tabla que requiera acciones a nivel de fila (ver, editar, eliminar, asignar, etc.) DEBE importar y usar exclusivamente el componente `<AppActionGroup actions={actions} maxVisible={2} />`.
- Esto garantiza que todas las tablas compartan el mismo aspecto visual (botones cuadrados compactos con bordes sutiles) y el mismo comportamiento responsivo (agrupación en menú de 3 puntos en móvil).
- Si necesitas un nuevo tipo de acción o icono, añádelo al diccionario `ACTION_CONFIG` dentro de `src/components/ui/AppActionGroup.jsx` en lugar de crear un botón personalizado en el componente de la tabla.

## 44. Botones de Acción en PageHeader — Homogeneidad Visual Obligatoria (Golden Rule)
- **Todos los botones de acción de la cabecera (`PageHeader`) de cualquier pantalla DEBEN usar las clases `gcp-btn-primary` o `gcp-btn-secondary` del sistema de diseño.** Nunca se crearán botones con estilos `inline` propios (padding, background, border, color) en el header.
- **Posicionamiento**: Los botones de acción primaria y secundaria siempre estarán en la cabecera fija (`PageHeader`), a la derecha. Ningún botón de acción principal (crear, exportar, librerías) puede vivir dentro de la tabla o debajo del buscador.
- **Jerarquía de variantes**:
  - Acción principal (crear, publicar, confirmar) → `gcp-btn-primary` (fondo azul corporativo)
  - Acciones secundarias (exportar, ver librería, ver borrador) → `gcp-btn-secondary` (borde sutil, texto oscuro)
  - Acciones de vista o navegación → `gcp-btn-secondary` con color `var(--color-primary)` para destacarlas ligeramente.
- **Tamaño y espaciado estándar**: `padding: 0.5rem 1rem`, `fontSize: 0.875rem`, `fontWeight: 500` (primario) / `600` (secundario que da contexto de navegación), `borderRadius: 6px`. Nunca usar padding mayor a `1.25rem` horizontal ni `0.75rem` vertical en headers.
- **Regla de comunicación entre PageHeader y módulos internos**: Si un botón del PageHeader necesita controlar el estado de un módulo hijo (p.ej., abrir un drawer en `MasterCatalogTable`), se DEBE usar un `CustomEvent` dispatched en `window` y escuchado con `addEventListener` en el módulo hijo. No se levantará el estado al padre ni se usarán callbacks de props complejas.

## 45. Layout de PageHeader y Responsividad del Subtítulo (Golden Rule)
- **El subtítulo NUNCA debe compartir la misma fila/columna compitiendo por espacio con los botones de acción.** Cuando hay varios botones a la derecha, comprimen la columna izquierda y provocan que el subtítulo se aplaste y rompa en múltiples líneas.
- **Implementación obligatoria:** La estructura del `PageHeader` debe asegurar que:
  1. El Ícono y Título ocupan la zona superior izquierda.
  2. Los Botones de Acción ocupan la zona superior derecha.
  3. El Subtítulo se sitúa en una **fila independiente** en la parte inferior, ocupando todo el ancho horizontal disponible bajo el título y los botones.
- **Alineación Visual:** En vista de escritorio, el subtítulo debe estar alineado visualmente con el texto del título (inyectando un offset izquierdo que compense el ancho del ícono y su margen, por defecto `calc(48px + 1rem)`), siempre que haya un ícono presente.
- **Responsividad (Móvil `< 768px`):** El Header debe colapsar en una única columna, respetando estrictamente este orden de apilamiento vertical:
  1. Ícono + Título (arriba).
  2. Subtítulo (en medio, reiniciando su offset izquierdo a `0` para usar todo el ancho).
  3. Botones de Acción (abajo, estirándose para ocupar todo el ancho, `width: 100%` con los botones haciendo *wrap* o adaptándose).

## 46. Taxonomía y Esquema de Variantes (Golden Rule)
Toda variante dentro del arreglo `variants` de un producto (Aplicable ÚNICAMENTE a la categoría "Peptides") debe pertenecer a un 'Péptido Canónico' (con un `canonicalId` único transversal a todos los proveedores) y debe cumplir estrictamente con el siguiente esquema:
1. `supplierId` y `supplier`: Identificación clara del proveedor.
2. `strength` / `dosage`: Dosis del producto (ej. 2mg, 5mg, 50mg).
3. `presentation`: Formato físico del producto (ej. `vial`, `prefilled_pen`, `nasal_spray`, `tablet`).
4. `unit_price`: Precio unitario base.
5. `cost_tiers`: Un objeto con exactamente 4 niveles de precios de coste por volumen: `cost_10`, `cost_20`, `cost_50`, `cost_100`.

## 47. Cabeceras de Tabla Dinámicas en Una Sola Línea (Golden Rule)
- **El texto de las cabeceras (headers) de cualquier tabla NO debe romperse nunca en múltiples líneas.** 
- **Implementación obligatoria**: Toda cabecera de tabla debe utilizar la propiedad CSS `white-space: nowrap` junto con `text-overflow: ellipsis` y `overflow: hidden`. Para evitar que el texto desaparezca rápidamente en pantallas estrechas, se debe utilizar `font-size: clamp(...)` (por ejemplo, `clamp(0.6rem, 0.8vw, 0.75rem)`) para escalar el tamaño de la fuente dinámicamente antes de truncarse.
- **Componente**: Esto aplica para `DataTable` u otras tablas en la plataforma.

## 48. Arquitectura de Filtros en Mobile — Two-Level Bottom Sheet (Golden Rule)

**Aplica a TODAS las pantallas del admin, doctor, patient y wholesaler panels que tengan filtros en mobile.**

La experiencia de filtrado en mobile NUNCA debe mostrar todos los valores de todos los grupos de filtros simultáneamente. Con 10 Categorías + 12 Goals + 10 Presentaciones + Proveedores, el usuario procesaría 30+ controles a la vez, lo cual es inaceptable.

### Arquitectura obligatoria: dos niveles en UN ÚNICO bottom sheet

**Nivel 1 — Vista de grupos (default):**
- Filas compactas de `min-height: 56-60px`, una por dimensión de filtro.
- Cada fila muestra: `[Nombre del grupo]` a la izquierda + `[Resumen]  ›` a la derecha.
- Resúmenes: `Any` (sin selección), `Nasal Spray` (1 opción), `3 selected` (>1 opción).
- Grupos activos muestran el resumen en navy/primary + fila con fondo levemente tintado.

**Nivel 2 — Vista de detalle (al tocar un grupo):**
- El contenido del MISMO bottom sheet se sustituye en el lugar. **NUNCA abrir un segundo bottom sheet encima del primero.**
- Cabecera: `← [Nombre del grupo]   ×`
- Opciones como chips: navy fill + checkmark cuando están seleccionados, borde gris cuando no.
- Multi-select soportado; mínimo touch target 44×44px.
- Counts visibles SOLO cuando `count > 0`. Nunca mostrar `()`. Si el count es 0: chip griseado, borde discontinuo, `disabled`.

### Estado pendiente (pending state) — Golden Rule
- **Las selecciones NO se aplican chip a chip ni grupo a grupo.**
- Existe un estado interno `pendingValues` que acumula todos los cambios.
- Solo al tocar "Show X Products" se hace commit de `pendingValues` → se llaman todos los `fo.onChange()` → se cierra el sheet → los resultados se actualizan.
- Esto elimina refetches innecesarios al servidor durante la configuración de filtros.

### Trigger button — Golden Rule
```
[ ⚙ Filters   [2] ]   ← botón full-width, 44px height
```
- Ocupa el 100% del ancho disponible.
- Badge = número de GRUPOS con al menos una selección activa (no suma total de valores).
- Estado activo: borde navy, texto navy, icono navy.

### CTA del footer — Golden Rule
El footer sticky del bottom sheet SIEMPRE debe tener:
- **Izquierda:** `Clear All` (deshabilitado si no hay selecciones pendientes)
- **Derecha:** CTA primario dinámico:
  - `Show 6 Products` — cuando hay resultados (>1)
  - `Show 1 Product` — cuando hay exactamente 1 resultado
  - `No Products Found` — cuando count = 0 (CTA deshabilitado)
  - **NUNCA:** `Apply Filters` — este texto genérico no da contexto al usuario.

### Implementación de referencia
- Componente: `src/components/ui/MobileFiltersSheet.jsx`
- Trigger: `src/components/ui/MobileFiltersSheet.jsx` (export `MobileFilterTrigger`)
- CSS: `src/styles/mobile.css` (clases `mfs-*` y `mft-*`)
- Integración: `src/components/ui/DataModule.jsx` (props `filterOptions`, `resultCount`, `onClearAll`)

### Especificaciones técnicas mínimas
- Sheet: `max-height: min(92vh, 700px)`, `border-radius: 20px 20px 0 0`
- Animación: `translateY(100%) → translateY(0)`, `cubic-bezier(0.32, 0.72, 0, 1)`, 320ms
- Backdrop: `rgba(0,0,0,0.48)` con transición suave
- iOS safe area: `padding-bottom: env(safe-area-inset-bottom)`
- `z-index`: overlay 500, sheet 501 (por encima de la bottom nav)
- `document.body.style.overflow = 'hidden'` cuando el sheet está abierto
- Cierre: × button (siempre visible), tap en backdrop, tecla Escape
- El body scroll se previene cuando el sheet está abierto

### Chips activos en pantalla principal (fuera del sheet)
- Los filtros aplicados permanecen visibles debajo del trigger como chips removibles.
- Scroll horizontal en el área de chips (no wrapping vertical).
- `Clear all` disponible al final de los chips activos.
- Eliminar un chip individual aplica inmediatamente sin abrir el sheet.

## 49. Máximo 3 Acciones Visibles por Fila en Desktop/Laptop (Golden Rule — Regla de los Tres Puntos ⋯)
- **En cualquier tabla o componente tabular en escritorio/laptop, la columna de acciones DEBE limitar las acciones directas visibles a un máximo de 3.**
- Se debe utilizar siempre `<AppActionGroup maxVisible={3} actions={[...]} />`.
- **Comportamiento forzado**:
  - Las **primeras 3 acciones principales** se muestran como iconos de acción directa.
  - Todas las acciones adicionales (partiendo de la 4ª acción en adelante) **DEBEN agruparse automáticamente en un menú desplegable de tres puntos (`⋯` / `MoreHorizontal`)**.
- **Beneficios UX**: Evita el desbordamiento horizontal de celdas en portátiles, mantiene el ancho de la columna de acciones compacto (≤130px), y garantiza una interfaz ultra limpia y corporativa sin importar cuántas acciones secundarias tenga un registro.

## 50. Arquitectura de Tarjetas Móviles (Mobile-First Card Architecture — Golden Rule)
- **Toda tarjeta móvil en la plataforma DEBE seguir una estructura equilibrada y ergonómica de 5 zonas**, evitando estrictamente el amontonamiento asimétrico a la izquierda (*left-clumping*) y el vacío en la botonera de acciones.
- **Anatomía Estándar de la Tarjeta Móvil**:
  1. **Contenedor Elevado e Independiente**:
     - Cada elemento es una tarjeta blanca independiente (`background: #ffffff`, `border: 1px solid #e2e8f0`, `border-radius: 12px`, `box-shadow: 0 2px 6px rgba(0,0,0,0.05)`, `margin-bottom: 12px`).
     - Opcional: franja semántica de color en el borde lateral izquierdo para indicar estado o prioridad clínica (verde = Prioridad A / Activo, ámbar = Prioridad B / Pendiente, azul = Prioridad C / Cotizado).
  2. **Cabecera Equilibrada (Patrón Z — Anti Left-Clumping)**:
     - **Esquina Superior Izquierda**: Identidad principal del registro (Título o Nombre en negrita `0.95rem`, ID con `CopyableId`, indicador de salud o completitud).
     - **Esquina Superior Derecha**: Badge de tipo o estado (`FINISHED`, `BULK API`, `Active`, `Rx Approved`) y botón de apertura o expansión `▼`. **Prohibido dejar la esquina superior derecha vacía**.
  3. **Fila Única de Metadatos (Unified Metadata Strip)**:
     - **Prohibido apilar 3 o 4 micro-filas cortadas verticalmente a la izquierda**.
     - La categoría, el formato/presentación y las etiquetas complementarias deben agruparse en **una sola línea fluida** con separadores sutiles (`•`) o píldoras compactas (ej. `[clinical_supplies] • 1 Var (1 Vial) • 🧬 TrichoTest™ C`).
  4. **Cuadrícula de Datos Operativos (Mini-Grid de 2 Columnas)**:
     - Para datos operacionales y transaccionales (Proveedor y Estado, Médico y Paciente, Duración y Fases, Monto y Moneda).
     - Etiqueta en mayúsculas micro (`0.65rem`, color atenuado) y valor legible en semibold con alto contraste.
  5. **Botonera Táctil Ergonómica (Thumb-Zone Action Bar — 100% Ancho)**:
     - **Prohibido colocar 2 o 3 iconos pequeños (32px) aislados a la izquierda dejando el 70% del ancho derecho vacío**.
     - La botonera inferior DEBE ocupar el 100% del ancho de la tarjeta (`width: 100%`, `display: flex`, `gap: 8px`):
       - **Acción Primaria**: Botón principal expansible (`flex: 1`, altura táctil ≥38-44px, con icono y texto claro, ej. `[📚 Offers & Pricing]`, `[📋 Ver Prescripción]`, `[⚡ Procesar]`).
       - **Acción Secundaria**: Botón contextual rápido con icono y label (ej. `[🪄 Enrich]`, `[✏️ Editar]`).
       - **Menú de Opciones (`•••`)**: Menú desplegable para acciones de baja frecuencia (`Add to Workspace`, `Archivar`, `Clonar`, `Compartir`).
  6. **Divulgación Progresiva (Progressive Disclosure)**:
     - Detalles avanzados (BOM de compuestos, tablas de dosis, desgloses de precios por escala) permanecen colapsados por defecto y se revelan suavemente al pulsar la tarjeta o el chevron mediante `expandableRender`.
- **Componentes de Referencia**:
  - `src/components/admin/catalog/components/CatalogMobileCard.jsx` (Catálogo Maestro)
  - `src/components/admin/catalog/components/MobileGenomicsCard.jsx` (Matriz Genómica)
  - `src/components/ui/MobileRecordCard.jsx` (Renderizador universal de `DataTable`)

## 51. Auto-Commit y Auto-Push Obligatorio (Zero-Manual-Deploy Rule)
- **Siempre que el asistente concluya un bloque de trabajo, corrección o funcionalidad aprobada por el usuario**, DEBE realizar de forma proactiva y automática el ciclo de sincronización en Git:
  1. `git add -A`
  2. `git commit -m "feat/fix(...): descripción precisa"`
  3. `git push origin main`
- **Propósito**: Dispara instantáneamente el pipeline optimizado de GitHub Actions en segundo plano sin que el usuario tenga que solicitarlo o recordarlo. Nunca dejes cambios aprobados pendientes de push en local.

## 52. Ingesta Clínica de Prescripciones y Validación de Etiquetas (EU GMP Integrity Rule)
- **Cero Contaminación Cruzada en Recetas Multifase**: Cuando una prescripción contenga múltiples frascos, fases o momentos de administración (ej. Mañana vs Noche, o Fase 1 vs Fase 2), cada fase DEBE tener su propio bloque completamente aislado de posología, lote, duración y excipientes. Prohibido arrastrar las instrucciones de la Fase 1 a la Fase 2.
- **Extracción Universal de Principios Activos (`apis` / `items` / `activeIngredients` — Invariante de Contenido)**:
  - Está terminantemente prohibido que una etiqueta farmacéutica se imprima con textos placeholder como `• Personalized Compounded Active Formula` o `Active Compounded Formulation` cuando la prescripción tiene ingredientes en cualquiera de sus estructuras (`formulationBlocks[].items`, `phases[].apis`, `parts[].ingredients`, `rx.items`, `rx.activeIngredients`, `rx.compounds` o `rx.prescriptionLines`).
  - Todo generador de etiquetas (`getPharmapolisLabelsForPrescription`, `usePrescriptionData`) DEBE usar los extractores canónicos (`extractCleanApisFromSource` y `extractVehicleFromSource`) para separar automáticamente los principios activos reales de los vehículos galénicos (`TrichoSol™`, `TrichoOil™`, `Pentravan®`, cápsulas vegetales) e inyectar siempre el arreglo `apis` limpio y el campo `vehicle` en cada etiqueta.
- **Auto-Reparación Obligatoria de `rx.pharmacyLabels` (Self-Healing Priority 0 Invariant)**:
  - Nunca confiar ciegamente en `rx.pharmacyLabels` guardado en Firestore como única fuente sin validación. Si un registro de `rx.pharmacyLabels` contiene placeholders, carece de `apis`, o presenta volúmenes/vehículos corruptos (como `"90 Capsules"` o `"Oral Route"` en una fórmula tópica), el sistema DEBE auto-reparar (`self-heal`) los ingredientes, vehículo, volumen y vía cruzándolos en tiempo real con `rx.formulationBlocks` / `rx.phases` / `rx.parts`, preservando únicamente las ediciones manuales legítimas del usuario (como nombre de médico, clínica o licencia).
- **Coherencia Estricta entre Vía de Administración, Vehículo y Advertencias (`CAUTION`)**:
  - Jamás mostrar vehículos de cápsulas orales ni advertencias `FOR ORAL ADMINISTRATION ONLY` en formulaciones de uso tópico o capilar (`Topical Solution`, `Topical Oil`, `TrichoSol™`, `TrichoOil™`, `apply onto the scalp`, `massage`, `wash with shampoo`). Las fórmulas capilares/tópicas DEBEN mostrar siempre `CAUTION: FOR TOPICAL SCALP USE ONLY • KEEP OUT OF REACH OF CHILDREN`.
- **Aritmética Obligatoria de Unidades y Preservación de Volumen Líquido (Posology & Volume Math)**:
  - Nunca asumir cantidades por defecto (como "90 cápsulas" o "1 cápsula diaria") ni sobrescribir volúmenes líquidos (`100 mL`, `30 mL`, `50 g`) con conteos de cápsulas.
  - Si el bloque o fase define un volumen en `mL` o `g` (o la forma galénica es solución, aceite, espuma, loción o crema), se DEBE respetar íntegramente dicho volumen neto (`100 mL`, `30 mL`).
  - Para formas sólidas orales (cápsulas/comprimidos), las unidades totales DEBEN calcularse matemáticamente: `Unidades = (Tomas al día) × (Días de tratamiento)`. Ejemplo: 2 tomas/día × 60 días = **120 cápsulas (2 Meses)**.
- **Coherencia Temporal Regulatoria (EU GMP)**:
  - La fecha de fabricación o dispensación (`Mfg Date`) NUNCA puede ser anterior a la fecha en que el médico firmó la receta (`Prescription Date`). Fabricar una fórmula magistral individualizada antes de la fecha de la receta es una infracción regulatoria grave.
  - La fecha de caducidad (`Exp Date`) debe calcularse hacia adelante a partir de la fecha real de dispensación/elaboración (típicamente +1 año).
- **Fidelidad de Excipientes y Requisitos de Formulación**:
  - Si la prescripción estipula requisitos como *"Vegetable capsules. Gluten-free, lactose-free, colorant-free, and without unnecessary additives"*, este texto DEBE vincularse fielmente al campo `base` / `vehicle` de la etiqueta (solo para fórmulas orales en cápsulas). Prohibido reemplazarlo por textos genéricos como *"Micronized Compounded Hard Capsules Base"*.
- **Atribución Médica Exacta, Sin Clínica por Defecto en Etiquetas y Aislamiento de Firebase**:
  - En informes genómicos o diagnósticos (como TrichoTest de Fagron), identificar siempre al médico prescriptor u ordenante real indicado en el informe con su número de licencia, limpiando cualquier prefijo redundante (`License: License:` → `License:`).
  - **Sin Clínica por Defecto en Etiquetas Impresas (`showClinicOnLabel: false` por defecto)**: En todas las etiquetas farmacéuticas generadas por el sistema, **por defecto NUNCA se incluye el nombre de la clínica**, mostrándose únicamente el nombre del médico prescriptor y su licencia (`Rx: Dr. ... • (License: ...)`). El campo de clínica en la etiqueta es 100% opcional y solo se imprime si el operador lo añade explícitamente en el estudio de etiquetas (`showClinicOnLabel: true`).
  - **Aislamiento de Ediciones de Clínica en Label Studio**: Si en la pantalla de etiquetas (`PharmacyLabelsModal` / `labelsRepository`) se edita o se borra el nombre de la clínica, dicho cambio se aplica exclusivamente al objeto de la etiqueta (`pharmacyLabels[]`) y **NUNCA debe sobrescribir ni alterar la clínica asociada al médico o a la prescripción en Firebase** (`users`, `clinics`, `treatingClinic`, `treatingDoctor`).

## 53. Integridad Tipográfica y Prohibición de Solapes en Etiquetas Farmacéuticas (Zero-Overlap Label Invariant — Golden Rule)
- **Prohibición Total de Solapes Verticales (Zero-Overlap Invariant)**:
  - En ninguna etiqueta farmacéutica (SVG o PDF, Delivery o Standard) se permite que un bloque de texto colisione o solape con otro bloque, línea divisoria o pie de página regulatorio.
  - En la **Columna Izquierda (bajo el QR)**, está prohibido apilar bloques redundantes que provoquen cortes contra la barra azul inferior: solo se muestran `NET CONTENT` y `STORAGE CONDITIONS` (el lote `Batch` ya figura en el pie de página).
  - El contenedor de instrucciones de uso / posología (`posBox`) DEBE tener un **tope estricto de seguridad (Hard Clamp)**:
    `posBoxY + posBoxHeight <= maxPosBoxBottom` (donde `maxPosBoxBottom = bCautionDividerY - 12px`).
  - Bajo ninguna circunstancia `posBox` puede cruzar hacia abajo sobre la advertencia de precaución (`CAUTION: FOR ... USE ONLY`) o la firma del médico (`Rx: Dr...`).
- **Escalado Responsivo por Tiers de Altura de Etiqueta**:
  - Toda etiqueta debe ajustar dinámicamente sus tamaños tipográficos y saltos de línea según la relación de aspecto física del lienzo:
    1. **Standard Height (HEIGHT ≥ 850 px, ej. 75×45 mm / 900 px canvas)**: Tipografía generosa (ingredientes 25–34 px, posología 21–28 px).
    2. **Medium Height (HEIGHT 720–850 px, ej. 100×50 mm / 750 px canvas)**: Tipografía calibrada (ingredientes 21–28 px, posología 18–23 px).
    3. **Short Height (HEIGHT < 720 px, ej. 90×38 mm / 633 px canvas)**: Tipografía compacta (ingredientes 19–25 px, posología 17–21 px).
- **Estructuración Inteligente de Columnas para Principios Activos (1 Columna para 1–3 APIs, 2 Columnas para ≥ 4 APIs)**:
  - Para **1 a 3 principios activos (APIs)**, se DEBE renderizar en **una sola columna de ancho completo** con tipografía grande (`26–34 px`), evitando partir en dos líneas concentraciones complejas como `Prostaquinon™ 3% (30 mg/mL)`.
  - Cuando una prescripción contenga **4 o más principios activos (APIs)**, deben renderizarse en una cuadrícula clínica estructurada a **dos columnas** con viñetas individuales (`• Nombre Dosis`), maximizando la legibilidad y ahorrando altura vertical.
  - El resaltador de dosis (`renderIngredientLine`) DEBE destacar en azul clínico (`#0284c7`) tanto concentraciones simples (`10 mg/mL`) como compuestas con paréntesis (`3% (30 mg/mL)`).
- **Idioma Estándar Obligatorio**:
  - Todas las etiquetas, textos de posología, encabezados, advertencias, especificaciones técnicas y hojas de lote A4 DEBEN generarse **exclusivamente en inglés**.
- **Márgenes de Seguridad para Guillotina (Bleed Safety)**:
  - El pie de página con fechas (`Mfg`, `Exp`, `Batch`) DEBE mantener siempre un margen de guarda mínimo de 4–5 mm respecto a la línea de corte inferior para evitar amputaciones por tolerancia de cuchilla.

## 54. Regla Canónica de Ingesta de Catálogo y Separación de Páginas para APIs (Golden Rule)
- **Unicidad Canónica de Producto (Single Entity Golden Rule)**:
  - Jamás fragmentar un producto en la base de datos por dosis, volumen o presentación (ej. NO crear `retatrutide-5mg`, `retatrutide-10mg`, `pt-141-standard`, etc.).
  - Cada péptido o molécula activa DEBE ser un único documento canónico en Firestore (`products/{slug}`), diferenciado exclusivamente a través de su matriz de variantes (`variants[]`).
  - El nombre (`name`) y título del producto NUNCA deben incluir dosis o volumen (ej. usar siempre "Oxytocin", no "Oxytocin 10 UI / 2 mL").
- **Deduplicación Estricta en Búsqueda y Algolia (Single Search Entry Rule)**:
  - Todo producto debe tener `canonicalKey` y `canonicalName` normalizados en Firestore y sincronizados en el índice `products` de Algolia.
  - En la barra de búsqueda global y sugerencias de autocompletado, cada principio activo debe aparecer **EXACTAMENTE UNA SOLA VEZ** (ej. "Retatrutide"), evitando fragmentaciones entre viales y polvo API.
- **Páginas Públicas Distintas para Producto Terminado vs API a Granel (Product vs API Page Separation)**:
  - Los **productos terminados** (viales clínicos, plumas precargadas, sprays intranasales, cápsulas orales) están orientados a médicos y pacientes: posología semanal, titulación clínica, guías de reconstitución (mL BAC water), hitos biológicos a 90 días y emisión de prescripciones.
  - Las **materias primas API a granel** (Bulk Lyophilized API Powder en gramos o kilogramos) están dirigidas a farmacias de formulación magistral, laboratorios analíticos y CDMOs. Su contenido es estrictamente químico y regulatorio:
    - CAS Number, Fórmula Molecular, Peso Molecular y Estructura Química.
    - Especificaciones analíticas de CoA: Pureza HPLC (≥98.5% / ≥99%), Espectrometría de Masas (MS), Rotación Óptica $[\alpha]_D^{20}$, Disolventes Residuales (TFA/Acetonitrilo), Contenido de Agua Karl Fischer (<5%) y Endotoxinas bacterianas (<5 EU/mg).
    - Guía de Solubilización y Compatibilidad galénica (tampones de pH, compatibilidad con filtros PES 0.22 µm).

## 55. Formato Universal de Fechas en Tablas (GCP Two-Line Standard — Golden Rule)
- **Prohibición de Truncamiento**: Bajo ninguna circunstancia una fecha en una tabla puede aparecer cortada como `Oct 12, 20...` o `08/10/2...`.
- **Estructura Estándar de 2 Líneas (Google Cloud Style)**:
  - Línea 1 (Fecha): Día Mes Año en texto destacado (ej. `12 Oct 2026`), peso semi-bold (`fontWeight: 600`), color `#1e293b`.
  - Línea 2 (Hora / Estado Relativo): Hora en formato 24h o UTC en texto secundario (ej. `14:32`), color `#94a3b8` y tamaño `0.68rem`.
- **Cero Ruido de Iconos en Celdas de Fecha**: Está terminantemente prohibido incluir `<Calendar size={12} />` en cada fila de una tabla. El encabezado de la columna ya indica "Date". El icono solo consume 18–20px de ancho horizontal útil que provoca que el texto se trunque.
- **Ancho Mínimo de Columna**: Toda columna de fecha en definiciones de `columns` de `DataTable` DEBE tener un ancho mínimo asignado de entre `14%` y `16%` (o mínimo `110px` fijos) con `white-space: nowrap`.

## 56. Botón e Ícono Universal para Navegación a Páginas Públicas de Detalle (Universal ExternalLink — Golden Rule)
- **Consistencia Visual Absoluta**: Para navegar a la página pública o dossier de detalle de cualquier entidad (paciente `/lab/[code]`, prescripción `/rx/[code]`, protocolo `/proto/[slug]`, producto `/p/[slug]`), se DEBE utilizar siempre el **mismo componente e icono estándar**:
  - **Ícono**: `ExternalLink` (`size={12}` o `size={13}`).
  - **Etiqueta**: `Dossier` (para expedientes médicos/prescripciones) o `View ↗` / `Detail` (para protocolos/productos).
  - **Estilo visual**: Botón tipo pill Google Cloud con fondo `#ffffff`, borde sutil `#dadce0`, texto y flecha azul `#1a73e8`, con apertura en pestaña nueva (`target="_blank" rel="noopener noreferrer"`).
- **Presencia Incondicional en Todas las Filas**: Este botón de enlace de detalle DEBE existir en **todas las filas de la tabla**, independientemente de si el registro está en estado `Draft`, `Pending`, `Approved` o `Completed`.
- **Cero Sustitución de Botones**: Si una fila requiere una acción contextual transitoria (como firmar `Sign` o compartir `Share WhatsApp`), dicha acción se sitúa *al lado* del botón de detalle, pero NUNCA debe reemplazarlo ni ocultarlo. El operador siempre debe tener acceso en 1 clic a la vista pública.

## 57. Iconografía Monocromática Estándar en Quick Actions y Toolbars (GCP Enterprise UX — Golden Rule)
- **Reposo Monocromático (Idle / Default State)**:
  - En barras de herramientas fijas, docks inferiores y menús de acciones rápidas, **TODOS los iconos secundarios deben renderizarse en gris corporativo neutro (`#5f6368` / `#475569`)** sobre botones de fondo blanco `#ffffff` y borde `#dadce0`.
  - **Prohibido el efecto arcoíris**: Queda prohibido hardcodear iconos verdes, morados o amarillos en reposo en la barra de acciones rápidas (ej. no poner `ShieldCheck color="#16a34a"` o fondos de color permanente en botones secundarios).
- **Botón Primario Único (Single Primary CTA)**:
  - Solo UN botón primario puede tener fondo sólido de acento corporativo (`#1a73e8` o `var(--color-primary)`) con texto e icono blancos (ej. `+ Import Data / New Rx`).
- **Color Semántico Exclusivo para Interacción (:hover) y Badges**:
  - Los acentos semánticos (verde para WhatsApp, violeta para IA, rojo para peligro) solo deben manifestarse:
    1. Al pasar el cursor (`:hover`), donde el borde y el icono se iluminan sutilmente con el color de la acción.
    2. En badges de estado (`<StatusBadge />`), los cuales representan estado del sistema, no acciones.

## 58. Estándar Apple Glassmorphism para Docks y Stickers Flotantes Inferiores (Golden Rule)
- **Efecto Cristal Translúcido Apple (macOS / iOS Liquid Glass Standard)**:
  - Todas las barras y docks de acción flotantes inferiores (ej. pie fijo de `/rx/[code]`, dock de `/dr/[slug]`, barra flotante de Account Manager) DEBEN renderizarse con la firma visual de cristal esmerilado de Apple:
    - **Fondo translúcido**: `background: rgba(255, 255, 255, 0.78);` en modo claro (o `rgba(15, 23, 42, 0.82)` en modo oscuro).
    - **Desenfoque y saturación obligatoria**: `backdrop-filter: blur(24px) saturate(190%);` y `-webkit-backdrop-filter: blur(24px) saturate(190%);`. La saturación al `190%` es obligatoria: evita que el vidrio se torne lechoso o grisáceo y potencia la vivacidad de los colores que circulan por debajo.
    - **Bisel especular de luz reflejada (Specular Edge Highlight)**: `border: 1px solid rgba(255, 255, 255, 0.85);` acompañado de `outline: 1px solid rgba(203, 213, 225, 0.4);` y el reflejo superior interno `inset 0 1px 1px 0 rgba(255, 255, 255, 0.95);`.
    - **Sombra volumétrica suave**: `box-shadow: 0 16px 36px -4px rgba(15, 23, 42, 0.12), 0 4px 12px rgba(15, 23, 42, 0.05);`.
    - **Geometría en cápsula**: `border-radius: 9999px;` con `padding: 7px 14px;` o `8px 16px;`.
- **Garantía Innegociable de Contraste y Nitidez Tipográfica ("Legibilidad Cristalográfica")**:
  - Está prohibido usar textos grises desvaídos o con opacidad reducida sobre el vidrio.
  - Títulos y nombres de paciente/médico: `#0f172a` sólido, peso `700`, `letter-spacing: -0.01em`.
  - Códigos de referencia (#RX-..., PO-...): `#0284c7` azul zafiro, peso `700`, monoespaciado.
  - Botones secundarios interiores: `background: rgba(255, 255, 255, 0.85);`, `backdrop-filter: blur(10px);`, borde `rgba(203, 213, 225, 0.85)`, texto `#1e293b` y sombra interna `inset 0 1px 0 rgba(255, 255, 255, 0.9)`.
  - Botones primarios (CTA): Gradiente refinado (`linear-gradient(180deg, #1a73e8 0%, #1557b0 100%)`) con brillo interior superior `inset 0 1px 0 rgba(255, 255, 255, 0.25)` y sombra `0 2px 6px rgba(26, 115, 232, 0.35)`.
  - Menús desplegables ascendentes: `background: rgba(255, 255, 255, 0.88);`, `backdrop-filter: blur(24px) saturate(190%);`, `border-radius: 16px;`, borde `1px solid rgba(255, 255, 255, 0.85);`.
- **Adaptabilidad Móvil (< 768px)**:
  - En smartphones el dock no flota con márgenes laterales: se ancla a la base con `border-radius: 20px 20px 0 0;`, `border-top: 1px solid rgba(255, 255, 255, 0.9);`, fondo `rgba(255, 255, 255, 0.86);` y padding que respeta `env(safe-area-inset-bottom, 0px)`.

## 59. Floating Sticky Monograph Footer — Golden UX Standard for Public Detail & Collection Pages
- **Homogeneización Absoluta de la Barra Flotante Inferior**:
  - Toda página pública de monografía de producto (`/p/[slug]`), monografía de materia prima API (`/raw/[slug]`) y páginas de colecciones de marca o categorías (`/brand/[slug]`, `/c/[slug]`) DEBE implementar la misma barra inferior adhesiva y ergonómica (Sticky Floating Footer).
- **Estructura Estándar de la Barra (Pattern Z — Izquierda a Derecha)**:
  1. **Zona Izquierda (Identidad y Estado)**:
     - Badge de tipo (ej. `[CLINICAL MONOGRAPH]`, `[RAW API]`, `[COLLECTION]`).
     - Título del producto o colección en semibold (`#0f172a`), acompañado de dosis o subtítulo clínico (ej. `Retatrutide • 10 mg (Vial)`).
     - Punto de pulso verde de estado (`Verified Active Lot` o `Direct Ingestion`).
  2. **Zona Derecha (Navegación e Interacción de Alto Valor)**:
     - **Contador de Secciones**: Botón interactivo que SIEMPRE se rotula como **`Sections N/M`** (nunca `Tabs`), que abre el drawer o navegador de secciones.
     - **Atlas AI Assistant Button**: Botón con badge de créditos o estado (ej. `[Atlas AI 5/5]`), que abre `PublicAtlasAIDrawer` precargado con el contexto exacto del producto o colección actual. Prohibido duplicar el botón de Atlas AI en la cabecera superior.
     - **Botón Primario (Inquire)**: CTA principal en gradiente de acento (ej. `Inquire Product →` o `Inquire Collection →`), que abre el drawer institucional `PublicInstitutionalInquiryDrawer` con el producto/colección inyectado automáticamente.




## 60. Máximo Aprovechamiento y Distribución Vertical en PDFs (Golden Rule)
- **Nunca comprimas la información en la mitad superior de una página dejando grandes espacios en blanco abajo.**
- Todo documento PDF generado en la plataforma (prescripciones clínicas, guías de nutrición y meal plan, monografías, consentimientos, albaranes, catálogos) DEBE distribuir proporcionalmente sus bloques y tarjetas a lo largo de toda la altura imprimible de la hoja A4 (842 pt).
- **Proporción y Legibilidad Ejecutiva**:
  - Las tarjetas, tablas, cajas y filas deben contar con alturas y espaciados generosos (`lineHeight` cómodo, paddings amplios, fuentes entre 6.5 pt y 8.5 pt para lectura óptima).
  - El contenido debe extenderse de forma homogénea desde la cabecera (Y ≈ 815 pt) hasta la banda inferior antes del pie de página (Y ≈ 50–90 pt), evitando el aspecto de borrador o texto apretado.
- **Codificación y Compatibilidad WinAnsi**:
  - En `pdf-lib`, usar siempre caracteres compatibles con el estándar WinAnsi (evitando emojis o caracteres de 4 bytes que disparan errores 500 al renderizar; usar en su lugar identificadores claros como `[GREEN]`, `[STEP 1]` o flechas ASCII `->`).

## 61. Zero-Overlap PDF Architecture & Safe Coordinate Math (Golden Rule)
- **Prohibido colocar dos textos dinámicos o largos en la misma coordenada Y sin partición acotada (`maxWidth`).**
  - Si dos elementos comparten la misma línea horizontal (por ejemplo, una etiqueta a la izquierda y un badge o valor numérico a la derecha):
    1. El elemento de la derecha debe calcular su posición fija: `xRight = totalWidth - rightMargin - textWidth`.
    2. El elemento de la izquierda DEBE especificar explícitamente `maxWidth: xRight - leftX - padding`.
    3. Nunca confiar en que una cadena "no será tan larga": cualquier variación en el texto provocará un solapamiento destructivo.
- **Líneas Dedicadas para Metadatos Semánticos**:
  - En tarjetas técnicas y monografías (como formulaciones de cápsulas magistrales), los metadatos clínicos (posología, vehículo/excipientes, indicaciones de ADN/targets) DEBEN residir cada uno en su propia línea vertical con espaciado no menor a `9-11 pt`. Nunca intentar meter múltiples frases descriptivas en una sola línea.
- **Contención Estricta de Cajas y Opciones Multilínea**:
  - Toda caja de directivas u opciones (por ejemplo, selección de modalidad médica con checkboxes) debe contar con una altura proporcional a sus líneas calculadas (`height >= headerOffset + numOptions * optionLineHeight`).
  - Las descripciones subordinadas deben renderizarse en su propia línea inferior sangrada con `maxWidth` acotado, evitando que el texto salte y cuelgue por fuera del borde inferior del contenedor.
- **Banners de Notificación estilo Google Cloud**:
  - Todo aviso o callout al paciente/médico debe implementarse con formato Google Cloud Console: banda de acento vertical izquierda (3-4 pt), fondo sutil tintado (`#e8f0fe`), titular en negrita y cuerpo de texto descriptivo con altura suficiente (`height: 26-28 pt`), evitando títulos infinitos en una sola línea que se cortan en el margen derecho.

## 62. Importación Automática de Informes 24Genetics → Motor Clínico Atlas (Golden Rule)
- **Regla general**: Cada vez que se importe un informe de Nutrigen de 24Genetics (PDF de Nutrition 2.0 o similares), Atlas DEBE:
  1. **Extraer TODOS los genotipos** presentes en ese informe específico (cada sección "GenotypeGene" → gen + genotipo).
  2. **Mapear los genotipos extraídos** al formato de entrada del motor clínico (`clinicalNutrigenomicEngine.js` → `evaluateNutrigenomicProfile({ genotypes: {...} })`).
  3. **Generar automáticamente** el informe personalizado de Atlas con valor añadido:
     - 5 ejes clínicos (saciedad, metilación, glucemia, micronutrientes, sensibilidades).
     - Semáforo alimentario (verde/amarillo/rojo).
     - Protocolo de 3 cápsulas magistrales.
     - Menú semanal de 7 días.
     - Lista de compras.
     - Guía de consulta para el nutricionista.
  4. **Producir ambos formatos**: portal online interactivo (`/patient/dna-report`) Y PDF clínico (`/api/reports/24genomics-patient-pdf`).
- **Los genotipos no presentes en el informe 24Genetics** (ej. CYP4F2, CYP1A2, VDR si no aparecen) se rellenan con valores wild-type/normales por defecto (los genotipos de menor riesgo), documentando claramente cuáles fueron extraídos del informe y cuáles son defaults.
- **Cada nuevo paciente importado** debe registrarse en `PATIENT_GENOTYPE_PROFILES` y `PATIENT_DEFAULTS` dentro de `clinicalNutrigenomicEngine.js`, identificado por su `sampleCode` (ej. `G000943568`).
- **El motor DEBE generar textos clínicos condicionales** — nunca texto estático. Los hallazgos, alertas y recomendaciones deben variar según los genotipos reales del paciente (ej. MTHFR GG = "Methylation Normal" vs TT = "Severe Impairment").
- **Nunca reutilices los datos de un paciente para otro.** Cada informe es personalizado con los genotipos REALES extraídos del PDF de ese paciente concreto.

## 63. Unificación de Shell Público, ContextualSidebar y Atlas AI Global (Golden Rule)
- **Toda página pública o enlace compartido** (`/pricing/*`, `/collection/*`, `/p/*`, `/proto/*`, `/dr/*`, `/rx/*`, `/lab/*`, `/verify/*`, `/b2b/*`, `/c/*`, `/shared/*`, `/quotation/*`) DEBE usar `<PublicUnifiedHeader>` (directamente o vía los layouts canónicos en `src/components/shared/layouts/`) y `<PublicUnifiedFooter>`. **Prohibido** crear etiquetas `<header>` ad-hoc con botones propios.
- **Acciones en cabecera en orden fijo**: las acciones específicas de página se inyectan mediante `extraActions` en `PublicUnifiedHeader` manteniendo siempre la secuencia consistente: `Search ⌘K → Currency/Lang → extraActions (Share / Export / Preview PDF) → Copy Link → Atlas AI → Contact → GcpUserBadge`.
- **Atlas AI unificado**: [GlobalPublicAtlasDrawer.jsx](file:///Users/joseluiszabala/regenpept-web.nosync/src/components/shared/GlobalPublicAtlasDrawer.jsx) se monta automáticamente en todas las rutas públicas desde `GlobalClientWrapper.jsx`, y `PublicUnifiedHeader` expone siempre el disparador `Atlas AI` (`!hideAiButton`). Las páginas nuevas no deben crear drawers paralelos de Atlas AI; para enriquecer el contexto, basta emitir `window.dispatchEvent(new CustomEvent('set-public-atlas-context', { detail: ... }))`.
- **Sidebar único**: cualquier vista pública con navegación lateral o filtros laterales debe usar `<ContextualSidebar>` (`src/components/shared/public/ContextualSidebar.jsx`) en lugar de crear nuevos `*CollectionSidebar` ad-hoc.

## 64. Taxonomía de 5 Familias de Templates y 5 Bloques Comunes (Golden Rule)
- **Toda pantalla nueva o refactorizada** DEBE adscribirse a una de las **5 Familias Canónicas** de `src/components/shared/layouts/`:
  1. **Catálogos y Listas de Precios** → `UnifiedCatalogLayout` (`/pricing/*`, `/collection/*`, `/c/[id]`, `/vials`, `/proto`, `/shared/catalog/[token]`, `/b2b/lotusland`)
  2. **Fichas de Entidad / Monografías** → `EntityDetailLayout` (`/p/[slug]`, `/raw/[slug]`, `/proto/[slug]`, `/dr/[slug]`, `/nutritionist/[slug]`, `/shared/protocol/[id]`)
  3. **Documentos Transaccionales y Verificación** → `DocumentViewLayout` (`/quotation/[token]`, `/shared/quote/[token]`, `/rfq/[token]`, `/b2b/payables/[token]`, `/rx/[code]`, `/lab/[code]`, `/verify/[code]`)
  4. **Herramientas e Intake** → `ToolWorkspaceLayout` / `SplitScreenIntakeLayout` (`/calculator`, `/protocol-finder`, `/tools`, `/rx/intake`, `/checkout`, `/account-manager`)
  5. **Contenido Editorial y Legal** → `EditorialPageLayout` (`/about`, `/company`, `/compounding`, `/what-are-peptides`, `/faq/[[...topic]]`, `/blog/*`, `/privacy`, `/terms`, `/regulatory`)
- **Uso obligatorio de los 5 Bloques Comunes** (`src/components/shared/public/index.js`):
  1. `<ActionBar />`: máximo **1 CTA primario sólido**, orden fijo `[Share] → [Export] → [Copy Link] → [Atlas AI] → [Primary CTA] → [Destructive]`.
  2. `<EntitySummaryCard />`: tarjeta única para vistas Grid/Móvil (incluye `CopyableId` + `StatusBadge` + máx. 2 metadatos + precio/acción).
  3. `<FloatingActionDock />`: dock inferior único estilo Apple Glassmorphism con altura mínima táctil `44px`.
  4. `<MetadataStrip />`: grilla estándar de mini-cajas clave-valor (CAS, Pureza, Lote, Fecha, Moneda).
  5. `<TemplateSkeleton />`: skeletons acoplados al template (`catalog` | `detail` | `document`); prohibido usar spinners genéricos centrados.

## 65. Estado Global Compartido, App Switcher y Design Tokens (Golden Rule)
- **Estado persistente compartido (`PublicWorkspaceContext`)**: Toda preferencia transversal (`currency`, `lang`, borrador `rfqItems`) DEBE leerse/sincronizarse con `usePublicWorkspace()` (`src/context/PublicWorkspaceContext.jsx`) para que el usuario no pierda su divisa, idioma o selección al navegar entre `/vials`, `/pricing/*`, `/collection/*` y `/proto`.
- **Navegación cruzada (App Switcher)**: `PublicUnifiedHeader` provee el menú App Switcher (icono de 9 puntos) en todas las páginas públicas no white-label para navegar en 1 clic entre los módulos principales de Atlas.
- **Design Tokens únicos**: Todos los nuevos componentes y templates deben consumir las variables de `src/styles/design-tokens.css` (`--atlas-radius-card`, `--atlas-border-subtle`, `--atlas-shadow-card`, `--atlas-ink-primary`, `--atlas-brand-navy`, `--atlas-brand-blue`) en lugar de hardcodear radios o sombras distintas por ruta.

## 66. Tablas Dinámicas por Rol sin Columnas Vacías y Estándar Único de PDFs (Golden Rule)
- **Cero columnas vacías o bloqueadas en tablas públicas (Dynamic Columns by Session/Role)**:
  - Cuando el usuario está desconectado (`isGuest === true`), las listas de precios públicas solo deben mostrar las columnas autorizadas para invitado (ej. en tarifas B2B modulares como `/pricing/colway`, únicamente `Wholeseller (<CURRENCY>)`, omitiendo por completo `Clinic`, `Retail MSRP` y `Cost`).
  - **Prohibido** renderizar columnas con candados `[Sign In]`, placeholders `"Clinic Only"` o celdas vacías en Tabla, Tarjetas (`Cards`), Vista de Impresión (`print-only-table-wrap`), Exportación CSV/Excel o PDF. El número de columnas y sus anchos (`width` / `gridTemplateColumns`) deben recalcularse dinámicamente según el rol/sesión.
- **PDFs diferenciados por sesión/rol con diseño institucional único**:
  - Todo PDF de tarifa o catálogo generado en la plataforma (`src/lib/pdf/schedulePdfBuilder.js`, `src/utils/exportPriceSchedulePdf.js`) DEBE utilizar el sistema visual unificado `src/lib/pdf/atlasPdfChrome.js` (`drawAtlasInstitutionalHeader`, `drawAtlasKpiStrip`, `getAtlasAutoTableDefaults`, `drawAtlasGuestCtaBanner`, `applyAtlasRunningFooter`).
  - Los PDFs para invitados (`isGuest === true`) incluyen únicamente los precios públicos autorizados (`Wholeseller`) y un banner institucional de llamada a la acción para iniciar sesión; los PDFs autenticados incluyen las columnas autorizadas del rol y la atribución de cuenta/tier en la cabecera.

## 67. Previsualización Obligatoria de PDFs, Chrome Único y Atlas AI Contextual (Golden Rule)
- **Previsualización obligatoria antes de descargar (`PdfPreviewProvider`)**:
  - Ninguna acción de usuario en navegador debe disparar un `doc.save(...)` ciego o descarga directa sin mostrar primero el documento en [`DocumentPreviewModal.jsx`](file:///Users/joseluiszabala/regenpept-web.nosync/src/components/ui/DocumentPreviewModal.jsx).
  - Todo generador `jsPDF` en cliente debe finalizar con `previewOrSavePdf(doc, filename, meta)` y todo PDF remoto debe abrirse vía `previewRemotePdf(url, meta)` (servidos por [`PdfPreviewContext.jsx`](file:///Users/joseluiszabala/regenpept-web.nosync/src/context/PdfPreviewContext.jsx) en `GlobalClientWrapper.jsx`).
- **Cabecera y Footer únicos en todos los PDFs**:
  - Todos los PDFs deben usar las utilidades de `src/lib/pdf/atlasPdfChrome.js` (`drawAtlasInstitutionalHeader`, `applyAtlasRunningFooter`) para garantizar identidad visual homogénea (Navy `#003666` + Teal `#0d9488`, márgenes `14mm`, paginación `Page X of Y`).
- **Atlas AI único, parametrizable y contextual**:
  - Todas las pantallas deben registrar su contexto vivo (ruta, entidad, SKUs visibles, divisa, rol/sesión) mediante `useRegisterAtlasContext(...)` de [`AtlasContextProvider.jsx`](file:///Users/joseluiszabala/regenpept-web.nosync/src/context/AtlasContextProvider.jsx) sin filtrar datos restringidos en sesiones `guest`, consumiendo el motor unificado `/api/ai-chat` parametrizado por `mode` y `role`.

## 68. Continuidad Cross-Screen, Skeletons Instantáneos y Recientes (Golden Rule)
- **Transiciones instantáneas (`loading.jsx` + `<TemplateSkeleton />`)**: Toda ruta dinámica principal (`/pricing/*`, `/proto`, `/vials`, `/raw/*`, `/c/*`, `/shared/*`, `/b2b/*`, `/lab/*`) DEBE definir su `loading.jsx` usando `<TemplateSkeleton variant="catalog|detail|document" />` para eliminar esperas en blanco durante fetches SSR.
- **Workspace Cross-Catalog (`PublicWorkspaceContext`)**: La divisa, el idioma (`t(en, es)`), el historial de páginas visitadas (`recentItems`) y el carrito de cotización (`rfqItems` + `<GlobalQuoteCartDrawer />`) persisten globalmente en toda la app y son accesibles desde el App Switcher de `PublicUnifiedHeader`.
- **Sincronización URL para filtros**: Las nuevas vistas tabulares y listas con filtros deben usar [`useSyncedTableParams`](file:///Users/joseluiszabala/regenpept-web.nosync/src/hooks/useSyncedTableParams.js) para conservar filtros, búsqueda y vista al usar el botón Atrás o compartir enlaces.

## 69. Botón Único de Atlas AI y Bottom Sticky Bar Universal Contextual (Golden Rule)
- **Un único botón de Atlas AI en toda la plataforma**:
  - **Prohibido** duplicar el disparador de Atlas AI en la cabecera superior y en un botón flotante simultáneamente. `PublicUnifiedHeader` oculta el botón superior de Atlas AI y `PublicAtlasAIDrawer` mantiene `hideFloatingTrigger = true` por defecto.
  - Atlas AI vive exclusivamente en la barra inferior fija universal ([`GlobalBottomStickyBar.jsx`](file:///Users/joseluiszabala/regenpept-web.nosync/src/components/shared/GlobalBottomStickyBar.jsx)).
- **Bottom Sticky Bar personalizada en cada pantalla**:
  - Montada globalmente desde [`GlobalClientWrapper.jsx`](file:///Users/joseluiszabala/regenpept-web.nosync/src/app/GlobalClientWrapper.jsx) usando [`FloatingActionDock.jsx`](file:///Users/joseluiszabala/regenpept-web.nosync/src/components/shared/public/FloatingActionDock.jsx).
  - Toda pantalla personaliza su resumen contextual, acción secundaria, etiqueta de Atlas AI y CTA primario registrando `bottomBar` en `useRegisterAtlasContext(...)` (o mediante los defaults automáticos por ruta).

## 70. Filas Lineales (Stepper / Lista) para Secuencias y Conjuntos Impares (Golden Rule)
- **Prohibido generar tarjetas huérfanas en rejillas multi-columna** (ej. 3, 5 o 7 pasos/ítems dentro de un grid de 2 o 4 columnas que deja huecos vacíos asimétricos).
- **Estándar obligatorio para pasos secuenciales o listas impares**: Toda guía paso a paso (*How to Use*, reconstitución, preparación, fases clínicas, checklists) o colección de elementos cuyo número sea impar DEBE renderizarse como **filas horizontales lineales a ancho completo** usando el componente reutilizable [`StepTimelineList.jsx`](file:///Users/joseluiszabala/regenpept-web.nosync/src/components/ui/StepTimelineList.jsx) (o una lista vertical limpia con separadores `1px solid #f1f5f9`), nunca como tarjetas sueltas en cuadrícula asimétrica.
- **Rejillas de tarjetas solo para conjuntos estrictamente pares y simétricos**: Usar grids multi-columna únicamente cuando el total de tarjetas sea par y divisible de forma exacta por el número de columnas en cada breakpoint (ej. 4 KPIs en `4×1` / `2×2`, 6 formatos en `3×2` / `2×3` / `1×6`, o 2 tarifas `Single` vs `Pack ×10` en `2×1`). Si el número de elementos es impar, caer automáticamente a presentación por líneas (`1fr`).

## 71. Estándar Universal de Etiquetas Farmacéuticas e Importación (Golden Rule)
- **Jerarquía de cabecera discreta**: El nombre de la farmacia dispensadora (`PHARMAPOLIS COMPOUNDING PHARMACY`) y su dirección deben renderizarse con tipografía moderada/pequeña en [`PharmapolisLabelSvg.jsx`](file:///Users/joseluiszabala/regenpept-web.nosync/src/components/prescription/PharmapolisLabelSvg.jsx) para priorizar el nombre del paciente, la fórmula y el QR de refill.
- **Nombre del paciente directo (sin prefijo `PATIENT:`)**: Toda etiqueta generada o importada debe mostrar directamente el nombre completo del paciente sin la palabra `PATIENT:` delante, limpiando cualquier prefijo residual en los datos importados.
- **Separación visual destacada bajo `SCAN FOR REFILL`**: Debe existir un margen vertical amplio (`≥ 40px` en coordenadas SVG) entre el botón/pill `SCAN FOR REFILL` y el bloque `DISPENSING SPECS` inferior para dirigir la atención del paciente hacia el escaneo de reposición.
- **Sin badges innecesarios de `PART X OF Y`**: Nunca renderizar etiquetas `PART 1 OF 2` / `PART 1 OF 3` en las etiquetas de farmacia; conservar únicamente indicaciones clínicas útiles (p. ej. `NIGHT / BEDTIME`, `MORNING`, `REFILL #...`) cuando apliquen.
- **Título específico de vehículo en lugar de genéricos**: Si el título de la fórmula es genérico (`Topical treatment`, `Tratamiento tópico`, etc.) y el vehículo es un preparado Tricho (`TrichoSol`, `TrichoOil`, `TrichoFoam`, `TrichoWash`, `TrichoSerum`, `TrichoCond`), mostrar directamente el nombre del vehículo (p. ej. `TrichoSol`) como nombre del producto; si es genérico oral (`Oral treatment` / `Tratamiento oral`), mostrar `Oral Capsules`.
- **Prefijo `Dr.` y unidades farmacéuticas uniformes**: Anteponer `Dr. ` automáticamente en la línea `Rx:` si falta, y normalizar todas las unidades en etiquetas a formato estándar (`3%`, `100 mL`, `50 mg`, `1000 mcg`).
- **Nunca copiar recomendaciones ni marcas de cápsulas sugeridas (`Hygrocaps`, `(recommended ...)`)**: Eliminar automáticamente menciones de recomendación (`(recommended ...)`, `Hygrocaps`) tanto en títulos como en posología, pues la farmacia dispensadora no siempre usa ese excipiente.
- **Ingredientes > 4 en 2 columnas de una sola línea**: Cuando haya más de 4 principios activos, dividir en 2 columnas con fuente reducida auto-ajustada para que **nombre + peso** queden siempre lado a lado en una sola línea sin partirse.

## 72. Auto-Actualización de Manuales Operativos PDF al Cambiar el UX (Golden Rule)
- **Mantener los manuales sincronizados con producción**: Siempre que se modifique la interfaz (UX), flujos o botones de `/labels` o `/rx/[code]` (vista paciente o médico), se DEBE ejecutar `npm run manuals:refresh` (`node scripts/generate-manuals.mjs`) antes de ejecutar `npm run deploy`, para regenerar los 4 PDFs en `public/manuals/` con capturas frescas de la versión online sin intervención del usuario.

## 73. Confidencialidad Estricta de Proveedores (Solo Admin — Golden Rule)
- **Prohibido exponer nombres de proveedores en páginas públicas o no-admin**: Ningún catálogo público, tarifa (`/pricing/*`, `/vials`, `/guides/*`, `/proto`), menú de navegación, metadata SEO/OpenGraph, enlace compartible o PDF descargable puede mostrar nombres de proveedores/fabricantes (`Pharmapolis`, `Bulgaria`, `NP Lab / NP LABS`, `DNLab`, etc.) salvo cuando el usuario haya iniciado sesión como **administrador** (`isAdmin`).
- **Indicador exclusivo para Admin**: Cuando `isAdmin === true`, mostrar una etiqueta/campo explícito `Supplier:` (p. ej. `SUPPLIER: Pharmapolis (Bulgaria)`) para referencia operativa interna; cuando `!isAdmin`, sanitizar tanto la UI como el payload serializado del servidor (`sanitizePublicProductForViewer` + `isAdminServerSession` en `src/lib/supplierSanitizer.js`), incluyendo `sku` y descripciones, para que no pueda inferirse ni en el código fuente HTML ni en la URL.




## 74. Atlas Mobile App Bar (Google Cloud Console UX Standard — Golden Rule)
- **Cabecera móvil única de 56 px (`≤ 768px`)**: Todas las pantallas que usen `PublicUnifiedHeader` renderizan en móvil una única fila de `56px` (`--app-bar-h: 56px`): botón `←` (en detalle) o App Switcher plano (en raíz), símbolo `[A]`, título contextual + subtítulo de 1 línea (reemplazando el breadcrumb de 2.ª fila y botones píldora redundantes), y el avatar circular limpio (`32px`, React Portal `z-index: 10080`).
- **Hide-on-scroll y banners no fijos**: La cabecera móvil se oculta suavemente al hacer scroll hacia abajo (`is-hidden-mobile`) y reaparece al subir. Los banners informativos (`NominalWelcomeBanner` / `VERIFIED ACCESS`) NUNCA son `position: sticky` dentro del `<header>` y recuerdan su descarte en `localStorage`.
- **Idioma y Divisa en el menú del Avatar**: En móvil, los controles de idioma (`EN | ES`), divisa (`EUR | USD | AED`) y cambio de portal viven dentro del popover de `GcpUserBadge` para mantener el App Bar despejado.
- **Barra inferior contextual por pantalla y cero emojis clínicos**: `B2BUniversalMenu` adapta su primer botón al contexto (`Inicio Rx`, `Índice`, `Secciones`, `Filtros`) respetando `env(safe-area-inset-bottom)`. En tarjetas clínicas y cabeceras se usan iconos `lucide` monocromáticos (`Droplets`, `Snowflake`, `Target`) en lugar de emojis de sistema.

## 75. Estándar Único de Sidebars (Google Cloud UX — Always-Left 4 Zonas) (Golden Rule)
- **Lateralidad Única (Siempre a la Izquierda)**: Todo sidebar permanente de navegación, filtros o índice contextual (*On This Page*) DEBE ubicarse en la columna izquierda (`order: -1` / `AtlasLeftRailLayout`), reservando el borde derecho exclusivamente a drawers temporales bajo demanda (Atlas AI, carrito RFQ, formularios).
- **Tokens compartidos en `src/styles/gcp-sidebar.css`**: Todos los sidebars heredan una geometría única GCP (`--gcp-sb-border: #dadce0`, `--gcp-sb-radius-panel: 8px`, barra activa izquierda `3px solid #1a73e8` sobre fondo `#e8f0fe`, contadores `tabular-nums`, sin emojis en ítems).
- **Arquetipos canónicos y 4 zonas**:
  1. `AppSidebar` (vía `PanelShell`): navegación de portales (`256px` ↔ `64px`).
  2. `GcpFilterRail` (`src/components/ui/GcpFilterRail.jsx`): rail izquierdo sticky de filtros para catálogos, colecciones y tarifarios.
  3. `AtlasLeftRailLayout` (`src/components/shared/layouts/AtlasLeftRailLayout.jsx`) & `PublicDatasheetTableOfContents.css`: rail izquierdo contextual de 4 zonas (*Header+Status* / *Context Tree* / *Properties Summary* / *Pinned Actions*) con modo **Mini-Rail (`64px`) en portátil compacto (`1024px–1279px`)** persistido en `localStorage` (`atlas_left_rail_mode`).
- **Un único drawer móvil (`< 1024px`)**: Toda vista abre su sidebar desde la **izquierda** mediante `UnifiedMobileSidebarDrawer` (`100dvh`, `z-index: 10050`, `env(safe-area-inset-bottom)`, tecla `Escape`, cierre `44×44px`), disparado por el evento global `atlas:toggle-left-sidebar`.

## 76. Shell Único de Monografías `/p/[slug]` (`ProductDetailShell`) y Plugins de Dominio (Golden Rule)
- **Clasificación centralizada de producto (`src/lib/products/productTypeResolver.js`)**: Toda decisión de dominio en `/p/[slug]` (péptidos, pellets, Norma, TeleTest, ETERNA, cosmética, inyectables, APIs y `lab_equipment` como Syntegon Telstar) pasa por `resolveProductDomain()`, prohibiéndose duplicar heurísticas de categorías/slugs entre `generateMetadata` y `PublicProductRoute`.
- **Contenedor único `ProductDetailShell` (`src/components/product/ProductDetailShell.jsx`)**: Todo nuevo layout de monografía (incluido `LabEquipmentDetail.jsx`) debe renderizar dentro de `ProductDetailShell` + `AtlasLeftRailLayout` para heredar automáticamente cabecera pública, breadcrumb, rail izquierdo de 4 zonas, Mini-Rail portátil, contexto Atlas AI y cajones de RFQ/compartición.

## 77. Arquetipo Dual de Drawers GCP (`GcpSideDrawer` + `UnifiedMobileSidebarDrawer`) (Golden Rule)
- **CSS SSOT en `src/styles/gcp-drawer.css`**: Todos los cajones laterales derechos (`StandardDrawer`, `HighDensityDrawer`, `GCPSplitDrawer`, `HelpDrawer`, `UnifiedFiltersDrawer`, `UniversalShareDrawer`) delegan su portal, backdrop, foco por teclado (`Escape` + `Tab`), cabecera pegajosa y sheet móvil en `GcpSideDrawer` (`src/components/ui/GcpSideDrawer.jsx`), sin etiquetas `<style>` en línea.
- **Lateralidad estricta**: Los drawers contextuales y formularios temporales abren siempre desde la derecha (`GcpSideDrawer`), mientras la navegación/filtros móviles abren desde la izquierda (`UnifiedMobileSidebarDrawer`).

## 78. Estandarización de APIs (`withApiHandler`), Estado Zustand Único y Ratchet Firestore-in-UI (Golden Rule)
- **Wrapper único de rutas API (`src/lib/api/withApiHandler.js`)**: Las rutas de `src/app/api/` deben adoptar `withApiHandler({ auth, requireDb, bodySchema, querySchema })` para garantizar control de rol en servidor, validación Zod, trazabilidad `requestId` y respuestas JSON uniformes.
- **Estado UI en Zustand sin Contextos duplicados**: La gestión global de cajones (`useUIStore.openDrawer/closeDrawer`) y tema (`useThemeStore`) vive en Zustand con wrappers de compatibilidad sin estado propio; los stores de contexto clínico (`clinicalContextStore` y `useActiveClinicalStore`) se mantienen sincronizados bidireccionalmente.
- **Ratchet Firestore-in-UI (`scripts/audit-golden-rules.mjs` + `eslint.config.js`)**: Está prohibido introducir nuevos imports directos de `firebase/firestore` en `src/components/` y `src/templates/` (límite auditado ≤ `124`, y `0` en primitivas canónicas UI/Product/Pricing). Todo acceso nuevo se realiza vía `src/repositories/` o rutas API.

## 79. Integridad de Idioma Único y Cero "Spanglish" Hardcodeado (Golden Rule)
- **Inglés (`en`) como idioma único por defecto (SSOT)**: Todos los portales (`Admin`, `Doctor`, `Patient`, `Wholesaler`, `Labels` y rutas públicas) deben renderizar el 100% de sus etiquetas, botones, placeholders, filtros, badges y catálogos en inglés cuando `lang === 'en'`.
- **Prohibido hardcodear texto en español en JSX o catálogos**: Todo texto en español debe vivir en `src/locales/es/`, en módulos `*I18n.js` o en ramas explícitas `isEs` (`lang === 'es'`) obtenidas mediante `useSyncedLanguage()` (`src/hooks/useSyncedLanguage.js`) o `useTranslation()`.
- **Control en CI (`scripts/audit-golden-rules.mjs`)**: Los módulos remediados (Ola 1+) mantienen `0` fugas permitidas, y un ratchet global bloquea cualquier incremento de archivos con strings en español fuera de i18n.

## 80. Navegación Entre Pantallas Siempre al Inicio (Scroll-to-Top Obligatorio) (Golden Rule)
- **Inicio de página obligatorio al cambiar de pantalla**: Siempre que el usuario navegue de una pantalla o ruta a otra (artículos de blog, fichas de productos `/p/*`, protocolos `/proto/*`, colecciones o módulos de portales), la pantalla de destino DEBE abrirse siempre al principio (`scrollTop = 0`), nunca en la posición de scroll previa del pie de página.
- **Excepción única**: Enlaces con ancla explícita en la URL (`#seccion`) dentro de la página destino.
- **Implementación global y prohibición**: `GlobalClientWrapper.jsx` resetea automáticamente `window`, `documentElement`, `body` y contenedores `<main>` / `.gcp-shell-main` en cada cambio de `pathname`. Queda prohibido usar `scroll={false}` en `<Link>` o `router.push(..., { scroll: false })` para navegación entre pantallas distintas.

## 81. Uso Estratégico de Capacidades Antigravity (Gemini Helium, Nano Banana 3 & MCP Apps) (Golden Rule)
- **Activos visuales de marca con Nano Banana 3**: Toda nueva ilustración, icono, hero editorial `16:9` (`blog-assets/atlas-v2/`) o tarjeta social `4:5` generada para Atlas Health / ETERNA® debe especificar los **códigos hex exactos de marca** (`#003666` Atlas Navy, `#0d9488` Teal médico, `#00274c` Deep Navy), **fondo transparente** cuando se superponga sobre UI y **tipografía limpia nombrada**, manteniendo compatibilidad con la skill `atlas-social-metadata`.
- **Velocidad y eficiencia con Gemini Helium**: En migraciones repetitivas de repositorios (`collection(db,)`, `uiDataRepository`), auditorías de código y lotes paralelos de archivos independientes, priorizar ejecuciones ligeras y rápidas (`invoke_subagent` / `Orchestrator`, o `/swarm` cuando el usuario lo invoque explícitamente).
- **MCP Apps interactivos para operaciones internas**: Cuando un flujo interno recurrente (comparador de cotizaciones `JYMed vs. Lotusland`, cola editorial `LI / IG / FB`, o control de payables/comisiones) se beneficie de una interfaz interactiva en chat o panel lateral en lugar de JSON crudo, evaluar su empaquetado como **MCP App** (`/mcp-app-development`).




## Clinical Reconstitution & Protocol Math Invariant (Zero-Error Rule)
- **Never hardcode derived reconstitution values (`unitsPerDose`, `finalConcentration`) in migration scripts, seeds, or UI.** Always derive them from `(vialStrengthMg, diluentMl, doseMg)` using `calculateReconstitution` / `recommendOptimalBacVolume` in `src/components/product/monograph/monographCalculationEngine.js` or `deriveLiveCompoundReconstitution` in `src/utils/protocolMathGuard.js`.
- **All protocol writes MUST pass through `validateProtocolWrite` (`src/repositories/protocolWriteGuard.js`) or `normalizeAndValidateProtocolPayload`**, which automatically recompute phase math, deduplicate `contraindications[]`, and reject physical vial overfills (`> 3.0 mL` for standard vials `< 100 mg`) or U-100 syringe overflows (`> 100 U`).
- **Mandatory verification after any protocol or datasheet migration:** run `npm run test:clinical-guards`, `npm run audit:protocols`, and `npm run audit:datasheets`.
