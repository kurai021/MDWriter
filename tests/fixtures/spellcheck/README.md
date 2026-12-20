# Corpus de evaluación de diccionarios para Spellbook

Este directorio sustituye por completo el corpus anterior de evaluación de spellcheck.

## Diseño de las pruebas

Hay **cinco rondas independientes**. Cada ronda contiene cuatro muestras: literatura en inglés, texto científico/técnico en inglés, literatura en español y texto científico/técnico en español.

Los candidatos se comparan exclusivamente con las muestras de su idioma. Los cuatro diccionarios españoles se prueban contra los dos fragmentos en español; los tres diccionarios ingleses, contra los dos fragmentos en inglés. Así se evita que una comparación de cobertura se convierta en una simple medición de palabras de otro idioma.

Las 20 muestras son fragmentos continuos de las ediciones en texto plano de Project Gutenberg enlazadas abajo. Se selecciona un límite natural de párrafo y se conserva el fragmento de origen. Este repositorio no añade, elimina, reescribe, normaliza, corrige ni edita palabras dentro de las muestras. Se conservan los saltos de línea, puntuación, mayúsculas, acentos, formas históricas y convenciones de cada fuente.

No hay listas de palabras escritas a mano, vocabulario añadido, listas de typos, respuestas esperadas, listas de exclusión ni excepciones por diccionario. Nombres propios, términos técnicos, préstamos, abreviaturas y grafías históricas permanecen en las muestras. Una palabra marcada **no es automáticamente un error ortográfico**: significa que el diccionario candidato no la aceptó.

## Fuentes

| Ronda | Muestra | Obra y autor | Pasaje | Fuente original |
|---:|---|---|---|---|
| 1 | `en-literary` | *The Scarlet Letter* — Nathaniel Hawthorne | Chapter I, The Prison Door | [eBook 33](https://www.gutenberg.org/cache/epub/33/pg33.txt) |
| 2 | `en-literary` | *Frankenstein; or, The Modern Prometheus* — Mary Wollstonecraft Shelley | Letter I | [eBook 84](https://www.gutenberg.org/cache/epub/84/pg84.txt) |
| 3 | `en-literary` | *The Adventures of Sherlock Holmes* — Arthur Conan Doyle | A Scandal in Bohemia | [eBook 1661](https://www.gutenberg.org/cache/epub/1661/pg1661.txt) |
| 4 | `en-literary` | *The Time Machine* — H. G. Wells | Chapter I, Introduction | [eBook 35](https://www.gutenberg.org/cache/epub/35/pg35.txt) |
| 5 | `en-literary` | *Wuthering Heights* — Emily Brontë | Chapter I | [eBook 768](https://www.gutenberg.org/cache/epub/768/pg768.txt) |
| 1 | `en-scientific` | *The Natural History of Selborne* — Gilbert White | Letter I to Thomas Pennant | [eBook 1408](https://www.gutenberg.org/cache/epub/1408/pg1408.txt) |
| 2 | `en-scientific` | *Astronomy* — Agnes M. Clerke; Section IV by J. E. Gore | Section IV, Chapter I, The Stars and Constellations | [eBook 77516](https://www.gutenberg.org/cache/epub/77516/pg77516.txt) |
| 3 | `en-scientific` | *The Geological History of Plants* — Sir John William Dawson | Chapter I | [eBook 51021](https://www.gutenberg.org/cache/epub/51021/pg51021.txt) |
| 4 | `en-scientific` | *The Physical Basis of Mind* — George Henry Lewes | Preface | [eBook 60212](https://www.gutenberg.org/cache/epub/60212/pg60212.txt) |
| 5 | `en-scientific` | *The Andes and the Amazon* — James Orton | Chapter VII, Geological History of South America | [eBook 19209](https://www.gutenberg.org/cache/epub/19209/pg19209.txt) |
| 1 | `es-literary` | *La Regenta* — Leopoldo Alas «Clarín» | Prólogo | [eBook 17073](https://www.gutenberg.org/cache/epub/17073/pg17073.txt) |
| 2 | `es-literary` | *Pepita Jiménez* — Juan Valera | Narración inicial | [eBook 17223](https://www.gutenberg.org/cache/epub/17223/pg17223.txt) |
| 3 | `es-literary` | *Fortunata y Jacinta* — Benito Pérez Galdós | Parte primera, inicio | [eBook 17013](https://www.gutenberg.org/cache/epub/17013/pg17013.txt) |
| 4 | `es-literary` | *Misericordia* — Benito Pérez Galdós | Capítulo I | [eBook 21831](https://www.gutenberg.org/cache/epub/21831/pg21831.txt) |
| 5 | `es-literary` | *La Tribuna* — Emilia Pardo Bazán | Prólogo | [eBook 17491](https://www.gutenberg.org/cache/epub/17491/pg17491.txt) |
| 1 | `es-scientific` | *El Mar* — Jules Michelet | Libro primero, I, El mar desde la playa | [eBook 26284](https://www.gutenberg.org/cache/epub/26284/pg26284.txt) |
| 2 | `es-scientific` | *Catálogo Instructivo de las Colecciones Mineralógicas* — Enrique Martín Hermitte y G. Bodenbender | I, Caracteres morfológicos | [eBook 20159](https://www.gutenberg.org/cache/epub/20159/pg20159.txt) |
| 3 | `es-scientific` | *Socialismo y ciencia positiva* — Enrico Ferri; traducción de Roberto J. Payró | Primera parte, capítulo I | [eBook 54282](https://www.gutenberg.org/cache/epub/54282/pg54282.txt) |
| 4 | `es-scientific` | *Historia de América* — Juan Ortega Rubio | Capítulo I, Unidad y variedad de la especie humana | [eBook 57960](https://www.gutenberg.org/cache/epub/57960/pg57960.txt) |
| 5 | `es-scientific` | *Historia natural y moral de las Indias* — José de Acosta | Libro primero, capítulo primero | [eBook 70219](https://www.gutenberg.org/cache/epub/70219/pg70219.txt) |

## Notas de procedencia

- La transcripción de *The Andes and the Amazon* declara que conserva la acentuación y la ortografía originales.
- La transcripción de *El Mar* declara que la ortografía original no fue actualizada.
- La transcripción de *Historia natural y moral de las Indias* explica que no se corrigieron los errores tipográficos, de puntuación ni de ortografía evidentes de la edición antigua.
- Los demás fragmentos se extraen directamente de los archivos de texto de Project Gutenberg enlazados. Este proyecto no modifica su ortografía.

El corpus abarca épocas y registros diferentes. Las formas literarias y científicas antiguas pueden aparecer como desconocidas para diccionarios modernos; deben analizarse como vocabulario de la fuente, no contarse automáticamente como falsos positivos o errores reales.
