# claude-haiku-5-5 · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 10.5 s · model cost: $0.0017
- Tools used: search_page, web_search, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.5 s)

<details><summary>Request: system prompt + 5 tools + 1 message(s) · 2378 tokens read</summary>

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


<details><summary>Response · 186 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "lactic acid bacteria yeast ratio",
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

- `search_page` {"query":"lactic acid bacteria yeast ratio","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…
- `web_search` {"query":"sourdough starter lactic acid bacteria to yeast ratio recent study","num_results":5}
  → ok: {"query":"sourdough starter lactic acid bacteria to yeast ratio recent study","results":[{"title":"Microbial community assembly in sourdough fermentations","url":"https://doi.org/10.1016/j.ferfo.2026.100033","published":"2026-12-15","extract":"# Microbial community assembly in sourdough fermentation…

**Step 2 · model** (1.6 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiGjy… · 5581 tokens read</summary>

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
          "passage": "Obtaining a satisfactory rise from sourdough takes longer than a dough leavened with baker's yeast because the yeast in a sourdough is less vigorous.[54][55] In the presence of lactic acid bacteria, however, some sourdough yeasts have been observed to produce twice the gas of baker's yeast.[56] The acidic conditions in sourdough, along with the bacteria also producing enzymes that break down proteins, result in weaker gluten and may …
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
          "title": "Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium | Applied and Environmental Microbiology",
          "url": "htt…
```

</details>


<details><summary>Response · 246 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough LAB cfu/g yeast cfu/g typical counts 10^8 10^6",
    "num_results": 4
  }
}
```

</details>

- `web_search` {"query":"sourdough LAB cfu/g yeast cfu/g typical counts 10^8 10^6","num_results":4}
  → ok: {"query":"sourdough LAB cfu/g yeast cfu/g typical counts 10^8 10^6","results":[{"title":"Table - PMC","url":"https://ncbi.nlm.nih.gov/pmc/articles/PMC1951026/table/t2/","published":null,"extract":"Table - PMC PMC full text: Appl Environ Microbiol. 2007 Aug; 73(15): 4741–4750. Published online 2007 J…

**Step 3 · model** (5.3 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiGjy… · 7782 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough LAB cfu/g yeast cfu/g typical counts 10^8 10^6",
      "results": [
        {
          "title": "Table - PMC",
          "url": "https://ncbi.nlm.nih.gov/pmc/articles/PMC1951026/table/t2/",
          "published": null,
          "extract": "Table - PMC PMC full text: Appl Environ Microbiol. 2007 Aug; 73(15): 4741–4750. Published online 2007 Jun 8. doi: 10.1128/AEM.00315-07 Copyright/License Request permission to reuse Copyright© 2007, American Society for Microbiology # TABLE 2. Characteristics of the four laboratory sourdoughs after 10 days of back-slopping | Flour | pH | TTA | LAB (CFU g−1) | Yeast (CFU g−1) | | --- | --- | --- | --- | --- | | Wheat A | 3.34 ± 0.01 | 9.1 ± 0.1 | 1.0 × 109 ± 0.2 × 109 | 9.1 × 105 ± 1.6 × 105 | | Spelt A | 3.34 ± 0.01 | 9.0 ± 0.1 | 6.9 × 108 ± 1.3 × 108 | 8.5 × 107 ± 0.7 × 107 | | Wheat B | 3.33 ± 0.02 | 7.7 ± 0.1 | 3.8 × 108 ± 1.2 × 108 | 3.4 × 107 ± 0.2 × 107 | | Spelt B | 3.35 ± 0.02 | 9.6 ± 0.2 | 1.5 × 109 ± 0.2 × 109 | 2.7 × 107 ± 0.7 × 107 | Open in a separate window"
        },
        {
          "title": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs",
          "url": "https://pubmed.ncbi.nlm.nih.gov/26439422/",
          "published": null,
          "extract": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs - PubMed Search: Search Advanced Save Email Send to Displ…
```

</details>


<details><summary>Response · 1330 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Lactic acid bacteria vs. yeast in sourdough",
    "sections": [
      {
        "heading": "Short answer",
        "body": "The Wikipedia page gives no numeric ratio. It only says a starter is a stable culture of lactic acid bacteria and yeast in flour and water, and that the bacteria outnumber the yeast in practice. Published counts suggest bacteria typically outnumber yeast by roughly 100 to 1,000 times, though the range is wide."
      },
      {
        "heading": "What the numbers show",
        "body": "- One study of 16 French traditional sourdoughs found the LAB-to-yeast ratio ranged from 10,000:1 to 10:1, with a median LAB count of about 9.2 log CFU/g.\n- A spontaneous wheat, spelt and rye sourdough study found LAB at about 10^9 CFU/ml and yeast at about 10^6 CFU/ml, three orders of magnitude apart.\n- A laboratory sourdough study after 10 days of back-slopping had LAB around 10^8–10^9 CFU/g and yeast around 10^5–10^7 CFU/g."
      },
      {
        "heading": "Recent research",
        "body": "Yes, there is active work on this. A 2026 Applied and Environmental Microbiology paper reports that the lactic acid bacterium Fructilactobacillus sanfranciscensis impairs the fitness of the yeast Maudiozyma humilis in a synthetic wheat sourdough medium. A 2026 Fermented Foods paper tracks how communities establish in artisanal bakeries. A 2025 Microbiology Spectrum study looks at how flour type and fee…
```

</details>

- `give_answer` {"title":"Lactic acid bacteria vs. yeast in sourdough","sections":[{"heading":"Short answer","body":"The Wikipedia page gives no numeric ratio. It only says a starter is a stable culture of lactic aci…
  → ok: {"shown_to_user":true}

## Answer

### Lactic acid bacteria vs. yeast in sourdough

**Short answer**

The Wikipedia page gives no numeric ratio. It only says a starter is a stable culture of lactic acid bacteria and yeast in flour and water, and that the bacteria outnumber the yeast in practice. Published counts suggest bacteria typically outnumber yeast by roughly 100 to 1,000 times, though the range is wide.

**What the numbers show**

- One study of 16 French traditional sourdoughs found the LAB-to-yeast ratio ranged from 10,000:1 to 10:1, with a median LAB count of about 9.2 log CFU/g.
- A spontaneous wheat, spelt and rye sourdough study found LAB at about 10^9 CFU/ml and yeast at about 10^6 CFU/ml, three orders of magnitude apart.
- A laboratory sourdough study after 10 days of back-slopping had LAB around 10^8–10^9 CFU/g and yeast around 10^5–10^7 CFU/g.

**Recent research**

Yes, there is active work on this. A 2026 Applied and Environmental Microbiology paper reports that the lactic acid bacterium Fructilactobacillus sanfranciscensis impairs the fitness of the yeast Maudiozyma humilis in a synthetic wheat sourdough medium. A 2026 Fermented Foods paper tracks how communities establish in artisanal bakeries. A 2025 Microbiology Spectrum study looks at how flour type and feeding schedule shape the microbiome. These studies focus on which species coexist and why, more than on a fixed ratio.

**Caveat**

Counts depend on flour, temperature, feeding schedule and how the starter is measured (culture plates versus sequencing), so no single ratio applies to every starter. I did not check the full text of the 2026 papers; the figures above come from their abstracts and from older studies in the search results.

Sources:
- [Sourdough (Wikipedia)](https://en.wikipedia.org/wiki/Sourdough)
- [Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs](https://pubmed.ncbi.nlm.nih.gov/26439422/)
- [Bacterial community dynamics in spontaneous sourdoughs made from wheat, spelt, and rye wholemeal flour](https://pmc.ncbi.nlm.nih.gov/articles/PMC7142371/)
- [Table 2, Appl Environ Microbiol 2007 (PMC1951026)](https://ncbi.nlm.nih.gov/pmc/articles/PMC1951026/table/t2/)
- [Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium](https://journals.asm.org/doi/10.1128/aem.01030-26)
- [The role of flour type and feeding schedule on the sourdough microbiome](https://journals.asm.org/doi/10.1128/spectrum.02380-25)

Follow-ups:
- What conditions push a starter toward more lactic acid versus acetic acid?
- How do Fructilactobacillus sanfranciscensis and Maudiozyma humilis interact in sourdough?
- How do I measure LAB and yeast counts in my own starter at home?

