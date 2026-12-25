# Extended rendering fixture

Inline dollar math: $E = mc^2$.

Inline parenthesis math: \(a^2 + b^2 = c^2\).

Display dollar math:

$$
\int_0^1 x^2 \, dx = \frac{1}{3}
$$

Display bracket math:

\[
\sum_{n=1}^{\infty} \frac{1}{n^2} = \frac{\pi^2}{6}
\]

## Explicit Mermaid fence

```mermaid
flowchart TD
  A[Markdown] --> B[Preview]
```

## Legacy bare sequence diagram

```
sequenceDiagram
  participant U as User
  participant M as MDWriter
  U->>M: Type Markdown
  M-->>U: Render preview
```

## Legacy bare Gantt diagram

```
gantt
  title Release plan
  section Editor
  Source editing :done, a1, 2026-01-01, 2d
  Preview :active, a2, after a1, 2d
```

## Highlighted code

```typescript
export function greet(name: string): string {
  return `Hello, ${name}`;
}
```
