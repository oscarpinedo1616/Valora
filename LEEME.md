# Valora Consultores — propuesta de rediseño

Rediseño completo de valoraconsultores.com con **todo su contenido**: 328 páginas.

- Portada nueva: globo 3D con la presencia en EMEA y LATAM, cifras animadas, tendencias, pilares, industrias, países, soluciones digitales, actualidad y contacto.
- Todas las páginas de la web original, con el diseño nuevo: 17 industrias, 71 servicios, 13 países, 11 páginas de CEO y C-Levels, 92 casos de éxito, 52 artículos de blog, 24 alertas regulatorias, eventos, webinars, medios, informes, Pymes y Nosotros.
- **Mejoras**: buscador global (Ctrl + K o la tecla /) en todas las páginas; página «Actualidad» con todo lo publicado y filtros por tipo y por tema; «Sigue explorando» al final de cada página; menú desplegable en ordenador y menú a pantalla completa en el móvil; transiciones entre páginas.
- Imágenes y textos: los de la web actual (sacados de valoraconsultores.com el 22/12/2026).

## Cómo verla
Abre la carpeta en VS Code y lánzala con **Live Server**, o en PowerShell, dentro de la carpeta:

    py -m http.server 8000

y abre http://localhost:8000. Todo funciona sin internet, salvo los mapas de la página de contacto.

## A tener en cuenta
- Es una **propuesta**: los formularios (contacto y newsletter) muestran el mensaje de «enviado», pero no mandan nada todavía. Hay que conectarlos a su correo o a su CRM.
- Está **oculta para Google** (`noindex` en cada página). Quítalo cuando se publique de verdad.
- Los enlaces a páginas que no se descargaron (formularios internos, páginas legales, ESG Copilot, Green Copilot…) abren la web original en otra pestaña.
