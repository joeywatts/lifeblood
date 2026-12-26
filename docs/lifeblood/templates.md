# M4 · Quoting ordinary Blood

[Build the worker](running.md) or use the Linux preview. Run the [example](templates.live) in a scratch directory. The prompt accepts one line per submission.

## Build, transform and run

```blood
struct Movie { minutes: u64, title: str }
let film: Code<Movie> = quote { Movie { minutes: 98, title: "Moon" } }
macro duration(m: Code<Movie>) -> Code<u64> { quote { $m.minutes } }
let length = duration(film)
inspect(length)
eval(length)
```

The first quote stores a constructor. Calling duration splices that tree into a field access. Inspection shows both pieces, and evaluation returns 98. Replacing film later leaves length pointing to the original tree. Calls to named Blood functions inside a template still follow edits to those functions.

```blood
:expand duration!(film)
duration!(Movie { minutes: 50, title: "Sun" })
```

The bang runs the transformer on the VM during expansion. The first command previews the composed block. The second evaluates the expansion to 50. A raw argument must be a closed expression of the declared type. Use an existing Code value to pass a tree directly.

## Match a splice

```blood
let fallback: Code<u64> = quote { 0 }
fn original(x: Code<u64>) -> Code<Movie> { match x { quote { $m.minutes } => m.clone(), _ => quote { Movie { minutes: 0, title: "unknown" } } } }
eval(original(length)).minutes
eval(original(fallback)).minutes
```

These produce 98 and 0. The pattern binds the movie stored in the duration template. The fallback gives this result type a second shape. Blood rejects an unreachable wildcard when only one shape exists. As the image gains shapes, a previously exhaustive match can also need a new arm. Such edits fail before publication.

The parser compares template tokens, ignoring whitespace. Match a named Code parameter against a shape already in the image. A hole binds a splice that was recorded at construction. An inline record literal inside a closed block has no separately addressable children. Two shapes with the same tokens and different splice types are ambiguous in a pattern.

## Broader syntax and types

```blood
enum Rating { Good(u64), Bad }
let rating: Code<Rating> = quote { Rating.Good(42) }
let score: Code<u64> = quote { match $rating { .Good(x) => x, .Bad => 0 } }
eval(score)
fn inc(n: u64) -> u64 { n + 1 }
let plus: Code<fn(u64) -> u64> = quote { inc }
let applied: Code<u64> = quote { let f = $plus; f(41) }
eval(applied)
```

Both return 42. Binding the function to a local before calling it works with Blood's call syntax. The checker also covers signed numbers, floats, strings, tuples, fixed arrays, user-defined generic records and loops.

## Representation and boundaries

* Code<T> uses Blood's type parser. Expr<T> is an alias for new result types. The [M3](typed.md) meanings of Expr, Expr<u64> and Expr<bool> remain available, including their open input it. Use Code consistently across new splices. The two representations do not implicitly convert.
* Each result type has a generated Blood enum. Each distinct template contributes a variant with typed children. The evaluator is a normal Blood method containing the original blocks in match arms. This lets Blood check ownership, field access, generic specialization and control flow. A splice calls the child's evaluator in a separate scope. Repeated occurrences repeat evaluation. Use a local let to evaluate once.
* The trusted local image stores type spellings, ordered template definitions, lowered functions and constructor trees. Format 4 can read earlier headers. Opening rebuilds and checks the candidate before publication. Constructor numbers are local to that schema. Do not transplant a term row alone into another image. General runtime values are displayed from BIR metadata. Store the quote to retain an arbitrary calculation. Only numeric u64 and boolean scalar snapshots have independent value records.
* This is open-ended pure expression syntax within the resident Blood package. Effects, arbitrary item quotation, loaded standard-library packages, borrowed results escaping a frame and arbitrary external resources are outside this prototype. Named splices are supported. The identifiers lbRoot and lbSplice are reserved in templates. Keep images and input trusted.
* A new shape grows its enum and can invalidate its users. Each image admits up to 64 families and 256 shapes per family within the existing source and VM budgets. The next design step is a typed syntax arena with lexical identities and child types supplied by the frontend. That would let patterns descend inside closed blocks without coupling the set of arms to every new template.
