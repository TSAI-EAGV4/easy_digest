# claude-haiku-5-5 · en.wikipedia.org

- Tab: Ask
- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 12.7 s · model cost: $0.0023
- Tools used: search_page, web_search, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.4 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s) · 2721 tokens read</summary>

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


<details><summary>Response · 176 tokens out</summary>

```json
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

**Step 2 · model** (1.7 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXvn… · 6474 tokens read</summary>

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


<details><summary>Response · 274 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough starter typical cell counts lactic acid bacteria yeast cfu per gram ratio",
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

- `web_search` (MCP server) {"query":"sourdough starter typical cell counts lactic acid bacteria yeast cfu per gram ratio","num_results":4}
  → ok: {"query":"sourdough starter typical cell counts lactic acid bacteria yeast cfu per gram ratio","results":[{"title":"Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs","url":"https://pubmed.ncbi.nlm.nih.gov/26439422/","published":null,"extract":"Lactic acid bacteriu…
- `read_url` (MCP server) {"url":"https://journals.asm.org/doi/10.1128/aem.01030-26"}
  → ok: {"title":"Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium | Applied and Environmental Microbiology","url":"https://journals.asm.org/doi/10.1128/aem.01030-26","text":"Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast…

**Step 3 · model** (7.5 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXvn… · 11614 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough starter typical cell counts lactic acid bacteria yeast cfu per gram ratio",
      "results": [
        {
          "title": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs",
          "url": "https://pubmed.ncbi.nlm.nih.gov/26439422/",
          "published": null,
          "extract": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs - PubMed Search: Search Advanced Save Email Send to Display options Full text links Cite Display options ## Abstract Sixteen sourdoughs (FS1-FS16) used for the manufacture of traditional French breads were characterized by strongly acid conditions (median value of pH 3.5). The concentration of free amino acids (FAA) was highly variable, due to different proteolytic activity of flour used for back slopping and of dominant microorganisms. Median value of cell density of lactic acid bacteria (LAB) was 9.2 log CFU/g. The ratio between LAB and yeasts ranged from 10,000:1 to 10:1. According to the culture-dependent method and 16S metagenetics, Lactobacillus sanfranciscensis was the dominant species in French sourdoughs. FS5 and FS15, propagated according to protocols including one back slopping step a"
        },
        {
          "title": "Table - PMC",
          "url": "https://ncbi.nlm.nih.gov/pmc/articles/PMC1951026/table/t2/",
          "published": null,
          "extract": "Tabl…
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


<details><summary>Response · 1752 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Lactic acid bacteria to yeast ratio in sourdough",
    "sections": [
      {
        "heading": "Short answer",
        "body": "The page gives no ratio. It only says a starter is a stable culture of lactic acid bacteria and yeast, and that the bacteria outnumber the yeast in the sense that they produce the sourness. Published counts vary widely, so there is no single 'usual' ratio. Bacteria typically outnumber yeast by roughly 10 to 1,000 times, and sometimes more."
      },
      {
        "heading": "What the numbers show",
        "body": "- A 2007 lab study (Applied and Environmental Microbiology) found lactic acid bacteria at about 10^8 to 10^9 CFU/g and yeast at about 10^5 to 10^8 CFU/g after 10 days of back-slopping. My calculation from its table gives bacteria-to-yeast ratios of roughly 8:1 to 1,100:1.\n- A 2015 study of 16 French traditional sourdoughs found the ratio ranged from 10:1 to 10,000:1 (median bacteria about 9.2 log CFU/g).\n- A 2021 bread study used sourdoughs with a bacteria/yeast ratio of 1.5, so ratios can also be set by the baker.\n- The page's own text notes that yeast and bacteria populations shift with conditions: a drier, cooler starter favours yeast and makes more acetic acid, while a wetter, warmer one favours bacteria and makes more lactic acid."
      },
      {
        "heading": "Recent research",
        "body": "A 2026 study in Applied and Environmental Microbiology…
```

</details>

- `give_answer` (extension) {"title":"Lactic acid bacteria to yeast ratio in sourdough","sections":[{"heading":"Short answer","body":"The page gives no ratio. It only says a starter is a stable culture of lactic acid bacteria an…
  → ok: {"shown_to_user":true}

## Answer

### Lactic acid bacteria to yeast ratio in sourdough

**Short answer**

The page gives no ratio. It only says a starter is a stable culture of lactic acid bacteria and yeast, and that the bacteria outnumber the yeast in the sense that they produce the sourness. Published counts vary widely, so there is no single 'usual' ratio. Bacteria typically outnumber yeast by roughly 10 to 1,000 times, and sometimes more.

**What the numbers show**

- A 2007 lab study (Applied and Environmental Microbiology) found lactic acid bacteria at about 10^8 to 10^9 CFU/g and yeast at about 10^5 to 10^8 CFU/g after 10 days of back-slopping. My calculation from its table gives bacteria-to-yeast ratios of roughly 8:1 to 1,100:1.
- A 2015 study of 16 French traditional sourdoughs found the ratio ranged from 10:1 to 10,000:1 (median bacteria about 9.2 log CFU/g).
- A 2021 bread study used sourdoughs with a bacteria/yeast ratio of 1.5, so ratios can also be set by the baker.
- The page's own text notes that yeast and bacteria populations shift with conditions: a drier, cooler starter favours yeast and makes more acetic acid, while a wetter, warmer one favours bacteria and makes more lactic acid.

**Recent research**

A 2026 study in Applied and Environmental Microbiology (Wittwer et al.) looked at the common pairing of the yeast Maudiozyma humilis and the bacterium Fructilactobacillus sanfranciscensis. It found the yeast grew worse when cultured with the bacterium, and it did not find the glucose cross-feeding that was long assumed. It suggests the relationship is neutral or competitive, not mutualistic. The study measures interaction, not the ratio, so it does not answer your question directly. Its date is as shown by the search tool.

**Caveat**

These numbers come from different flours, starters and methods (culture counts vs. flow cytometry), so they are not directly comparable. The ratio depends heavily on how the starter is fed and kept.

Sources:
- [Sourdough (Wikipedia)](https://en.wikipedia.org/wiki/Sourdough)
- [Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs (PubMed)](https://pubmed.ncbi.nlm.nih.gov/26439422/)
- [Applied and Environmental Microbiology 2007, Table 2: laboratory sourdoughs (PMC)](https://ncbi.nlm.nih.gov/pmc/articles/PMC1951026/table/t2/)
- [Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis (Applied and Environmental Microbiology, 2026)](https://journals.asm.org/doi/10.1128/aem.01030-26)
- [Sourdough and Bread Properties Utilizing Different Ratios of Probiotics and Yeast as Starters (2011)](https://doi.org/10.9721/kjfst.2011.43.1.045)

Follow-ups:
- How do temperature and feeding schedule change the bacteria-to-yeast balance?
- What is the 2026 study's method for counting live and dead cells with flow cytometry?
- Which yeast and bacteria species are most common in sourdough starters?

