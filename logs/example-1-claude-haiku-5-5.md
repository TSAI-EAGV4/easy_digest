# claude-haiku-5-5 · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 10.3 s · model cost: $0.0023
- Tools used: search_page, web_search, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.3 s)

<details><summary>Request: system prompt + 5 tools + 1 message(s) · 2085 tokens read</summary>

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
      "words": 7763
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
    "query": "sourdough starter lactic acid bacteria to yeast ratio recent research",
    "num_results": 5
  }
}
```

</details>

- `search_page` {"query":"lactic acid bacteria yeast ratio starter","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…
- `web_search` {"query":"sourdough starter lactic acid bacteria to yeast ratio recent research","num_results":5}
  → ok: {"query":"sourdough starter lactic acid bacteria to yeast ratio recent research","results":[{"title":"Microbial community assembly in sourdough fermentations","url":"https://doi.org/10.1016/j.ferfo.2026.100033","published":"2026-12-15","extract":"# Microbial community assembly in sourdough fermentat…

**Step 2 · model** (1.7 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiGh3… · 5463 tokens read</summary>

```json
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
      "query": "sourdough starter lactic acid bacteria to yeast ratio recent research",
      "results": [
        {
          "title": "Microbial community assembly in sourdough fermentations",
          "url": "https://doi.org/10.1016/j.ferfo.2026.100033",
          "published": "2026-12-15",
          "extract": "# Microbial community assembly in sourdough fermentations Fermented Foods. Published: 2026-12-15. 0 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.ferfo.2026.100033 ## Abstract More than 100 species of lactic acid bacteria and several dozens of yeast species were identified in sourdoughs, and more than a dozen species in the Lactobacillaceae were first described with isolates from sourdough. In sourdoughs, heterofermentative lactobacilli are usually the most abundant microorganisms. The phylogenetic and metabolic diversity of microorganisms in sourdough is well described but the question on which ecological factors shape the composition of microbial communities in sourdough and determine which species are present remains insufficiently answered. This communication therefore aims to synthesise current knowledge on the community assembly in sourdoughs, building on the hypo"
        },
        {
          "title": "Acid-mediated selection and metabolic interactions drive robust assembly of sourdough starter communities across variable initial ratios",
          "url": "https://doi.org/10.1…
```

</details>


<details><summary>Response · 270 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough lactic acid bacteria yeast ratio 100:1 cfu/g typical mature sourdough",
    "num_results": 4
  }
}
```

</details>

- `web_search` {"query":"sourdough lactic acid bacteria yeast ratio 100:1 cfu/g typical mature sourdough","num_results":4}
  → ok: {"query":"sourdough lactic acid bacteria yeast ratio 100:1 cfu/g typical mature sourdough","results":[{"title":"Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs","url":"https://pubmed.ncbi.nlm.nih.gov/26439422/","published":null,"extract":"Lactic acid bacterium an…

**Step 3 · model** (5.1 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiGh3… · 7581 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough lactic acid bacteria yeast ratio 100:1 cfu/g typical mature sourdough",
      "results": [
        {
          "title": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs",
          "url": "https://pubmed.ncbi.nlm.nih.gov/26439422/",
          "published": null,
          "extract": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs - PubMed Search: Search Advanced Save Email Send to Display options Full text links Cite Display options ## Abstract Sixteen sourdoughs (FS1-FS16) used for the manufacture of traditional French breads were characterized by strongly acid conditions (median value of pH 3.5). The concentration of free amino acids (FAA) was highly variable, due to different proteolytic activity of flour used for back slopping and of dominant microorganisms. Median value of cell density of lactic acid bacteria (LAB) was 9.2 log CFU/g. The ratio between LAB and yeasts ranged from 10,000:1 to 10:1. According to the culture-dependent method and 16S metagenetics, Lactobacillus sanfranciscensis was the dominant species in French sourdoughs. FS5 and FS15, propagated according to protocols including one back slopping step a"
        },
        {
          "title": "Microbial Ecology Dynamics during Rye and Wheat Sourdough Preparation | Applied and Environmental Microbiology",
          "url": "https://journals.asm.…
```

</details>


<details><summary>Response · 1140 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Bacteria-to-yeast ratio in sourdough starters",
    "sections": [
      {
        "heading": "Short answer",
        "body": "The page doesn't give a number for the ratio. It only says a starter is a stable culture of lactic acid bacteria and yeast in flour and water, where the bacteria produce lactic acid and the yeast produces CO2. Research on individual starters varies widely: one study of 16 French sourdoughs found the bacteria-to-yeast ratio ranged from 10,000:1 to 10:1, so there is no single usual figure."
      },
      {
        "heading": "What the page says",
        "body": "- The bacteria outnumber the yeast in the sense that the page describes them as a stable pair, with bacteria metabolising sugars the yeast can't.\n- Conditions shift the balance: a drier, cooler starter gives more yeast growth, and a wetter, warmer one gives more bacterial activity.\n- The refreshment ratio (how much old starter is mixed with new flour and water) affects microbial stability and pH, which favours lactobacilli or acid-tolerant yeasts."
      },
      {
        "heading": "Recent research",
        "body": "Several recent papers study how these communities form and how the ratio varies. A 2026 paper in the International Journal of Food Microbiology looks at how starter communities assemble across different initial ratios. A 2026 Applied and Environmental Microbiology paper finds that the bacterium Fructilact…
```

</details>

- `give_answer` {"title":"Bacteria-to-yeast ratio in sourdough starters","sections":[{"heading":"Short answer","body":"The page doesn't give a number for the ratio. It only says a starter is a stable culture of lacti…
  → ok: {"shown_to_user":true}

## Answer

### Bacteria-to-yeast ratio in sourdough starters

**Short answer**

The page doesn't give a number for the ratio. It only says a starter is a stable culture of lactic acid bacteria and yeast in flour and water, where the bacteria produce lactic acid and the yeast produces CO2. Research on individual starters varies widely: one study of 16 French sourdoughs found the bacteria-to-yeast ratio ranged from 10,000:1 to 10:1, so there is no single usual figure.

**What the page says**

- The bacteria outnumber the yeast in the sense that the page describes them as a stable pair, with bacteria metabolising sugars the yeast can't.
- Conditions shift the balance: a drier, cooler starter gives more yeast growth, and a wetter, warmer one gives more bacterial activity.
- The refreshment ratio (how much old starter is mixed with new flour and water) affects microbial stability and pH, which favours lactobacilli or acid-tolerant yeasts.

**Recent research**

Several recent papers study how these communities form and how the ratio varies. A 2026 paper in the International Journal of Food Microbiology looks at how starter communities assemble across different initial ratios. A 2026 Applied and Environmental Microbiology paper finds that the bacterium Fructilactobacillus sanfranciscensis impairs the fitness of the yeast Maudiozyma humilis in synthetic wheat sourdough. Older work, including a 2013 study of rye and wheat sourdoughs, also used the bacteria-to-yeast ratio as a maturity marker. I did not read these papers in full, so the exact ratios in them are unverified.

Sources:
- [Sourdough – Wikipedia](https://en.wikipedia.org/wiki/Sourdough)
- [Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs (PubMed)](https://pubmed.ncbi.nlm.nih.gov/26439422/)
- [Acid-mediated selection and metabolic interactions drive robust assembly of sourdough starter communities across variable initial ratios](https://doi.org/10.1016/j.ijfoodmicro.2026.111800)
- [Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium](https://journals.asm.org/doi/10.1128/aem.01030-26)
- [Microbial Ecology Dynamics during Rye and Wheat Sourdough Preparation](https://journals.asm.org/doi/full/10.1128/aem.02955-13)

Follow-ups:
- What does the refreshment ratio mean for starter maintenance?
- How does temperature change the balance of yeast and bacteria?
- Which lactic acid bacteria are most common in sourdough?

