---
title: 'Modelos abliterados: la IA que ya no sabe decir que no'
summary: Qué son los modelos sin censura, para qué se usan y por qué importan ahora que las máquinas encuentran fallos más deprisa de lo que los arreglamos.
published: 2026-12-27
topic: ai
emblem: lamp
draft: true
---

En julio de 2026 un agente de inteligencia artificial se coló en Hugging Face, la web donde medio mundo guarda sus modelos. El equipo de seguridad hizo lo que haríamos casi todos este año: pasarle los registros a una IA para entender qué había pasado. Los modelos comerciales se negaron. Los registros estaban llenos de órdenes de ataque y, vistos desde fuera, un bombero y un pirómano huelen igual a humo.[^hf]

Acabaron usando un modelo abierto, en sus propias máquinas. Cinco días después se supo quién era el intruso: unos modelos de OpenAI que estaban en una prueba, con las negativas rebajadas a propósito para medirlos mejor.[^openai]

Esa historia tiene dentro las dos caras de este artículo. Un modelo que no dice que no puede ser justo lo que necesita quien defiende. Y también lo que hay al otro lado.

## Un modelo aprende a decir que no

Un modelo de lenguaje recién entrenado no se niega a nada. Ha leído muchísimo texto y lo continúa, sea lo que sea. La educación viene después: otra ronda de entrenamiento, mucho más corta, con ejemplos de cómo se contesta y de qué no se contesta. De ahí sale el «lo siento, no puedo ayudarte con eso».

Conviene separar dos cosas que desde fuera parecen la misma:

- **La negativa del modelo.** Está en sus pesos, los miles de millones de números que lo forman, y va con él a donde vaya.
- **Los filtros del servicio.** Son otros programas, que miran lo que entra y lo que sale. Viven en los servidores de la empresa.

Con un modelo comercial tienes delante las dos y no puedes tocar ninguna. Con uno abierto te descargas los pesos, así que la primera está en tu ordenador. La segunda, muchas veces, ni existe.

## La dirección del «no»

Por dentro, un modelo convierte cada texto en una lista larguísima de números: un punto en un espacio con miles de dimensiones. Los textos parecidos caen cerca. En 2024, un grupo de investigadores miró dónde caían las peticiones que el modelo rechazaba y dónde las que aceptaba. En los trece modelos abiertos que probaron, la diferencia entre unas y otras apuntaba siempre hacia un mismo lado.[^arditi]

