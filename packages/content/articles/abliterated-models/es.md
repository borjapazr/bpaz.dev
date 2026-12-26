---
title: Modelos abliterados
summary: Qué pasa cuando a un modelo le quitan la señal que le hacía decir que no.
published: 2026-12-26
topic: ai
emblem: lamp
draft: true
---

Cuando un modelo de lenguaje se niega a responder, algo se enciende dentro. En 2024, un grupo de investigadores encontró que, en muchos modelos abiertos, ese «no» viaja casi siempre por la misma dirección de su espacio interno.[^1]

## Una sola dirección

Si comparas lo que ocurre por dentro con peticiones que rechaza y con peticiones que acepta, la diferencia apunta hacia un mismo lado. Es la **dirección del rechazo**.

Encontrarla es casi decepcionante: basta con restar dos medias.

```python title="medir_rechazo.py"
# activaciones de una capa, en el último token
r = rechaza.mean(0) - acepta.mean(0)
r = r / r.norm()

# cuánto «no» hay en una activación nueva
no = activacion @ r
```

Abliterar es borrar esa dirección de los pesos. No hace falta reentrenar: se proyecta fuera y el modelo deja de poder decir que no por esa vía.

## En qué se diferencia

| Técnica           | Toca los pesos | Hay que reentrenar | Cambia el tono |
| ----------------- | -------------- | ------------------ | -------------- |
| Cambiar el prompt | No             | No                 | Sí             |
| Ajuste fino       | Sí             | Sí                 | Sí             |
| Abliterar         | Sí             | No                 | Poco           |

## Para qué sirve y qué riesgo tiene

Sirve para investigar, para probar defensas y para entender qué parte de la seguridad de un modelo es un hábito aprendido y qué parte aguanta de verdad.

> Si la barrera se quita tan fácil, no puede ser la única.

:::warning
Quitar el rechazo no hace al modelo más listo ni más fiable. Solo le quita una respuesta.
:::

## Lo que me llevo

La seguridad de un sistema con IA no puede vivir solo dentro del modelo. Tiene que estar también alrededor: permisos, límites y alguien mirando.

[^1]: Arditi y otros, [Refusal in Language Models Is Mediated by a Single Direction](https://arxiv.org/abs/2406.11717), 2024.
