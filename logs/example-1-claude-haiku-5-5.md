# claude-haiku-5-5 · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 13.4 s · model cost: $0.0024
- Tools used: search_page, web_search, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.6 s)

<details><summary>Request: system prompt + 11 tools + 1 message(s) · 4807 tokens read</summary>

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


<details><summary>Response · 187 tokens out</summary>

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
    "num_results": 4
  }
}
```

</details>

- `search_page` (extension) {"query":"lactic acid bacteria yeast ratio","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…
- `web_search` (MCP server) {"query":"sourdough starter lactic acid bacteria to yeast ratio study recent research","num_results":4}
  → ok: {"query":"sourdough starter lactic acid bacteria to yeast ratio study recent research","results":[{"title":"Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium | Applied and Environmental Microbiology","url":"https://journals.asm.org/do…

**Step 2 · model** (2.3 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXja… · 7820 tokens read</summary>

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
          "title": "Interactions between Kazachstania humilis Yeast Species and Lact…
```

</details>


<details><summary>Response · 256 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough LAB yeast cell counts CFU/g ratio 100:1 review",
    "num_results": 4
  }
}
```

</details>

- `web_search` (MCP server) {"query":"sourdough LAB yeast cell counts CFU/g ratio 100:1 review","num_results":4}
  → ok: {"query":"sourdough LAB yeast cell counts CFU/g ratio 100:1 review","results":[{"title":"Thirty years of knowledge on sourdough fermentation: A systematic review","url":"https://doi.org/10.1016/j.tifs.2020.12.008","published":"2020-12-16","extract":"# Thirty years of knowledge on sourdough fermentat…

**Step 3 · model** (7.5 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXja… · 9711 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough LAB yeast cell counts CFU/g ratio 100:1 review",
      "results": [
        {
          "title": "Thirty years of knowledge on sourdough fermentation: A systematic review",
          "url": "https://doi.org/10.1016/j.tifs.2020.12.008",
          "published": "2020-12-16",
          "extract": "# Thirty years of knowledge on sourdough fermentation: A systematic review Trends in Food Science & Technology. Published: 2020-12-16. Review. 458 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.tifs.2020.12.008 ## Abstract Sourdough is one of the oldest examples of natural starters, mostly used for making fermented baked goods as an alternative to baker's yeast and chemical leavening. Almost 30 years of research have accumulated showing its performance. Time is mature to elaborate collectively these data and to draw conclusions, which would represent milestones for scientists, industries and consumers. With the scope of highlighting its microbiological, biochemical, technological and nutritional potential, we used “sourdough” as the only keyword and the PRISMA flow diagram to retrieve, select and systematically review 1230 peer reviewed research articles from four databa"
        },
        {
          "title": "Sourdough Microbiome Comparison and Benefits",
          "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8306212/",
          "published": "2021-06-23",
          "extract":…
```

</details>