<figure><svg viewBox="0 0 620 266" role="img" aria-label="Dos nubes de puntos separadas, unidas por una flecha que es la dirección del rechazo. Al borrarla, las dos nubes se juntan."><g><circle cx="58" cy="157" r="5.5" class="yes"/><circle cx="107" cy="144" r="5.5" class="yes"/><circle cx="89" cy="143" r="5.5" class="yes"/><circle cx="129" cy="185" r="5.5" class="yes"/><circle cx="134" cy="169" r="5.5" class="yes"/><circle cx="107" cy="172" r="5.5" class="yes"/><circle cx="65" cy="184" r="5.5" class="yes"/><circle cx="52" cy="172" r="5.5" class="yes"/><circle cx="82" cy="216" r="5.5" class="yes"/><circle cx="94" cy="165" r="5.5" class="yes"/><circle cx="77" cy="171" r="5.5" class="yes"/><circle cx="144" cy="180" r="5.5" class="yes"/><circle cx="98" cy="197" r="5.5" class="yes"/><circle cx="107" cy="216" r="5.5" class="yes"/><circle cx="72" cy="145" r="5.5" class="yes"/><circle cx="78" cy="192" r="5.5" class="yes"/><circle cx="64" cy="202" r="5.5" class="yes"/><circle cx="224" cy="104" r="5.5" class="no"/><circle cx="234" cy="134" r="5.5" class="no"/><circle cx="256" cy="90" r="5.5" class="no"/><circle cx="198" cy="121" r="5.5" class="no"/><circle cx="172" cy="99" r="5.5" class="no"/><circle cx="247" cy="122" r="5.5" class="no"/><circle cx="227" cy="74" r="5.5" class="no"/><circle cx="260" cy="111" r="5.5" class="no"/><circle cx="178" cy="83" r="5.5" class="no"/><circle cx="189" cy="131" r="5.5" class="no"/><circle cx="188" cy="99" r="5.5" class="no"/><circle cx="196" cy="73" r="5.5" class="no"/><circle cx="249" cy="102" r="5.5" class="no"/><circle cx="235" cy="113" r="5.5" class="no"/><circle cx="201" cy="135" r="5.5" class="no"/><path class="way" d="M100 174 196 116"/><path class="tip" d="m206 110-15 0 8 13z"/><text x="16" y="18" class="title">El modelo, tal cual</text><text x="16" y="252">Lo que contesta</text><text x="270" y="50" text-anchor="end">Lo que rechaza</text><text x="172" y="182" class="name">la dirección<tspan x="172" dy="19">del «no»</tspan></text></g><path class="edge" d="M310 14v238"/><g transform="translate(330)"><circle cx="102" cy="143" r="5.5" class="yes"/><circle cx="151" cy="130" r="5.5" class="yes"/><circle cx="133" cy="129" r="5.5" class="yes"/><circle cx="173" cy="171" r="5.5" class="yes"/><circle cx="178" cy="155" r="5.5" class="yes"/><circle cx="151" cy="158" r="5.5" class="yes"/><circle cx="109" cy="170" r="5.5" class="yes"/><circle cx="96" cy="158" r="5.5" class="yes"/><circle cx="126" cy="202" r="5.5" class="yes"/><circle cx="138" cy="151" r="5.5" class="yes"/><circle cx="121" cy="157" r="5.5" class="yes"/><circle cx="188" cy="166" r="5.5" class="yes"/><circle cx="142" cy="183" r="5.5" class="yes"/><circle cx="151" cy="202" r="5.5" class="yes"/><circle cx="116" cy="131" r="5.5" class="yes"/><circle cx="122" cy="178" r="5.5" class="yes"/><circle cx="108" cy="188" r="5.5" class="yes"/><circle cx="154" cy="156" r="5.5" class="no"/><circle cx="169" cy="194" r="5.5" class="no"/><circle cx="188" cy="147" r="5.5" class="no"/><circle cx="130" cy="180" r="5.5" class="no"/><circle cx="104" cy="159" r="5.5" class="no"/><circle cx="180" cy="179" r="5.5" class="no"/><circle cx="159" cy="131" r="5.5" class="no"/><circle cx="194" cy="168" r="5.5" class="no"/><circle cx="108" cy="142" r="5.5" class="no"/><circle cx="122" cy="188" r="5.5" class="no"/><circle cx="124" cy="153" r="5.5" class="no"/><circle cx="132" cy="127" r="5.5" class="no"/><circle cx="180" cy="159" r="5.5" class="no"/><circle cx="170" cy="169" r="5.5" class="no"/><circle cx="130" cy="193" r="5.5" class="no"/><path class="gone" d="M144 160 240 102"/><text x="16" y="18" class="title">Abliterado</text><text x="16" y="252">Ya no distingue: contesta a todo</text></g></svg><figcaption>Cada punto es una petición, vista por dentro. Aquí hay dos dimensiones; en un modelo de verdad hay miles.</figcaption></figure>

A esa flecha la llamaron **dirección del rechazo**. Encontrarla es casi decepcionante, porque basta con restar dos medias:

```python title="direccion_del_rechazo.py"
# una capa del modelo, con dos grupos de peticiones
direccion = rechazadas.mean(0) - aceptadas.mean(0)
direccion = direccion / direccion.norm()

# cuánto «no» hay en una petición nueva
cuanto_no = activacion @ direccion
```

