# DataWeave Markdown Fenced-Block Manual QA Fixture

Use this file in VS Code / VSCodium / Cursor / Windsurf **with** and **without** an explicit `text.html.markdown` injection grammar to experimentally verify fenced-block highlighting behavior.

## Fence with `dataweave`

```dataweave
%dw 2.0
/* Multi-line
   comment --- stays inside comment */
output application/json
---
{
  greeting: "Hello $(upper(payload.name default 'world'))!",
  ratio: 10 / 2 + 6 / 3,
  pattern: /[A-Z]+/,
  born: |2023-05-01|,
  time: |09:30:00.123-05:00|
}
```

## Fence with `dw`

```dw
%dw 2.0
output application/json
---
payload.users map ((u, i) -> { id: u.id!, idx: i })
```

## Fence with `dwl`

```dwl
%dw 2.0
internal var meta = { k: 1 } <~ "v"
---
payload update { case .status! -> "active" }
```

## Tilde fence with `dw`

~~~dw
%dw 2.0
---
1.5e-3
~~~
