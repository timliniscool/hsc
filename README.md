<h1 align="center"><a href="https://timliniscool.github.io/hsc/"><img src="icons/readme/banner.svg" width="100%" alt="HSC Question Bank"></a></h1>

<p align="center"><b>Pick a subject and start practising.</b> No ads, no sign-up.</p>

<p align="center">
<a href="https://timliniscool.github.io/hsc/maths/"><img src="icons/readme/maths.svg" width="18%" alt="Mathematics"></a>
<a href="https://timliniscool.github.io/hsc/physics/"><img src="icons/readme/physics.svg" width="18%" alt="Physics"></a>
<a href="https://timliniscool.github.io/hsc/chem/"><img src="icons/readme/chem.svg" width="18%" alt="Chemistry"></a>
<a href="https://timliniscool.github.io/hsc/bio/"><img src="icons/readme/bio.svg" width="18%" alt="Biology"></a>
<a href="https://timliniscool.github.io/hsc/english/"><img src="icons/readme/english.svg" width="18%" alt="English"></a>
<br>
<a href="https://timliniscool.github.io/hsc/history/"><img src="icons/readme/history.svg" width="18%" alt="History"></a>
<a href="https://timliniscool.github.io/hsc/economics/"><img src="icons/readme/economics.svg" width="18%" alt="Economics"></a>
<a href="https://timliniscool.github.io/hsc/business/"><img src="icons/readme/business.svg" width="18%" alt="Business Studies"></a>
<a href="https://timliniscool.github.io/hsc/legal/"><img src="icons/readme/legal.svg" width="18%" alt="Legal Studies"></a>
<a href="https://timliniscool.github.io/hsc/music/"><img src="icons/readme/music.svg" width="18%" alt="Music"></a>
</p>

<p align="center"><a href="https://timliniscool.github.io/hsc/"><b>Open the question bank →</b></a></p>

<details>
<summary>Working on the site</summary>

A companion to [RecallHSC](https://timliniscool.github.io/recallhsc/).

After changing any script, style or data file, run `node tools/stamp.cjs` before committing: visitors’ browsers keep each stamped file for good, so an old stamp means they keep the old files. It also packs the question files.

- **Question files.** The readable ones (`maths/*.json`, `chem/*.json` …) stay on the computer they are made on and are not in this repo: back them up. What is published is `d/`, packed by `tools/pack-banks.cjs`; `node tools/pack-banks.cjs --unpack` writes the readable ones again. After rebuilding a bank run `node tools/bank-tags.cjs`, then the stamp.
- **Pictures and recordings** are served from [hsc-media](https://github.com/timliniscool/hsc-media), next to this folder. `tools/media-out.cjs` takes them out of this repo.
- **Tests:** `node tests/sync.test.cjs`, `node tests/select.test.cjs`.
- **This page’s pictures:** `node tools/readme-art.cjs`.

</details>
