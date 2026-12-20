# Evaluación de diccionarios con Spellbook

## Objetivo

Comparar la cobertura léxica de los diccionarios Hunspell candidatos para inglés y español mediante el **motor Rust real de Spellbook**, con cinco rondas de textos originales sin editar. Es un ejercicio comparativo de cobertura, no un benchmark con una lista artificial de errores y respuestas correctas.

## Versiones fijadas

- Spellbook: `0.4.2`, fijado exactamente en `tools/spellcheck-evaluation/Cargo.toml`.
- Español: cuatro diccionarios RLA-ES v2.9 (`es`, `es_ES`, `es_MX`, `es_PA`).
- Inglés: tres diccionarios ESDB / SCOWL de `rel-2026.02.25` (`en_US`, `en_GB-ise`, `en_GB-large`).

| Idioma | Candidato | Fuente fijada |
|---|---|---|
| Español | RLA-ES general (`es`) | [RLA-ES v2.9](https://github.com/sbosio/rla-es/releases/tag/v2.9) |
| Español | RLA-ES España (`es_ES`) | [RLA-ES v2.9](https://github.com/sbosio/rla-es/releases/tag/v2.9) |
| Español | RLA-ES México (`es_MX`) | [RLA-ES v2.9](https://github.com/sbosio/rla-es/releases/tag/v2.9) |
| Español | RLA-ES Panamá (`es_PA`) | [RLA-ES v2.9](https://github.com/sbosio/rla-es/releases/tag/v2.9) |
| Inglés | ESDB / SCOWL estadounidense (`en_US`) | [wordlist rel-2026.02.25](https://github.com/en-wl/wordlist/releases/tag/rel-2026.02.25) |
| Inglés | ESDB / SCOWL británico -ise (`en_GB-ise`) | [wordlist rel-2026.02.25](https://github.com/en-wl/wordlist/releases/tag/rel-2026.02.25) |
| Inglés | ESDB / SCOWL británico large (`en_GB-large`) | [wordlist rel-2026.02.25](https://github.com/en-wl/wordlist/releases/tag/rel-2026.02.25) |

Los siete candidatos permanecen constantes en las cinco rondas. La evaluación carga cada pareja `.aff` y `.dic` en `spellbook::Dictionary` y llama a `Dictionary::check` para cada token. No se ejecuta el programa de consola Hunspell.

## Matriz de cinco rondas

Cada ronda contiene cuatro muestras: literatura inglesa, texto científico/técnico inglés, literatura española y texto científico/técnico español.

Los candidatos se prueban únicamente con las dos muestras de su idioma. Cada uno de los cuatro candidatos españoles comprueba los fragmentos literario y científico en español; cada uno de los tres candidatos ingleses comprueba los fragmentos literario y científico en inglés. Así se comparan diccionarios sobre el mismo contenido lingüístico sin penalizarlos por recibir muestras de otro idioma.

Las fuentes exactas y los pasajes están documentados en [el README del corpus](../../tests/fixtures/spellcheck/README.md). Cada fixture es un fragmento continuo de la edición `.txt` enlazada de Project Gutenberg. El proyecto no corrige, normaliza ni selecciona palabras individualmente dentro del fragmento.

## Tokenización y mediciones

- Se comprueban secuencias alfabéticas Unicode, incluidas letras acentuadas y marcas diacríticas combinadas.
- Los apóstrofos internos (recto y tipográfico) y los guiones ordinarios se conservan dentro de los tokens para que Spellbook pueda aplicar las reglas de separación del diccionario cuando existan.
- La puntuación, comillas, números y otros separadores delimitan tokens.
- La grafía y las mayúsculas originales de cada token se pasan a Spellbook. Las formas en minúsculas solo se usan para agrupar repeticiones en el informe.
- No se excluyen palabras. Nombres propios, abreviaturas, préstamos, términos científicos y formas antiguas o regionales permanecen en el análisis.

Para cada candidato y muestra se informa el total de tokens, las apariciones de palabras marcadas, las formas marcadas únicas y sus frecuencias.

Una forma marcada no se etiqueta como error. Puede ser un nombre propio, una forma regional o histórica válida, un término técnico o una palabra que falte en el diccionario candidato. No existe una lista de palabras esperadas ni una lista de typos insertados. Estos resultados miden aceptación/cobertura del diccionario sobre las fuentes seleccionadas; por sí solos no establecen precisión ni exactitud en la detección de errores.

Spellbook sigue siendo un proyecto en evolución y su documentación advierte que algunas directivas complejas de composición de palabras pueden comportarse de forma incompleta. La prueba evalúa el comportamiento de esta versión concreta de Spellbook, no una implementación abstracta de Hunspell.

## Workflow de CI

`.github/workflows/spellbook-dictionary-tests.yml` ejecuta cinco trabajos en matriz, uno por ronda. Cada trabajo descarga los mismos siete diccionarios fijados, compila el runner y comprueba los candidatos contra las muestras correspondientes a su idioma. Se publica un artefacto de texto por ronda:

- `spellbook-dictionary-round-1`
- `spellbook-dictionary-round-2`
- `spellbook-dictionary-round-3`
- `spellbook-dictionary-round-4`
- `spellbook-dictionary-round-5`

El estado de CI indica si los diccionarios se cargaron y las pruebas se ejecutaron correctamente. No elige un ganador a partir de un simple conteo de palabras desconocidas. Los cinco artefactos deben compararse en conjunto antes de seleccionar los candidatos para inglés y español.

## Ejecución local

Con Rust estable, `curl` y `unzip` instalados, desde la raíz del repositorio:

```sh
bash scripts/quality/test-spellbook-dictionaries.sh 1
```

Usa un número de ronda del `1` al `5`. El script descarga los diccionarios fijados en un directorio temporal y lo elimina al terminar.