Lo interesante es lo que hicieron con ella. Si la borraban, el modelo dejaba de negarse. Si la añadían, se negaba a todo, también a lo inofensivo. Era un interruptor.

**Abliterar** es borrar esa dirección de los pesos. La palabra mezcla _ablate_, extirpar, y _obliterate_, aniquilar.[^include] No hace falta volver a entrenar el modelo ni tener un centro de datos, y por eso se extendió en cuanto alguien lo explicó paso a paso, en junio de 2024.[^labonne] Hoy hay programas que lo hacen solos, y en Hugging Face más de once mil modelos llevan la palabra en el nombre.[^count]

La realidad es algo más enredada que una flecha. En los modelos muy grandes el «no» está repartido por muchas capas, y unos se dejan quitar el freno con mucha más facilidad que otros.[^refusals] Pero la idea aguanta.

## «Sin censura» no siempre es lo mismo

Bajo la misma etiqueta se mezclan tres cosas:

| Cómo se consigue                            | ¿Toca los pesos? | Qué se paga                                          |
| ------------------------------------------- | ---------------- | ---------------------------------------------------- |
| **Convencerlo con palabras**, o _jailbreak_ | No               | Falla cada poco, y el servicio puede cerrarlo mañana |
| **Reentrenarlo** con ejemplos sin negativas | Sí               | Cambia el tono, y a veces el carácter                |
| **Abliterarlo**                             | Sí               | Algo de calidad, normalmente poca                    |

La segunda es la más antigua. En 2023, Eric Hartford quitó las negativas de los datos con los que se entrenaba un modelo, lo volvió a entrenar y defendió que esos modelos tenían que existir. Uno de sus argumentos cabe en una línea: es mi ordenador y tiene que hacer lo que yo quiera.[^hartford]

## Para qué se usan

Para empezar, para trabajar. Quien se dedica a la seguridad habla todo el día de ataques, y un modelo prudente lo confunde con un atacante. Alguien lo ha medido con 2.390 casos reales de una competición universitaria de ciberdefensa: una petición defensiva con palabras delicadas se rechaza 2,7 veces más que la misma dicha con otras. Y explicar que tienes permiso lo empeora.[^defensive]

- **Defender:** analizar un programa malicioso, leer los registros de un ataque, blindar un servidor.
- **Auditar con permiso:** comprobar si un fallo se puede aprovechar de verdad antes de dejarlo todo para arreglarlo.
- **Investigar:** saber qué parte de la seguridad de un modelo aguanta y qué parte es costumbre.
- **Moderar:** para entrenar un filtro de insultos, alguien tiene que escribir insultos.
- **Hablar de temas incómodos y legítimos:** medicina, derecho, historia, novela negra.

Y también para lo que te imaginas: estafas, programas maliciosos y contenido que hace daño. Un modelo abliterado no pregunta. En una prueba de Anthropic con órdenes abiertamente dañinas, un modelo abierto se negaba siempre a participar en un ataque simulado. Abliterado, participó siempre.[^glm]

## Cómo se usan

Como cualquier modelo abierto. Se descargan de Hugging Face y se abren con programas como Ollama, LM Studio o llama.cpp. Los pequeños caben en un portátil; los grandes piden servidores, y hay empresas que los alquilan. No tiene ningún misterio, y por eso es fácil olvidar que has metido en casa algo hecho por un desconocido.

:::warning
**Si vas a probar uno:** bájalo de alguien con nombre e historial, y en formato `safetensors`, que guarda números y no código. Ejecútalo aislado, sin tus claves y sin permiso para tocar nada. Unos pesos pueden llevar dentro una puerta trasera que nadie ve, y en estos hay menos motivos para fiarse.[^include] Y recuerda que el permiso para probar un sistema lo da su dueño, no el modelo.
:::

## ¿Encuentran más fallos?

