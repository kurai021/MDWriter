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

## Resultado de las cinco rondas

Ejecución válida: [GitHub Actions run 50576250454](https://github.com/kurai021/MDWriter/actions/runs/50576250454), commit `2409c0b6fde66ebf14fe0b050656c36332bd9809`. Los cinco trabajos terminaron con éxito y publicaron sus artefactos. Una ejecución preliminar anterior se excluyó porque el runner estaba comparando cada diccionario contra muestras de ambos idiomas; se corrigió antes de consolidar estos datos.

Las cinco rondas contienen **6.173 tokens españoles** y **6.274 tokens ingleses**. Los conteos siguientes son apariciones que Spellbook marcó como no reconocidas, no errores ortográficos confirmados.

### Español

| Candidato | Marcadas / 6.173 | Tasa de cobertura no reconocida | Formas únicas marcadas |
|---|---:|---:|---:|
| **RLA-ES general (`es`)** | **157** | **2,54 %** | **110** |
| RLA-ES España (`es_ES`) | 161 | 2,61 % | 114 |
| RLA-ES México (`es_MX`) | 165 | 2,67 % | 117 |
| RLA-ES Panamá (`es_PA`) | 166 | 2,69 % | 118 |

Conteos por ronda (apariciones marcadas):

| Ronda | `es` | `es_ES` | `es_MX` | `es_PA` |
|---:|---:|---:|---:|---:|
| 1 | 18 | 18 | 18 | 18 |
| 2 | 39 | 39 | 39 | 39 |
| 3 | 37 | 39 | 40 | 40 |
| 4 | 21 | 21 | 25 | 25 |
| 5 | 42 | 44 | 43 | 44 |

Las cuatro variantes son muy parecidas. `es` ofrece la mejor cobertura total y las demás no muestran una ventaja regional en este corpus. Parte de la pequeña diferencia está asociada a nombres propios que la variante general acepta y algunas regionales marcan (por ejemplo, Cirilo, Uribe y Gerónimo).

Entre las formas españolas marcadas aparecen grafías históricas como `á` (28 apariciones como preposición) y `fué`, además de nombres propios y vocabulario técnico de mineralogía y ciencias naturales. No deben interpretarse como errores confirmados.

### Inglés

| Candidato | Marcadas / 6.274 | Tasa de cobertura no reconocida | Formas únicas marcadas |
|---|---:|---:|---:|
| EE. UU. (`en_US`) | 102 | 1,63 % | 82 |
| Reino Unido -ise (`en_GB-ise`) | 80 | 1,28 % | 61 |
| **Reino Unido large (`en_GB-large`)** | **60** | **0,96 %** | **44** |

Conteos por ronda (apariciones marcadas):

| Ronda | `en_US` | `en_GB-ise` | `en_GB-large` |
|---:|---:|---:|---:|
| 1 | 51 | 42 | 32 |
| 2 | 17 | 8 | 7 |
| 3 | 5 | 5 | 3 |
| 4 | 9 | 8 | 5 |
| 5 | 20 | 17 | 13 |

`en_GB-large` tuvo menos formas no reconocidas en **las cinco rondas**. En estas fuentes acepta formas británicas y estadounidenses que los otros candidatos marcan, y cubre también más vocabulario poco frecuente. `en_US` marca varias formas británicas presentes en los textos (`traveller`, `civilised`, `grey`, `honour`, `plough`); `en_GB-ise` marca algunas formas estadounidenses.

## Decisión recomendada

- **Español: RLA-ES general (`es`).** Es la variante con menor número de marcas en el corpus. La diferencia es pequeña, pero las variantes regionales no aportan una mejora observable que justifique fijar una de ellas para la interfaz genérica «Español».
- **Inglés: ESDB / SCOWL `en_GB-large`.** Es el candidato con mayor cobertura en las cinco rondas y el menor número de formas marcadas. Es la mejor opción de estas tres si MDWriter busca evitar alertas sobre vocabulario legítimo de ambas convenciones inglesas.

Esta elección es deliberadamente una decisión de **cobertura**, no una afirmación de que `en_GB-large` tenga mayor precisión al detectar errores: al no introducir listas artificiales de typos, las pruebas no miden cuántas palabras mal escritas podría aceptar un diccionario amplio. Si en el futuro se quiere imponer un estilo ortográfico regional estricto, `en_US` o `en_GB-ise` representan alternativas más específicas.

## Workflow de CI

`.github/workflows/spellbook-dictionary-tests.yml` ejecuta cinco trabajos en matriz, uno por ronda. Cada trabajo descarga los mismos siete diccionarios fijados, compila el runner y comprueba los candidatos contra las muestras correspondientes a su idioma. Se publica un artefacto de texto por ronda:

- [Ronda 1](https://github.com/kurai021/MDWriter/actions/runs/50576250454/artifacts/17345705960)
- [Ronda 2](https://github.com/kurai021/MDWriter/actions/runs/50576250454/artifacts/17346045576)
- [Ronda 3](https://github.com/kurai021/MDWriter/actions/runs/50576250454/artifacts/17345277720)
- [Ronda 4](https://github.com/kurai021/MDWriter/actions/runs/50576250454/artifacts/17346145225)
- [Ronda 5](https://github.com/kurai021/MDWriter/actions/runs/50576250454/artifacts/17345586383)

El estado de CI indica si los diccionarios se cargaron y las pruebas se ejecutaron correctamente. El workflow no elige un ganador automáticamente; la comparación documentada arriba es la interpretación de los cinco resultados.

## Ejecución local

Con Rust estable, `curl` y `unzip` instalados, desde la raíz del repositorio:

```sh
bash scripts/quality/test-spellbook-dictionaries.sh 1
```

Usa un número de ronda del `1` al `5`. El script descarga los diccionarios fijados en un directorio temporal y lo elimina al terminar.
