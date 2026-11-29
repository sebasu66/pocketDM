# Colección editorial de Stormkeep · v1

29/11/2026. Ocho plantillas genéricas independientes, con diseño móvil, Fold y escritorio, reutilizando BookUniversalPage y el contrato editorial. Se pueden seleccionar en el editor y duplicar/versionar localmente; el ensayo anterior se conserva. Cada plantilla contiene instrucciones de autoría, tipos semánticos y placeholders. La miniaventura El farol del paso usa las composiciones manuales y conserva sus opciones y resultados precalculados; no es una campaña ni añade canon. La dirección de personajes sigue las referencias cinematográficas aprobadas y los escenarios conservan la estética pictórica.

| Plantilla | Intención |
|---|---|
| Portada | Cielo naranja encuadrado con cámara, logo transparente, asentamiento en capas y título de capítulo. |
| Localización | Antetítulo, título, estampa con borde irregular, capitular, papel continuo. |
| Diálogo | Herrero aprobado recortado sobre la forja, profesión y diálogo con historial de elección. |
| Exploración | Título sobre ilustración, texto narrativo y símbolos de habilidades. |
| Chequeo | Ilustración de contexto, resultado confirmado y consecuencias. |
| Decisión crítica | Alternativas de igual jerarquía, barras grunge escalonadas. |
| Combate | Jugador y slot de criatura opcional; historial de ataques y tiradas confirmado. |
| Desenlace | Estampa y epílogo contemplativo, salida autorizada. |

Se añaden controles de fundido superior/inferior de imagen y formato de opciones: ancho, alineación, fuente, tamaño, rotación, escalonamiento, sombra y tintes de cada estado que preservan 9-slice. El panel no lleva caja de fondo obligatoria en la colección. No se inventa una imagen de criatura: el slot del lobo está vacío hasta contar con un recurso aprobado. El catálogo de equipo no se modifica. El guardado de diseños sigue siendo local; no se implementa sincronización ni CRUD de arte. El demo usa las tiradas existentes y no modifica la simulación. Las fuentes web tienen fallback local.

Galería: /dm/libro/universal/ ; demo jugable: /libro/prueba/ ; editor: /dm/libro/#ui.

Evidencia: test-editorial-series.mjs (8 plantillas, 11 escenas y variantes de diálogo, tres vistas, identidad de opciones e historial, existencia de imágenes); test-editorial-series-browser.mjs (Fold cerrado, iPhone CSS, Fold abierto, FHD, ultrawide, 4K y ocho presets); regresión de editor, laboratorio anterior y PWA con 3 desenlaces, diálogo preservado al abrir/cerrar Fold y recarga. Inspección visual de portada, localización, diálogo y decisión en móvil. No se ha probado en un Fold físico.
