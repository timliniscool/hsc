# HSC Question Bank

HSC Mathematics questions by course, topic and difficulty: https://timliniscool.github.io/hsc/

A companion to [RecallHSC](https://timliniscool.github.io/recallhsc/). The question banks are built in the RecallHSC repository (`tools/maths-*.cjs`) and copied here.

After changing any script, style or data file, run `node tools/stamp.cjs` before committing: visitors’ browsers keep each stamped file for good, so an old stamp means they keep the old files. It also packs the question files.

- **Question files.** The readable ones (`maths/*.json`, `chem/*.json` …) stay on the computer they are made on and are not in this repo: back them up. What is published is `d/`, packed by `tools/pack-banks.cjs`; `node tools/pack-banks.cjs --unpack` writes the readable ones again. After rebuilding a bank run `node tools/bank-tags.cjs`, then the stamp.
- **Pictures and recordings** are served from [hsc-media](https://github.com/timliniscool/hsc-media), next to this folder. `tools/media-out.cjs` takes them out of this repo.
- **Tests:** `node tests/sync.test.cjs`, `node tests/select.test.cjs`.
