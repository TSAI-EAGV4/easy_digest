# claude-haiku-5-5 · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 10.0 s · model cost: $0.0024
- Tools used: search_page, web_search, give_answer

## Reasoning chain

Every request carries the system prompt, the tools and the whole conversation so far. Only what is new in each
request is listed here; the `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.2 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s), 1 new · 2248 tokens in</summary>

```json
{
  "type": "user",
  "content": {
    "question": "What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?",
    "selected_text": "lactic acid bacteria",
    "page": {
      "title": "Sourdough",
      "url": "https://en.wikipedia.org/wiki/Sourdough",
      "site": "en.wikipedia.org",
      "words": 7670
    }
  }
}
```

</details>


<details><summary>Response · 189 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "lactic acid bacteria yeast ratio starter",
    "max_results": 5
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough starter lactic acid bacteria to yeast ratio study recent research",
    "num_results": 5
  }
}
```

</details>

- `search_page` {"query":"lactic acid bacteria yeast ratio starter","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…
- `web_search` {"query":"sourdough starter lactic acid bacteria to yeast ratio study recent research","num_results":5}
  → ok: {"query":"sourdough starter lactic acid bacteria to yeast ratio study recent research","results":[{"title":"Microbial community assembly in sourdough fermentations","url":"https://doi.org/10.1016/j.ferfo.2026.100033","published":"2026-12-15","extract":"# Microbial community assembly in sourdough fer…

**Step 2 · model** (1.5 s)

<details><summary>Request: system prompt + 6 tools + 3 message(s), 2 new · 5546 tokens in</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "lactic acid bacteria yeast ratio starter",
    "max_results": 5
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough starter lactic acid bacteria to yeast ratio study recent research",
    "num_results": 5
  }
}
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "page_title": "Sourdough",
      "matches": [
        {
          "passage": "Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fermentation process produces lactic acid, which gives the bread its distinctive sour taste and improves its keeping qualities.[1][2]",
          "where": "about 4% into the page"
        },
        {
          "passage": "A drier and cooler starter has less bacterial activity and more yeast growth, which results in the bacterial production of more acetic acid relative to lactic acid. Conversely, a wetter and warmer starter has more bacterial activity and less yeast growth, with more lactic acid relative to acetic acid.[37] The yeasts produce mainly CO2 and ethanol.",
          "where": "about 13% into the page"
        },
        {
          "passage": "The ratio of fermented starter to fresh flour and water is critical in the development and maintenance of a starter. This ratio is called the refreshment ratio.[32][33] Higher refreshment ratios are associated with greater microbial stability in the sourdough. In San Francisco sourdough, the ratio[34] is 40% of the total weight, which is roughly equivalent to 67% of the new-dough's weight. A high refreshment ratio keeps the pH of the…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough starter lactic acid bacteria to yeast ratio study recent research",
      "results": [
        {
          "title": "Microbial community assembly in sourdough fermentations",
          "url": "https://doi.org/10.1016/j.ferfo.2026.100033",
          "published": "2026-12-15",
          "extract": "# Microbial community assembly in sourdough fermentations Fermented Foods. Published: 2026-12-15. 0 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.ferfo.2026.100033 ## Abstract More than 100 species of lactic acid bacteria and several dozens of yeast species were identified in sourdoughs, and more than a dozen species in the Lactobacillaceae were first described with isolates from sourdough. In sourdoughs, heterofermentative lactobacilli are usually the most abundant microorganisms. The phylogenetic and metabolic diversity of microorganisms in sourdough is well described but the question on which ecological factors shape the composition of microbial communities in sourdough and determine which species are present remains insufficiently answered. This communication therefore aims to synthesise current knowledge on the community assembly in sourdoughs, building on the hypo"
        },
        {
          "title": "Microbial Ecology Dynamics during Rye and Wheat Sourdough Preparation",
          "url": "https://doi.org/10.1128/aem.02955-13",
          "published": "2013-10-05",
     …
```

</details>


<details><summary>Response · 249 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough lactic acid bacteria yeast cell count ratio 100:1 typical mature starter",
    "num_results": 4
  }
}
```

</details>

- `web_search` {"query":"sourdough lactic acid bacteria yeast cell count ratio 100:1 typical mature starter","num_results":4}
  → ok: {"query":"sourdough lactic acid bacteria yeast cell count ratio 100:1 typical mature starter","results":[{"title":"Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs","url":"https://pubmed.ncbi.nlm.nih.gov/26439422/","published":null,"extract":"Lactic acid bacterium…

**Step 3 · model** (5.1 s)

<details><summary>Request: system prompt + 6 tools + 5 message(s), 2 new · 7661 tokens in</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough lactic acid bacteria yeast cell count ratio 100:1 typical mature starter",
    "num_results": 4
  }
}
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough lactic acid bacteria yeast cell count ratio 100:1 typical mature starter",
      "results": [
        {
          "title": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs",
          "url": "https://pubmed.ncbi.nlm.nih.gov/26439422/",
          "published": null,
          "extract": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs - PubMed Search: Search Advanced Save Email Send to Display options Full text links Cite Display options ## Abstract Sixteen sourdoughs (FS1-FS16) used for the manufacture of traditional French breads were characterized by strongly acid conditions (median value of pH 3.5). The concentration of free amino acids (FAA) was highly variable, due to different proteolytic activity of flour used for back slopping and of dominant microorganisms. Median value of cell density of lactic acid bacteria (LAB) was 9.2 log CFU/g. The ratio between LAB and yeasts ranged from 10,000:1 to 10:1. According to the culture-dependent method and 16S metagenetics, Lactobacillus sanfranciscensis was the dominant species in French sourdoughs. FS5 and FS15, propagated according to protocols including one back slopping step a"
        },
        {
          "title": "Bacterial community dynamics in spontaneous sourdoughs made from wheat, spelt, and rye wholemeal flour",
          "url": "https://pmc.ncbi.nlm.nih.g…
```

</details>


<details><summary>Response · 1223 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "LAB-to-yeast ratio in sourdough starters",
    "sections": [
      {
        "heading": "Short answer",
        "body": "The Wikipedia page doesn't give a number for the ratio. It says a starter is a stable culture of lactic acid bacteria and yeast, and that the bacteria outnumber the yeast in practice. Research studies report that the bacteria usually outnumber the yeast by a wide margin, often around 100:1 or more, but the exact ratio varies a lot."
      },
      {
        "heading": "What the studies report",
        "body": "- One study of 16 French traditional sourdoughs found the LAB-to-yeast ratio ranged from 10,000:1 to 10:1 (PubMed 26439422).\n- A study of spontaneous wheat, spelt and rye sourdoughs found LAB counts about three orders of magnitude (≈1000×) higher than yeast counts (MicrobiologyOpen, 2020).\n- A 2013 study found the LAB-to-yeast ratio was one of the measures used to show a sourdough had matured after 5 to 7 days of propagation."
      },
      {
        "heading": "Recent research",
        "body": "Yes, there is recent work. A 2026 review in Fermented Foods looks at what shapes which microbes assemble in sourdough. A 2026 study in Applied and Environmental Microbiology looks at how the lactic acid bacterium F. sanfranciscensis affects the yeast M. humilis in a synthetic wheat sourdough medium. I only saw abstracts and did not read the full papers, so I can't confirm their rati…
```

</details>

- `give_answer` {"title":"LAB-to-yeast ratio in sourdough starters","sections":[{"heading":"Short answer","body":"The Wikipedia page doesn't give a number for the ratio. It says a starter is a stable culture of lacti…
  → ok: {"shown_to_user":true}

## Answer

### LAB-to-yeast ratio in sourdough starters

**Short answer**

The Wikipedia page doesn't give a number for the ratio. It says a starter is a stable culture of lactic acid bacteria and yeast, and that the bacteria outnumber the yeast in practice. Research studies report that the bacteria usually outnumber the yeast by a wide margin, often around 100:1 or more, but the exact ratio varies a lot.

**What the studies report**

- One study of 16 French traditional sourdoughs found the LAB-to-yeast ratio ranged from 10,000:1 to 10:1 (PubMed 26439422).
- A study of spontaneous wheat, spelt and rye sourdoughs found LAB counts about three orders of magnitude (≈1000×) higher than yeast counts (MicrobiologyOpen, 2020).
- A 2013 study found the LAB-to-yeast ratio was one of the measures used to show a sourdough had matured after 5 to 7 days of propagation.

**Recent research**

Yes, there is recent work. A 2026 review in Fermented Foods looks at what shapes which microbes assemble in sourdough. A 2026 study in Applied and Environmental Microbiology looks at how the lactic acid bacterium F. sanfranciscensis affects the yeast M. humilis in a synthetic wheat sourdough medium. I only saw abstracts and did not read the full papers, so I can't confirm their ratio figures.

**What the page says about the ratio**

The page notes that the balance shifts with conditions. A drier, cooler starter favors yeast and more acetic acid, while a wetter, warmer one favors bacteria and more lactic acid. It also says the refreshment ratio affects microbial stability.

Sources:
- [Sourdough - Wikipedia](https://en.wikipedia.org/wiki/Sourdough)
- [Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs (PubMed)](https://pubmed.ncbi.nlm.nih.gov/26439422/)
- [Bacterial community dynamics in spontaneous sourdoughs made from wheat, spelt, and rye wholemeal flour](https://pmc.ncbi.nlm.nih.gov/articles/PMC7142371/)
- [Microbial Ecology Dynamics during Rye and Wheat Sourdough Preparation](https://doi.org/10.1128/aem.02955-13)
- [Microbial community assembly in sourdough fermentations](https://doi.org/10.1016/j.ferfo.2026.100033)
- [Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium](https://journals.asm.org/doi/10.1128/aem.01030-26)

Follow-ups:
- How does starter hydration change the bacteria-to-yeast balance?
- Which bacteria and yeast species are most common in sourdough?
- How do I count LAB and yeast cells in a starter?

