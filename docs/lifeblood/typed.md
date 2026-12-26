# M3 · Typed code and local bindings

Build the [worker and checker](running.md). Run [typed.live](typed.live) from a scratch directory. All commands are single lines. The image belongs to a trusted local user.

## Match a program

```blood
let short: Expr<bool> = quote { it < 120 }
at(short, 100)
fn cutoff(p: Expr<bool>) -> Expr<u64> { match p { quote { it < $n } => n.clone(), _ => quote { 0 } } }
eval(cutoff(short))
```

The first line builds a predicate. The second supplies a movie length in minutes and returns true. The function recognizes a specific tree shape and extracts its right operand. The last line evaluates that operand to 120. A different shape takes the fallback arm. This is structural matching, so `120 > it` takes the fallback too.

A dollar inside a match pattern **binds** a subtree. A dollar in the body **inserts** one. Blood checks the types of both.

```blood
fn relax(p: Expr<bool>) -> Expr<bool> { match p { quote { it < $n } => quote { it <= $n }, _ => p.clone() } }
at(relax(short), 120)
let price: Expr<u64> = quote { if $short { 42 } else { 0 } }
at(price, 110)
```

The predicate can also be composed with `&&`, `||` and `!`. Comparisons take unsigned integers. Branches and quoted let bindings produce unsigned integers. Only the selected branch runs. A splice like `quote { $short + 1 }` fails during checking. The previous calculation remains available through `:run`.

## Introduce a name safely

```blood
macro once(x, y) = quote { let tmp = $x; tmp + tmp + $y }
let tmp = 7
:expand once!(10, tmp)
once!(10, tmp)
```

The generated binding holds 10. The last operand still reads the caller's 7. Even a caller named `lbLocal0` must get 27. Unlike duplicating the first splice, the initializer runs once. Use the explicit function signature for macros returning a predicate.

```blood
macro under(x: Expr<u64>) -> Expr<bool> { quote { $x < 120 } }
under!(99)
```

## How far this goes

* In the live dialect, `Expr<u64>` and `Expr<bool>` lower to the Blood enums `Expr` and `Predicate` in the guest prelude. Bare `Expr` retains its M2 meaning. This closed family supports two result types. There is no general quotation of arbitrary Blood types, records, closures or effects. Unannotated numeric captures are the default. A boolean capture works in a boolean operand position. The open input `it` is numeric.
* A quote immediately followed by an arm arrow becomes a Blood constructor pattern. The frontend handles binding, arm checks and ownership. Use simple names for pattern splices. Clone a borrowed subtree when returning it.
* Introduced numeric locals use lexical distances. Building or interpreting a tree needs no fresh identifiers. During expansion the printer chooses a prefix absent from caller slots and exposed operation names. Spliced caller syntax travels separately from local references. Exposed calls introduced by a template are qualified in the live namespace. Unbound local references and stray expansion slots fail on export.
* This hygiene covers the quoted let form and ordinary closed splices. Raw constructors are available to trusted programmers. A transformer that manually extracts a body with free local indices and moves it under another binder can change its meaning. General scope tracking for such rewrites, nested quotation stages and full definition-site syntax objects remain open.
* The worker checks explicit annotations directly. For ambiguous calls the resident compiler can check several candidate entry signatures before executing one. Free `eval` and `at` calls are reserved live syntax for method dispatch. Numeric M2 functions continue to use the same source spelling.
* Format 3 records boolean values, predicate calculations and boolean results. Closed trees use ordinary quote syntax with regenerated local names. Readers accept M1 and M2 headers and recheck the whole candidate before publication. Saved functions contain any already expanded calls. Redefining a transformer affects future expansions.
