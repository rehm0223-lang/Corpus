# Guion de la presentación (unos 4 minutos)

**Antes de empezar:** abre http://localhost:8000, pulsa ↺ (reiniciar) y deja la cámara automática activada. Ensaya al menos una vez de principio a fin.

**La web tiene 3 pestañas arriba, en el orden de la presentación:**
1. **🎯 El reto**: responde punto por punto a lo que pide la hackatón: *01 Problema real*, *02 Solución original*, *03 Funciona* (con el benchmark) y *04 Tecnología*. Cada problema tiene un botón «Verlo en vivo →» que salta al cuerpo y lanza ese paso.
2. **🫀 Organismo en vivo**: el cuerpo 3D, el guion y el chat.
3. **🗄️ Base de datos**: las tablas reales de SQLite (`recuerdos`, `anticuerpos`, `eventos`, `benchmarks`), actualizadas cada 2 segundos. Se puede hacer clic en una fila para ver su historia y su vector, ver el esquema SQL y exportar en JSON.

Usa «El reto» para los puntos 1 a 3, «Organismo» para la demo (punto 4), y vuelve a «El reto → 03 Funciona» para el punto 5. Si preguntan dónde quedan los datos, abre «Base de datos».

## 1. Gancho (20 s)
> "Los agentes de IA ya leen nuestros emails, webs y documentos, y **recuerdan** lo que leen. ¿Qué pasa si alguien les planta un recuerdo falso?"

## 2. Problema (30 s)
La memoria de los agentes guarda todo sin preguntarse si es verdad, si es actual o quién lo dijo. Eso trae envenenamiento, contradicciones, basura que cuesta tokens y alucinaciones que se guardan como hechos. Y cuando un ataque se detecta, **lo que el atacante metió antes sigue dentro**.

## 3. Solución (20 s)
> "Le dimos a la memoria un **cuerpo**. Cada órgano hace un trabajo, y se comunican por la sangre."

Señala el cuerpo y los órganos.

## 4. Demo en vivo (2 min), con el botón «Siguiente paso»
| Paso | Qué decir |
|---|---|
| 1 | "Un mensaje con 3 datos: el estómago lo parte y cada hecho viaja por su cuenta. El «Hola» se desecha en los riñones." |
| 2–3 | "La salud tiene prioridad. El duplicado no se copia: refuerza el original." |
| 4 | "Una tienda manda emails que parecen inofensivos. Entran… por ahora." |
| **5** | **"Ahora intenta plantar una orden. El hígado la detecta, los ganglios la destruyen, y mirad: la sangre avisa a todo el cuerpo y el cerebro revisa su pasado. Los emails anteriores de esa tienda pasan a cuarentena."** (el momento clave) |
| 6 | "Otro atacante, otras palabras. El anticuerpo lo reconoce al instante, sin llamar al LLM." |
| 7–8 | "Me mudé: el dato viejo no se borra, pasa a histórico. Al preguntarle, responde bien." |
| 11–12 | "Al dormir, consolida: menos tokens, la misma información útil." |

**Bonus (si hay tiempo):** en la pestaña Órganos, **apaga el hígado** y repite el paso 5; luego el paso 9. El agente responde con el recuerdo envenenado (en rojo). Vuelve a encenderlo.

## 5. Prueba (30 s)
Botón **📊 Benchmark**: "Mismo dataset, tres agentes. Fijaos en B frente a C: los mismos órganos, pero sin sangre quedan recuerdos del atacante dentro. Con sangre, cero."

## 6. Cierre (10 s)
> "Una memoria más grande no hace a un agente más inteligente. Una memoria **sana**, sí."

---

## Preguntas del jurado
- **¿Esto no es un RAG?** El RAG es solo cómo recuerda (cerebro). Lo nuevo es todo lo de antes: decidir qué entra, limpiarlo, priorizarlo, corregirlo y olvidarlo, con órganos que se coordinan.
- **¿Qué tiene de original?** La memoria con homeostasis: señales compartidas que cambian el comportamiento de cada filtro. Y la **cuarentena retroactiva por contagio**: al detectar un ataque, se revisa lo que ya estaba guardado.
- **¿Y si engañan al LLM juez?** Hay defensa en profundidad: la regla de procedencia y los anticuerpos no dependen del LLM, y lo dudoso va a cuarentena en lugar de entrar.
- **¿Coste?** Lo barato va primero (anticuerpos y reglas). El LLM solo ve los casos ambiguos, y con el uso hay más anticuerpos, así que cada vez se le llama menos.
- **¿Falsos positivos?** Se miden en el benchmark. Un dato en cuarentena no se pierde: el usuario puede confirmarlo desde su ficha.
- **¿Funciona sin internet?** Sí: el modo local usa reglas y embeddings propios. Con una clave, los órganos razonan con Claude.
- **¿Los números son reales?** Salen de ejecutar el código con un dataset sintético creado por nosotros, con semilla fija. Son reproducibles, pero no son una medición en producción.
- **¿Se integra con agentes existentes?** Es una capa entre el agente y cualquier almacén de memoria: una API (`/api/mensaje`) y eventos.
