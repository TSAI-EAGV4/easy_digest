# claude-haiku-5-5 · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 9.8 s · model cost: $0.0023
- Tools used: search_page, web_search, give_answer

## Reasoning chain

**Step 1 · model** (1.3 s)
- `search_page` {"query":"lactic acid bacteria yeast ratio","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…
- `web_search` {"query":"sourdough starter lactic acid bacteria to yeast ratio recent research study","num_results":5}
  → ok: {"query":"sourdough starter lactic acid bacteria to yeast ratio recent research study","results":[{"title":"Microbial community assembly in sourdough fermentations","url":"https://doi.org/10.1016/j.ferfo.2026.100033","published":"2026-12-15","extract":"# Microbial community assembly in sourdough fer…

**Step 2 · model** (1.7 s)
- `web_search` {"query":"sourdough typical cell counts lactic acid bacteria yeast ratio 100:1 CFU per gram","num_results":4}
  → ok: {"query":"sourdough typical cell counts lactic acid bacteria yeast ratio 100:1 CFU per gram","results":[{"title":"Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs","url":"https://pubmed.ncbi.nlm.nih.gov/26439422/","published":null,"extract":"Lactic acid bacterium …

**Step 3 · model** (4.8 s)
- `give_answer` {"title":"LAB-to-yeast ratio in sourdough starters","sections":[{"heading":"Short answer","body":"The Wikipedia page gives no numeric ratio. It only says a starter is a stable culture of lactic acid b…
  → ok: {"shown_to_user":true}

## Answer

### LAB-to-yeast ratio in sourdough starters

**Short answer**

The Wikipedia page gives no numeric ratio. It only says a starter is a stable culture of lactic acid bacteria and yeast, and that the two depend on each other: the yeast produces CO2 for leavening, and the bacteria produce lactic acid for flavour. Published counts show that bacteria usually outnumber yeast by a wide margin, but the exact ratio varies a lot.

**What the studies report**

- A French study of 16 traditional sourdoughs found the LAB-to-yeast ratio ranged from 10,000:1 to 10:1.
- A Tunisian study of fermented doughs found ratios from about 1:1 to 200:1.
- A spontaneous wheat, spelt and rye sourdough study found LAB around 10^9 CFU/ml versus yeast around 10^6 CFU/ml, about three orders of magnitude (roughly 1000:1).

**Recent research**

Yes. Recent papers include a 2026 review in Fermented Foods on how microbial communities assemble in sourdough, a 2026 Applied and Environmental Microbiology study on how the bacterium F. sanfranciscensis affects the yeast M. humilis, and a 2026 Fermented Foods study on how sourdoughs establish in artisanal bakeries. These focus on which species coexist and why, rather than on a single standard ratio. I only saw their abstracts, and the dates in the search results look unusual, so check them on the journal sites.

Sources:
- [Sourdough (Wikipedia)](https://en.wikipedia.org/wiki/Sourdough)
- [Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs](https://pubmed.ncbi.nlm.nih.gov/26439422/)
- [Microflora distribution and species ratio of Tunisian fermented doughs for bakery industry](https://doi.org/10.5897/ajb2007.000-2330)
- [Bacterial community dynamics in spontaneous sourdoughs made from wheat, spelt, and rye wholemeal flour](https://pmc.ncbi.nlm.nih.gov/articles/PMC7142371/)
- [Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium](https://journals.asm.org/doi/10.1128/aem.01030-26)
- [Microbial community assembly in sourdough fermentations](https://doi.org/10.1016/j.ferfo.2026.100033)

Follow-ups:
- Which bacteria and yeasts usually dominate a sourdough?
- How does temperature change the balance of bacteria and yeast?
- How do I measure the bacteria-to-yeast ratio in my own starter?

