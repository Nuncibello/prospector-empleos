# Prospector de empleos

Herramienta de búsqueda y análisis de ofertas de trabajo remoto: baja vacantes de
seis fuentes públicas, las normaliza y deduplica, y las puntúa contra un perfil
concreto para mostrar primero las que de verdad encajan.

La idea es dedicarle tiempo solo a las ofertas donde el perfil tiene chances reales,
en vez de leer cientos de avisos a mano. Muestra scraping de APIs y RSS, un modelo de
puntaje explicable y automatización de punta a punta en Node puro.

## Cómo funciona

**Fuentes.** RemoteOK, Remotive, Himalayas, Arbeitnow, Jobicy y WeWorkRemotely, todas
con API pública o RSS. Unas 800 vacantes por corrida, con deduplicación por id.

**Puntaje.** No busca "la mejor vacante" sino la que da más chances a un perfil
concreto. Suma lo que juega a favor y resta lo que deja afuera:

| Suma | Resta |
|---|---|
| El puesto necesita español (+35) | Restringe la contratación a otro país (−45) |
| Acepta LATAM o es global (+20) | Pide inglés nativo (−22) |
| Rol exacto o técnico (+25 / +18) | No es remoto de verdad (−30) |
| Tecnologías del perfil (hasta +18) | Seniority fuera de alcance (−12) |

**Borradores.** Para cada vacante arma un borrador de presentación con las
métricas que pide el aviso, para revisarlo y adaptarlo a mano antes de usarlo. Valida
el largo contra el límite de caracteres de LinkedIn.

**Resumen diario.** Una página HTML con las mejores ofertas del día, con un tope
de dos por empresa para no concentrarse en un solo empleador.

## Uso

Node 22 o superior. Sin dependencias.

```bash
npm run buscar     # baja y puntúa
npm run tanda      # la página con las mejores del día
npm run top        # el listado en consola
npm run contactos  # registro de contactos por empresa y oferta
npm run estado     # cómo viene
```

## Stack

Node 22 puro, SQLite nativo (`node:sqlite`), cero dependencias externas.
Se automatiza con una tarea programada del sistema.
