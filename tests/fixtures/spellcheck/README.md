# Spellcheck dictionary evaluation samples

These are short, attribution-preserving excerpts used only to compare candidate
Hunspell dictionaries. They are deliberately small: each sample is roughly a
page or less, not a full-book corpus.

## Sources

| Fixture | Work and author | Selected passage | Source |
|---|---|---|---|
| `es-literary.txt` | *Tres novelas ejemplares y un prólogo* — Miguel de Unamuno (1920) | Prologue, section II, pp. 13–15 | [Project Gutenberg eBook 55916](https://www.gutenberg.org/files/55916/55916-h/55916-h.htm) |
| `es-scientific.txt` | *Reglas y consejos sobre investigación científica* — Santiago Ramón y Cajal (1923 edition) | Scientific-method discussion, pp. 100–103 | [Project Gutenberg eBook 66373](https://www.gutenberg.org/files/66373/66373-h/66373-h.htm) |
| `en-literary.txt` | “The Purloined Letter” — Edgar Allan Poe (1844) | Opening scene | [Project Gutenberg eBook 2148](https://www.gutenberg.org/files/2148/2148-h/2148-h.htm) |
| `en-scientific.txt` | *On the Origin of Species* — Charles Darwin (1859) | Introduction | [Project Gutenberg eBook 1228](https://www.gutenberg.org/files/1228/1228-h/1228-h.htm) |

## Public-domain and editorial notes

The underlying works are public domain. The authors died in 1936 (Unamuno),
1934 (Ramón y Cajal), 1849 (Poe), and 1882 (Darwin). Panama's Law 64 of 2012,
Article 59, establishes a general term of the author's life plus 70 years;
Article 64 states that works whose economic rights have expired enter the
public domain. These authors' works are beyond that term, including the
longer transitional period applicable to older works.

Project Gutenberg identifies these eBooks as public domain in the United
States. Its own guidance asks users outside the United States to verify local
law; the Panama term above is the additional local check. We are not copying
Project Gutenberg's trademark, ebook wrapper, illustrations, or editorial
front matter into the fixtures.

The Cajal transcription states that spelling was updated to the RAE rules
published in 2010. The Unamuno excerpt is kept close to the source; one
historical accentuation (`sólo`) was normalized to modern `solo` so that
the test does not penalize a dictionary for following current orthography.
Minor OCR/transcription artifacts and page furniture have been omitted.
No modern translations or copyrighted secondary editions are used.

## Evaluation cautions

- These are representative samples, not a complete language corpus.
- Proper names, foreign expressions, initials, and historical spellings must
  be reviewed separately rather than blindly counted as dictionary failures.
- The English science sample intentionally retains British forms such as
  `honoured`; this helps reveal how dialect-specific dictionaries behave.
- A high recognition rate is not sufficient by itself. Candidate dictionaries
  must also flag deliberately misspelled control words.
- Record the exact dictionary release and source revision used for every run.
