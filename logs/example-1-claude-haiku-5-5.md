# claude-haiku-5-5 · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 8.2 s · model cost: $0.0015
- Tools used: search_page, web_search, give_answer

## Reasoning chain

Every request carries the system prompt, the tools and the whole conversation so far. Only what is new in each
request is listed here; the `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.5 s)

<details><summary>Request: system prompt + 5 tools + 1 message(s), 1 new · 2085 tokens in</summary>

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


<details><summary>Response · 188 tokens out</summary>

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
    "query": "sourdough starter lactic acid bacteria to yeast ratio recent study",
    "num_results": 5
  }
}
```

</details>

- `search_page` {"query":"lactic acid bacteria yeast ratio starter","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…
- `web_search` {"query":"sourdough starter lactic acid bacteria to yeast ratio recent study","num_results":5}
  → ok: {"query":"sourdough starter lactic acid bacteria to yeast ratio recent study","results":[{"title":"Microbial community assembly in sourdough fermentations","url":"https://doi.org/10.1016/j.ferfo.2026.100033","published":"2026-12-15","extract":"# Microbial community assembly in sourdough fermentation…

**Step 2 · model** (5.6 s)

<details><summary>Request: system prompt + 5 tools + 3 message(s), 2 new · 5343 tokens in</summary>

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
    "query": "sourdough starter lactic acid bacteria to yeast ratio recent study",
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
      "query": "sourdough starter lactic acid bacteria to yeast ratio recent study",
      "results": [
        {
          "title": "Microbial community assembly in sourdough fermentations",
          "url": "https://doi.org/10.1016/j.ferfo.2026.100033",
          "published": "2026-12-15",
          "extract": "# Microbial community assembly in sourdough fermentations Fermented Foods. Published: 2026-12-15. 0 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.ferfo.2026.100033 ## Abstract More than 100 species of lactic acid bacteria and several dozens of yeast species were identified in sourdoughs, and more than a dozen species in the Lactobacillaceae were first described with isolates from sourdough. In sourdoughs, heterofermentative lactobacilli are usually the most abundant microorganisms. The phylogenetic and metabolic diversity of microorganisms in sourdough is well described but the question on which ecological factors shape the composition of microbial communities in sourdough and determine which species are present remains insufficiently answered. This communication therefore aims to synthesise current knowledge on the community assembly in sourdoughs, building on the hypo"
        },
        {
          "title": "Bacterial community dynamics in spontaneous sourdoughs made from wheat, spelt, and rye wholemeal flour",
          "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7142371/",
     …
```

</details>


<details><summary>Response · 1350 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Lactic acid bacteria vs. yeast in sourdough",
    "sections": [
      {
        "heading": "Short answer",
        "body": "The Wikipedia page gives no numeric ratio. It only says a starter contains both lactic acid bacteria (lactobacilli) and wild yeast, and that the bacteria outnumber the yeast in practice. The one concrete number I found is from a 2020 study: in spontaneous wheat, spelt and rye sourdoughs, lactic acid bacteria reached about 10^9 CFU/ml and yeasts about 10^6 CFU/ml, roughly three orders of magnitude more bacteria than yeast. That is one study, not a universal rule."
      },
      {
        "heading": "What the page says",
        "body": "- A starter is a stable culture of lactic acid bacteria and yeast in flour and water.\n- Yeast makes CO2, which leavens the dough; lactic acid bacteria make lactic acid, which gives sourness.\n- Conditions shift the balance: a wetter, warmer starter has more bacterial activity and less yeast growth, while a drier, cooler one has more yeast.\n- The refreshment ratio (how much old starter is mixed with fresh flour and water) also affects stability and pH."
      },
      {
        "heading": "Recent research",
        "body": "Recent papers describe communities of typically one to three bacterial species plus one or two yeast species. Heterofermentative lactobacilli are often the most abundant bacteria. A 2025 Microbiology Spectrum study looked at how…
```

</details>

- `give_answer` {"title":"Lactic acid bacteria vs. yeast in sourdough","sections":[{"heading":"Short answer","body":"The Wikipedia page gives no numeric ratio. It only says a starter contains both lactic acid bacteri…
  → ok: {"shown_to_user":true}

## Answer

### Lactic acid bacteria vs. yeast in sourdough

**Short answer**

The Wikipedia page gives no numeric ratio. It only says a starter contains both lactic acid bacteria (lactobacilli) and wild yeast, and that the bacteria outnumber the yeast in practice. The one concrete number I found is from a 2020 study: in spontaneous wheat, spelt and rye sourdoughs, lactic acid bacteria reached about 10^9 CFU/ml and yeasts about 10^6 CFU/ml, roughly three orders of magnitude more bacteria than yeast. That is one study, not a universal rule.

**What the page says**

- A starter is a stable culture of lactic acid bacteria and yeast in flour and water.
- Yeast makes CO2, which leavens the dough; lactic acid bacteria make lactic acid, which gives sourness.
- Conditions shift the balance: a wetter, warmer starter has more bacterial activity and less yeast growth, while a drier, cooler one has more yeast.
- The refreshment ratio (how much old starter is mixed with fresh flour and water) also affects stability and pH.

**Recent research**

Recent papers describe communities of typically one to three bacterial species plus one or two yeast species. Heterofermentative lactobacilli are often the most abundant bacteria. A 2025 Microbiology Spectrum study looked at how flour type and feeding schedule shape the microbiome. A 2026 Fermented Foods paper tracked how communities establish in artisanal bakeries. I only read abstracts, so I can't confirm their exact cell-count ratios.

Sources:
- [Bacterial community dynamics in spontaneous sourdoughs made from wheat, spelt, and rye wholemeal flour (MicrobiologyOpen, 2020)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7142371/)
- [The role of flour type and feeding schedule on the sourdough microbiome (Microbiology Spectrum, 2025)](https://journals.asm.org/doi/10.1128/spectrum.02380-25)
- [Parallel microbial community successions during sourdough establishment in artisanal bakeries (Fermented Foods, 2026)](https://doi.org/10.1016/j.ferfo.2026.100028)
- [Microbial community assembly in sourdough fermentations (Fermented Foods, 2026)](https://doi.org/10.1016/j.ferfo.2026.100033)

Follow-ups:
- How does temperature change the bacteria-to-yeast balance in a starter?
- What is the refreshment ratio and how do I use it?
- Which lactobacillus species dominate sourdough?