<details><summary>Response · 1746 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Bacteria-to-yeast ratio in a sourdough starter",
    "sections": [
      {
        "heading": "Short answer",
        "body": "The Sourdough page gives no numerical ratio. It only says a starter is a stable culture of lactic acid bacteria and yeast, with the yeast making CO2 and the bacteria making lactic acid. I also couldn't find a source in my searches that gives a single agreed bacteria-to-yeast ratio, so I won't state one as fact."
      },
      {
        "heading": "What the page says",
        "body": "- Starters are a stable culture of lactic acid bacteria and yeast in flour and water. The bacteria metabolize sugars the yeast can't, and the yeast uses by-products of the bacterial fermentation.\n- Conditions shift the balance: a drier, cooler starter has less bacterial activity and more yeast growth, so more acetic acid relative to lactic acid. A wetter, warmer starter favours bacteria and more lactic acid.\n- Typical species are named, e.g. Fructilactobacillus sanfranciscensis with yeasts such as Kazachstania humilis (Candida milleri group), which usually live together symbiotically."
      },
      {
        "heading": "Recent research",
        "body": "- A 2026 Applied and Environmental Microbiology study (Wittwer et al.) reports that F. sanfranciscensis impairs the fitness of the yeast M. humilis in a synthetic wheat sourdough medium. It notes that sourdough starters are simple communities …
```

</details>

- `give_answer` (extension) {"title":"Bacteria-to-yeast ratio in a sourdough starter","sections":[{"heading":"Short answer","body":"The Sourdough page gives no numerical ratio. It only says a starter is a stable culture of lacti…
  → ok: {"shown_to_user":true}

## Answer

### Bacteria-to-yeast ratio in a sourdough starter

**Short answer**

The Sourdough page gives no numerical ratio. It only says a starter is a stable culture of lactic acid bacteria and yeast, with the yeast making CO2 and the bacteria making lactic acid. I also couldn't find a source in my searches that gives a single agreed bacteria-to-yeast ratio, so I won't state one as fact.

**What the page says**

- Starters are a stable culture of lactic acid bacteria and yeast in flour and water. The bacteria metabolize sugars the yeast can't, and the yeast uses by-products of the bacterial fermentation.
- Conditions shift the balance: a drier, cooler starter has less bacterial activity and more yeast growth, so more acetic acid relative to lactic acid. A wetter, warmer starter favours bacteria and more lactic acid.
- Typical species are named, e.g. Fructilactobacillus sanfranciscensis with yeasts such as Kazachstania humilis (Candida milleri group), which usually live together symbiotically.

**Recent research**

- A 2026 Applied and Environmental Microbiology study (Wittwer et al.) reports that F. sanfranciscensis impairs the fitness of the yeast M. humilis in a synthetic wheat sourdough medium. It notes that sourdough starters are simple communities of a few bacteria and one or two yeasts.
- A 2026 Fermented Foods paper (DOI 10.1016/j.ferfo.2026.100028) tracks how microbial communities establish in newly started sourdoughs at artisanal bakeries, and how flour and baker affect this. It describes sourdough as usually dominated by one yeast species and one to three LAB species.
- A 2023 Microbiology Spectrum paper describes cyclic, rock-paper-scissors-like interactions that keep the yeast S. cerevisiae present in a multispecies sourdough.
- A 2020 Microorganisms paper (Carbonetto et al.) looks at interactions between Kazachstania humilis and LAB in sourdough.

These papers are mostly about which species coexist and how they interact, not a fixed ratio. Counts vary a lot with flour, hydration, temperature and feeding schedule. To get actual numbers, look at the cell-count (CFU/g) tables in the systematic review 'Thirty years of knowledge on sourdough fermentation' (Trends in Food Science & Technology, 2020).

Sources:
- [Sourdough - Wikipedia](https://en.wikipedia.org/wiki/Sourdough)
- [Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium | Applied and Environmental Microbiology](https://journals.asm.org/doi/10.1128/aem.01030-26)
- [Parallel microbial community successions during sourdough establishment in artisanal bakeries](https://doi.org/10.1016/j.ferfo.2026.100028)
- [Cyclic pairwise interaction representing a rock–paper–scissors game maintains the population of the vulnerable yeast Saccharomyces cerevisiae within a multispecies sourdough microbiome | Microbiology Spectrum](https://journals.asm.org/doi/full/10.1128/spectrum.01370-23)
- [Interactions between Kazachstania humilis Yeast Species and Lactic Acid Bacteria in Sourdough](https://www.mdpi.com/2076-2607/8/2/240)
- [Thirty years of knowledge on sourdough fermentation: A systematic review](https://doi.org/10.1016/j.tifs.2020.12.008)

Follow-ups:
- Which temperature and hydration settings push a starter toward more lactic acid?
- Can you pull the CFU/g numbers for LAB and yeast from the 2020 systematic review?
- How does the 2026 study's finding that F. sanfranciscensis hurts M. humilis apply to home starters?

