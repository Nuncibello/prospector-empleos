# Prospector de empleos

Apunta un motor de prospección a **empleadores** en vez de a clientes: baja vacantes
de seis fuentes públicas, las puntúa contra un perfil concreto y arma la tanda del
día con el mensaje ya redactado para cada una.

Nació de un dato incómodo: postularse en frío por formulario convierte entre 0,1% y
2%, y hacen falta entre 32 y 200 postulaciones por oferta. El contacto directo a
quien decide convierte entre 4 y 10 veces más. Así que el sistema no está pensado
para aplicar más rápido, sino para dejar de aplicar en frío.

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

**Mensajes.** Cada vacante genera un correo y una nota corta de LinkedIn, con las
métricas elegidas según lo que pide el aviso. La nota se verifica contra el límite
de caracteres de LinkedIn, porque una nota que se corta a la mitad es peor que no
mandar nada.

**Tanda diaria.** Una página HTML con las mejores del día, tope de dos por empresa
(mandarle siete mensajes al mismo empleador no duplica las chances, las quema) y un
botón para copiar cada mensaje.

## Uso

Node 22 o superior. Sin dependencias.

```bash
npm run buscar     # baja y puntúa
npm run tanda      # la página del día
npm run top        # el listado en consola
npm run contactos  # a quién escribirle, con la nota lista
npm run estado     # cómo viene
```

## Stack

Node 22 puro, SQLite nativo (`node:sqlite`), cero dependencias externas.
Se automatiza con una tarea programada del sistema.
