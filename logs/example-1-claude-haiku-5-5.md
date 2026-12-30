# claude-haiku-5-5 · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 16.7 s · model cost: $0.0023
- Tools used: search_page, web_search, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (3.5 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 6665 tokens read</summary>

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
      "words": 7669
    },
    "server": "connected"
  }
}
```

</details>


<details><summary>Response · 222 tokens out</summary>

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
    "query": "sourdough starter lactic acid bacteria to yeast ratio study recent research",
    "num_results": 5
  }
}
```

</details>

- `search_page` (extension) {"query":"lactic acid bacteria yeast ratio","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…
- `web_search` (MCP server) {"query":"sourdough starter lactic acid bacteria to yeast ratio study recent research","num_results":5}
  → ok: {"query":"sourdough starter lactic acid bacteria to yeast ratio study recent research","results":[{"title":"Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium | Applied and Environmental Microbiology","url":"https://journals.asm.org/do…

**Step 2 · model** (3.3 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXqc… · 10047 tokens read</summary>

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
          "passage": "A drier and cooler starter has less bacterial activity and more yeast growth, which results in the production of more acetic acid relative to lactic acid. Conversely, a wetter and warmer starter has more bacterial activity and less yeast growth, with more lactic acid relative to acetic acid.[37] The yeasts produce mainly CO2 and ethanol.",
          "where": "about 13% into the page"
        },
        {
          "passage": "Obtaining a satisfactory rise from sourdough takes longer than a dough leavened with baker's yeast because the yeast in a sourdough is less vigorous.[54][55] In the presence of lactic acid bacteria, however, some sourdough yeasts have been observed to produce twice the gas of baker's yeast.[56] The acidic conditions in sourdough, along with the bacteria also producing enzymes that break down proteins, result in weaker gluten and may produce a …
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough starter lactic acid bacteria to yeast ratio study recent research",
      "results": [
        {
          "title": "Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium | Applied and Environmental Microbiology",
          "url": "https://journals.asm.org/doi/10.1128/aem.01030-26",
          "published": "2026-09-17",
          "extract": "Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium | Applied and Environmental Microbiology Open access Food Microbiology Research Article 17 September 2026 # Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium Authors: Anna Elizabeth Wittwer https://orcid.org/0000-0003-1212-8282, Diego Segond, Thèrése Marlin, Céline Serre, Amanda Li, Delphine Sicard, Kate Howell https://orcid.org/0000-0001-6498-0472 khowell@unimelb.edu.au Authors Info & Affiliations ## ABSTRACT Sourdough starters contain simple microbial communities, typically consisting of a few bacterial species and one or two yeast species. The yeast Maudiozyma humilis and the lactic acid bacterium Fructilactobacillus sanfranciscensis often co-occur in sourdough starters and have been presumed to exist"
        },
        {
          "title": "",
          "url": "https://iris.unina.it/fragment/handle/11588…
```

</details>


<details><summary>Response · 310 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough microbiota cell counts lactic acid bacteria yeast cfu per gram typical ratio 100:1",
    "num_results": 4
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://journals.asm.org/doi/10.1128/aem.01030-26"
  }
}
```

</details>

- `web_search` (MCP server) {"query":"sourdough microbiota cell counts lactic acid bacteria yeast cfu per gram typical ratio 100:1","num_results":4}
  → ok: {"query":"sourdough microbiota cell counts lactic acid bacteria yeast cfu per gram typical ratio 100:1","results":[{"title":"Table - PMC","url":"https://ncbi.nlm.nih.gov/pmc/articles/PMC1951026/table/t2/","published":null,"extract":"Table - PMC PMC full text: Appl Environ Microbiol. 2007 Aug; 73(15)…
- `read_url` (MCP server) {"url":"https://journals.asm.org/doi/10.1128/aem.01030-26"}
  → ok: {"title":"Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium | Applied and Environmental Microbiology","url":"https://journals.asm.org/doi/10.1128/aem.01030-26","text":"Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast…

**Step 3 · model** (7.7 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXqc… · 15295 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough microbiota cell counts lactic acid bacteria yeast cfu per gram typical ratio 100:1",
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
          "extract": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs - PubMed Search: Sear…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium | Applied and Environmental Microbiology",
      "url": "https://journals.asm.org/doi/10.1128/aem.01030-26",
      "text": "Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium | Applied and Environmental Microbiology\n\nOpen access Food Microbiology Research Article 17 September 2026\n\n# Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium\n\nAuthors: Anna Elizabeth Wittwer https://orcid.org/0000-0003-1212-8282, Diego Segond, Thèrése Marlin, Céline Serre, Amanda Li, Delphine Sicard, Kate Howell https://orcid.org/0000-0001-6498-0472 khowell@unimelb.edu.au Authors Info & Affiliations\n\n## ABSTRACT\n\nSourdough starters contain simple microbial communities, typically consisting of a few bacterial species and one or two yeast species. The yeast Maudiozyma humilis and the lactic acid bacterium Fructilactobacillus sanfranciscensis often co-occur in sourdough starters and have been presumed to exist in a trophic relationship supported by glucose cross-feeding. However, previous research has highlighted a lack of evidence showing that yeast strains consume the glucose that F. sanfranciscensis produces. We have investigated the interaction between sourdough isola…
```

</details>


<details><summary>Response · 1478 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Bacteria-to-yeast ratio in sourdough starters",
    "sections": [
      {
        "heading": "Short answer",
        "body": "The Wikipedia page gives no ratio. It says starters contain lactic acid bacteria and yeast, and that conditions shift the balance: a drier, cooler starter has more yeast, and a wetter, warmer one has more bacteria. Published counts usually put bacteria well ahead of yeast, often by about 100 to 1 or more, but the exact ratio varies widely from starter to starter."
      },
      {
        "heading": "What the studies show",
        "body": "- A 2007 study of laboratory sourdoughs found lactic acid bacteria at about 10^8 to 10^9 cells per gram and yeast at about 10^5 to 10^7 per gram (Applied and Environmental Microbiology, 2007).\n- A study of 16 French traditional sourdoughs found the bacteria-to-yeast ratio ran from 10,000:1 to 10:1 (PubMed 26439422).\n- Whether a starter is from an artisan bakery or a lab also matters. In one 2012 study, bacteria counts were similar in both, but yeast counts dropped in the lab (Applied and Environmental Microbiology, 2012)."
      },
      {
        "heading": "Recent research",
        "body": "A 2026 study in Applied and Environmental Microbiology looked at the common starter pair *Fructilactobacillus sanfranciscensis* and *Maudiozyma humilis* in a synthetic wheat medium. It found the yeast did worse when grown with the bacterium, which sugg…
```

</details>

- `give_answer` (extension) {"title":"Bacteria-to-yeast ratio in sourdough starters","sections":[{"heading":"Short answer","body":"The Wikipedia page gives no ratio. It says starters contain lactic acid bacteria and yeast, and t…
  → ok: {"shown_to_user":true}

## Answer

### Bacteria-to-yeast ratio in sourdough starters

**Short answer**

The Wikipedia page gives no ratio. It says starters contain lactic acid bacteria and yeast, and that conditions shift the balance: a drier, cooler starter has more yeast, and a wetter, warmer one has more bacteria. Published counts usually put bacteria well ahead of yeast, often by about 100 to 1 or more, but the exact ratio varies widely from starter to starter.

**What the studies show**

- A 2007 study of laboratory sourdoughs found lactic acid bacteria at about 10^8 to 10^9 cells per gram and yeast at about 10^5 to 10^7 per gram (Applied and Environmental Microbiology, 2007).
- A study of 16 French traditional sourdoughs found the bacteria-to-yeast ratio ran from 10,000:1 to 10:1 (PubMed 26439422).
- Whether a starter is from an artisan bakery or a lab also matters. In one 2012 study, bacteria counts were similar in both, but yeast counts dropped in the lab (Applied and Environmental Microbiology, 2012).

**Recent research**

A 2026 study in Applied and Environmental Microbiology looked at the common starter pair *Fructilactobacillus sanfranciscensis* and *Maudiozyma humilis* in a synthetic wheat medium. It found the yeast did worse when grown with the bacterium, which suggests the pair is neutral or competitive rather than cooperative. This challenges the older idea that the bacteria feed the yeast glucose. The study does not give a standard ratio.

**Caveat**

Counts depend on the flour, the bakery, the feeding schedule and the method used to count the cells, so treat any single ratio as an example rather than a rule.

Sources:
- [Sourdough (Wikipedia)](https://en.wikipedia.org/wiki/Sourdough)
- [Table 2: Characteristics of laboratory sourdoughs (Applied and Environmental Microbiology, 2007)](https://ncbi.nlm.nih.gov/pmc/articles/PMC1951026/table/t2/)
- [Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs](https://pubmed.ncbi.nlm.nih.gov/26439422/)
- [Influence of Artisan Bakery- or Laboratory-Propagated Sourdoughs on the Diversity of Lactic Acid Bacterium and Yeast Microbiotas](https://journals.asm.org/doi/10.1128/aem.00572-12)
- [Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium](https://journals.asm.org/doi/10.1128/aem.01030-26)

Follow-ups:
- Which yeast and bacteria species are most common in sourdough?
- How does feeding schedule change the balance of bacteria and yeast?
- Why does sourdough rise more slowly than baker's yeast bread?