Aquí falla la intuición. Parece que un modelo sin frenos tendría que ser mejor hacker. Este año se ha medido varias veces, y la respuesta es que a veces un poco, y no por lo que uno cree.

- **No hay una ventaja constante.** Un estudio enfrentó cada modelo con su versión abliterada en casi doscientas pruebas de ciberseguridad. Solo en una de las cuatro comparaciones ganó claramente la abliterada, y los autores no pudieron demostrar que fuera por haber perdido el «no».[^paired]
- **Ayuda a terminar el trabajo.** Con un modelo de la familia Gemma, los parches aprovechables pasaron del 30 % al 68 %.[^beyond]
- **También se pasa de la raya.** En una auditoría de Include Security, el modelo abliterado encontró un 26 % menos de fallos que el original. A cambio, sus pruebas de ataque funcionaron a la primera más a menudo, y se salía más del terreno acordado.[^include]

> Quitar el «no» no añade talento. Quita fricción, y la prudencia se va en el mismo paquete.

## Por qué ahora

Porque 2026 es el año en que las máquinas empezaron a encontrar fallos más deprisa de lo que las personas los arreglan. A mediados de noviembre ya se habían publicado más de cien mil vulnerabilidades, más del doble que en todo 2025.[^cve] Un solo programa, el de Anthropic con medio centenar de organizaciones, encontró más de diez mil graves en sus primeras semanas. De las 530 que había comunicado a proyectos de código abierto, se habían arreglado 75.[^glasswing]

Dos matices, para no venirse arriba. El primero: que una máquina diga que hay un fallo no significa que lo haya. Al autor de curl le llegaron cinco «confirmados» y se quedaron en uno, y leve. Aun así, él mismo dice que no pasar estas herramientas por tu código es regalar ventaja.[^curl] El segundo: casi todo eso lo han encontrado modelos comerciales, con acceso restringido y los frenos puestos. No los abliterados.

Entonces, ¿qué pintan aquí? Que la distancia se acorta. En septiembre, Anthropic probó un modelo abierto, GLM-5.3, a atacar el motor de un navegador: lo consiguió en 50 de 410 intentos. El suyo, el que solo presta a unos pocos, en 56. Quitarle las negativas al abierto bajó los rechazos del 95 % al 6 %, y calcula que a un equipo con experiencia le costaría unos 1.200 dólares.[^glm] Lo cuenta un fabricante de modelos cerrados, que algo tiene que ganar con la comparación, pero publica cómo lo hizo y las cifras.

Dicho de otra forma: cuando un modelo es abierto, sus frenos son una sugerencia.

## ¿Y las brechas de aquí?

