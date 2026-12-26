# First M1 run

Worker and driver at d4ea8c2a, Linux 6.18.64 x86-64, AMD EPYC 9V74, four CPU equivalents, 16 GiB, Blood 0.0.23 (#304e45c1), Clang 19.1.7, dev builds. Follow [the build guide](running.md) and run `/tmp/lifeblood-check /tmp/lifeblood bench`. The newer driver also samples cold restores and edit-to-answer.

Round trips include pipe IO. Editing checks and prepares the new definition. A separate execution verifies the answer before each measured warm rerun. Save and open use the same running session. Startup was a single sample. Memory grew by 4,132 KiB over the run.

```text
startup_ns=47424725
edits=0 VmRSS:	   47988 kB
edits=10 VmRSS:	   48196 kB
edits=100 VmRSS:	   48768 kB
edits=500 VmRSS:	   50712 kB
edits=1000 VmRSS:	   52120 kB
edit n=1000 median_ns=26715623 p95_ns=53693990
rerun n=1000 median_ns=78697 p95_ns=607851
identical n=100 median_ns=6488603 p95_ns=12119389
save n=20 median_ns=546427 p95_ns=1476371
open n=20 median_ns=5387515 p95_ns=9569300
PASS checks/edit=1 checks/identical=0 warm_words=0 warm_steps>0
```
