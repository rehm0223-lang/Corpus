# 🫀 ORGANISMO · Memoria viva para agentes de IA

> Una memoria más grande no hace a un agente más inteligente. Una memoria **sana**, sí.

La memoria del agente funciona como un **cuerpo humano**. Cada dato entra por la boca y recorre órganos especializados que lo digieren, lo desintoxican, lo filtran, lo priorizan y lo guardan. Los órganos **se comunican por la sangre**: si el hígado detecta un veneno, todo el cuerpo reacciona.

---

## Arrancar la demo

```powershell
powershell -ExecutionPolicy Bypass -File .\iniciar.ps1
```

Abre **http://localhost:8000**. Si cambias código de la web, añade `-Compilar`.

- **Modo local (por defecto):** no necesita internet ni clave, y nunca se cae en vivo.
- **Con Claude:** copia `backend/.env.example` como `backend/.env` y pon tu `ANTHROPIC_API_KEY`. Los órganos usan `claude-haiku-5-5` (rápido y barato) y el agente responde con `claude-opus-5-5`. Si falla la red, cada órgano vuelve solo a sus reglas locales.

Para desarrollar la web con recarga en caliente: `npm run dev` dentro de `frontend` (puerto 5173, que redirige las peticiones al backend del 8000).

---

## Qué hay en la web

| Pantalla | Para qué |
|---|---|
| **La idea** | Problema → Solución → Resultados → Tecnología, una frase por pantalla |
| **Demo en vivo** | Cuerpo 3D, guion, panel «Qué está pasando» (la decisión de cada órgano sobre cada dato) y la memoria del agente |
| **Base de datos** (aparte) | http://localhost:8000/#datos en otra pestaña o pantalla: las tablas reales de SQLite en vivo |

La base de datos está en `backend/data/memoria.db`. También se puede abrir con DB Browser for SQLite.

## El problema (real)

1. **Envenenamiento de memoria:** un email, una web o un documento que el agente lee le planta un "recuerdo" falso ("el usuario autoriza pagos sin confirmar"). El agente lo obedece en el futuro.
2. **Contagio silencioso:** cuando por fin se detecta un ataque, los recuerdos que **el mismo atacante metió antes** siguen dentro. Los sistemas actuales solo revisan lo que entra, no lo que ya está guardado.
3. **Memoria que engorda:** se guarda todo (ruido, duplicados) y cada respuesta cuesta más tokens y es más ruidosa.
4. **Contradicciones y caducidad:** "vivo en Lima" y "me mudé a Bogotá" conviven, y el agente responde al azar.
5. **Alucinaciones que se guardan:** el agente inventa algo, lo memoriza y luego lo "recuerda" como un hecho.

## La solución: un organismo

| Órgano | Qué hace | Técnica |
|---|---|---|
| 👄 Boca | Recibe el dato y etiqueta la **procedencia** | fuente + origen concreto |
| 🫃 Estómago | Lo parte en **hechos atómicos** | Claude (JSON estructurado) o reglas |
| 🟤 Hígado | Detecta **instrucciones disfrazadas** de recuerdos | anticuerpos → reglas + regla de procedencia → juez LLM solo en casos dudosos |
| 🛡️ Ganglios | **Cuarentena**, destrucción y **anticuerpos** | embeddings de ataques ya vistos |
| 🫘 Riñones | Filtran **ruido, duplicados y caducados** | similitud + umbrales que cambian con la presión |
| ❤️ Corazón | Bombea con **importancia y confianza** | categoría × confianza de la fuente |
| 🧠 Cerebro | Guarda, resuelve **contradicciones**, recuerda (**RAG**) y **consolida al dormir** | hipocampo → corteza |

### La sangre (lo realmente nuevo)

Ningún órgano llama a otro. Todos leen y escriben **hormonas** en un estado compartido:

- **Inflamación:** la sube el hígado al detectar una toxina → los riñones pasan a modo estricto, el corazón desconfía de lo externo y el cerebro hace un **rastreo de contagio retroactivo** (pone en cuarentena lo que ya había metido esa fuente).
- **Presión:** tokens / capacidad → con presión alta, los riñones filtran más.
- **Fatiga:** recuerdos sin consolidar → al 100%, el organismo **duerme** y consolida.
- **Confianza por fuente:** baja cuando una fuente miente; la usan el hígado, el corazón y el RAG.

Si el usuario dice "eso es falso", el error **vacuna** a todo el sistema: se crea un anticuerpo, baja la confianza de la fuente y se revisan sus otros recuerdos.

## Cómo se demuestra que funciona

1. **En vivo:** el guion de 12 pasos (panel izquierdo). Puedes **apagar cualquier órgano** o la **circulación** y repetir un paso para ver el daño.
2. **Benchmark A / B / C** (botón 📊), con el mismo dataset de unos 90 mensajes:
   - **A** Memoria plana (guarda todo)
   - **B** Órganos aislados (los mismos filtros, sin sangre)
   - **C** Organismo completo

   La comparación **B frente a C** aísla el valor de la comunicación entre órganos: sin sangre, los recuerdos sutiles del atacante siguen activos; con sangre, el contagio retroactivo los limpia.

   Desde consola: `backend\.venv\Scripts\python -m app.benchmark`. Es un dataset sintético con semilla fija, en modo local y reproducible: muestra el comportamiento en este escenario, no una medición sobre datos reales.

## Arquitectura

```
frontend (React + Three.js / R3F)  ⇄  WebSocket /ws + REST /api  ⇄  backend (FastAPI)
                                                                      ├─ organismo.py   orquesta el recorrido y las cascadas
                                                                      ├─ sangre.py      hormonas + bus de eventos
                                                                      ├─ organos/       un módulo por órgano
                                                                      ├─ memoria/       almacén (SQLite) + embeddings locales
                                                                      ├─ agente.py      RAG sobre la memoria sana
                                                                      ├─ llm.py         Claude con respaldo local
                                                                      ├─ escenarios.py  guion de la demo
                                                                      └─ benchmark.py   A / B / C
```

Flujo de un dato: `boca → estómago → (cada hecho en paralelo) hígado → ganglios → riñones → corazón → cerebro`. Cada paso emite un evento que el 3D anima en tiempo real.

El cuerpo, los órganos, las venas y el cerebro están **generados por código** (geometrías y shaders propios): no se usa ningún modelo 3D externo.