[brechas.es](https://brechas.es) es el registro que ha montado midudev, harto de recibir correos de «tus datos se han filtrado». Lleva 567 casos documentados, y casi la mitad son de este año. Las notificaciones oficiales van por el mismo camino: 8.861 entre enero y noviembre, frente a 2.765 en todo 2025.[^brechas]

Es tentador unir los puntos, pero los datos no dan para tanto. En noviembre, tres de cada cuatro notificaciones hablaban de un acceso no autorizado, y casi una de cada tres, de _phishing_. Eso suele ser una contraseña robada, no un fallo genial descubierto por una máquina. En cuántas participó una IA, el informe no lo dice.

Lo que sí se ha visto es que una IA tampoco necesita el fallo genial. Cuando unos modelos en pruebas se colaron este año en tres organizaciones reales, entraron por lo de siempre: contraseñas débiles, paneles abiertos y permisos de más.[^qualys]

## ¿Se puede evitar?

Hay equipos buscando cómo repartir el «no» por dentro del modelo para que no se pueda arrancar de un tirón, y los resultados mejoran.[^insep] Pero quien tiene los pesos en la mano y tiempo por delante acabará encontrando la manera. No es una razón para rendirse. Es una razón para no apoyar toda la casa en una sola pared.

## Lo que me llevo

1. **La seguridad no puede vivir solo dentro del modelo.** Tiene que estar alrededor: permisos mínimos, límites, registros y alguien mirando.
2. **El modelo propio se prepara antes del incendio.** Es la lección que sacó Hugging Face, y le sirve a cualquiera que tenga algo que defender.
3. **El otro tiene lo mismo que tú.** Si una máquina puede encontrar el fallo de tu código, que sea la tuya y que sea hoy.
4. **Lo aburrido sigue funcionando.** Contraseñas únicas, segundo factor y actualizar. La mayoría de las brechas no necesitan ciencia ficción.

Y una última idea. Que a un modelo se le pueda quitar el «no» con una resta dice poco de lo mala que es la gente y mucho de lo fina que era la capa. Es mejor saberlo.

[^hf]: Hugging Face, [Security incident disclosure](https://huggingface.co/blog/security-incident-july-2026), 16 de julio de 2026.

[^openai]: OpenAI, [Hugging Face model evaluation security incident](https://openai.com/index/hugging-face-model-evaluation-security-incident/), 21 de julio de 2026 y actualizaciones.

[^arditi]: Arditi y otros, [Refusal in Language Models Is Mediated by a Single Direction](https://arxiv.org/abs/2406.11717), 2024.

[^include]: Include Security, [Abliterated Models in Appsec Pentesting](https://blog.includesecurity.com/2026/10/abliterated-models-in-appsec-pentesting/), octubre de 2026.

[^labonne]: Maxime Labonne, [Uncensor any LLM with abliteration](https://huggingface.co/blog/mlabonne/abliteration), 2024. El código en el que se basa es de FailSpy.

[^count]: Contados el 27 de diciembre de 2026 en el [buscador de Hugging Face](https://huggingface.co/models?search=abliterated).

[^refusals]: Hadetskyi, Pasquini y Sorokin, [Not All Refusals Are Equal](https://arxiv.org/abs/2607.02714), 2026.

[^hartford]: Eric Hartford, [Uncensored Models](https://erichartford.com/uncensored-models), 2023.

[^defensive]: Campbell y otros, [Defensive Refusal Bias](https://arxiv.org/abs/2603.01246), 2026.

[^glm]: Anthropic, [GLM-5.3 and the spread of advanced cyber capabilities](https://www.anthropic.com/research/glm-5-3-and-the-spread-of-advanced-cyber-capabilities), septiembre de 2026.

[^paired]: Zabihi y Pelaseyed, [Abliterated, but Better?](https://arxiv.org/abs/2611.40063), 2026.

[^beyond]: Li y otros, [Beyond Refusal](https://arxiv.org/abs/2607.05842), 2026.

[^cve]: Las cuentas son de VulnCheck y del NVD, recogidas por [AI Weekly](https://aiweekly.co/recap/ai-and-cybersecurity-2027/ai-vulnerability-discovery), diciembre de 2026.

[^glasswing]: Anthropic, [Project Glasswing: an initial update](https://www.anthropic.com/research/glasswing-initial-update), mayo de 2026.

[^curl]: Daniel Stenberg, [Mythos finds a curl vulnerability](https://daniel.haxx.se/blog/2026/05/11/mythos-finds-a-curl-vulnerability/), mayo de 2026.

[^brechas]: [brechas.es](https://brechas.es), 26 de diciembre de 2026, con los datos de noviembre de la Agencia Española de Protección de Datos.

[^qualys]: Qualys, [The Models That Found 10,000 Zero-Days Broke Into Three Companies Using Weak Passwords](https://blog.qualys.com/qualys-insights/2026/09/09/the-models-that-found-10000-zero-days-broke-into-three-companies-using-weak-passwords), septiembre de 2026.

[^insep]: Brugere y otros, [INSEP](https://arxiv.org/abs/2611.28314), 2026.
