# M20 · Restricted image execution on Linux

Use the [guard](../../apps/lifeblood-guard/main.blood) as a small document host. With no arguments it displays stdin as text, without opening a session, checking source or processing commands. Printable ASCII and newlines pass through. It doubles backslashes and prints all other bytes as hexadecimal escapes, including terminal controls and non-ASCII text.

Build both programs from the same checkout with the [documented toolchain](running.md). Keep the binaries in a directory controlled by the host.

```sh
blood load --stage-only .
bin=$(mktemp -d)
blood build --dev blood.drive.lifeblood -o "$bin/lifeblood"
blood build --dev lifeblood_guard.main -o "$bin/lifeblood-guard"
"$bin/lifeblood-guard" < docs/lifeblood/handles.image
"$bin/lifeblood-guard" --run "$bin/lifeblood" < docs/lifeblood/handles.image
blood test --dev apps/lifeblood-guard/ compiler/drive/lifeblood/runtime_tests.blood
```

The second invocation prints 42. The host supplies the absolute UTF-8 path to a trusted worker. Each `--run` authorizes exactly one input stream and one image evaluation. Keep the selected bytes unchanged between review and execution. A new invocation starts in static mode unless explicitly authorized again. An image cannot request a grant or select a worker.

## Enforcement

- The host reads at most 1 MiB plus a one-byte overflow probe. It rejects oversized documents before spawning. It copies the bytes to a fixed filename inside a new mode-0700 directory. The worker receives no document path, input commands or save destination.
- The host launches `/usr/bin/prlimit` with a fresh process group, null stdin and stderr, and only `TMPDIR` in the supplied environment. The private working directory also holds the result and the CLI's temporary compiler store. Missing tools and launch errors fail closed.
- Linux imposes an eight-second CPU limit, 1 GiB of virtual address space, a 32 MiB per-file limit and zero core file size. The host imposes a twelve-second wall timeout on the child. These limits include compilation. Reading stdin precedes that timer.
- Ctrl-C cancels a run. A supervising host can send SIGTERM to the guard to revoke it. The guard checks for signals before launch, between waits of at most 10 ms and before accepting the result. Cancellation, revocation or timeout aborts and reaps the group leader, signals the group and discards the result. The guard removes the private tree on normal and error returns. Killing the guard with SIGKILL can leave temporary files behind.
- The [guest compiler](../../compiler/drive/lifeblood/compile.blood) grants zero host capabilities and disables FFI. The worker uses the [denying provider](../../compiler/drive/lifeblood/runtime.blood) for native requests, including on restored entries. No native canvas, environment, filesystem or process service is granted. A successful worker may return at most 64 KiB of output, displayed with the same escaping as static input. Publication cannot be undone.

## Scope

The guard separates a single VM evaluation from the viewing process. It relies on the trusted compiler, VM, runtime, worker and operating system to enforce their contracts. Both processes still run as the same user. Resource limits do not restrict system calls, isolate the network or filesystem at kernel level, close arbitrary inherited descriptors, or cap total disk usage across files. Use static mode for unfamiliar documents when those risks matter. A production viewer would need independently reviewed OS confinement and budget tests on its deployment target. The interactive CLI and embedded sessions continue to assume trusted input.
