# gpt-6-luna · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 10.6 s · model cost: $0.0016
- Tools used: search_page, web_search, read_url, give_answer

## Reasoning chain

Every request carries the system prompt, the tools and the whole conversation so far. Only what is new in each
request is listed here; the `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (0.8 s)

<details><summary>Request: system prompt + 5 tools + 1 message(s), 1 new · 946 tokens in</summary>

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


<details><summary>Response · 32 tokens out</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "lactic acid bacteria ratio yeast sourdough starter",
    "max_results": 5
  }
}
```

</details>

- `search_page` {"query":"lactic acid bacteria ratio yeast sourdough starter","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…

**Step 2 · model** (1.3 s)

<details><summary>Request: system prompt + 5 tools + 3 message(s), 2 new · 1555 tokens in</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "lactic acid bacteria ratio yeast sourdough starter",
    "max_results": 5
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
          "passage": "The ratio of fermented starter to fresh flour and water is critical in the development and maintenance of a starter. This ratio is called the refreshment ratio.[32][33] Higher refreshment ratios are associated with greater microbial stability in the sourdough. In San Francisco sourdough, the ratio[34] is 40% of the total weight, which is roughly equivalent to 67% of the new-dough's weight. A high refreshment ratio keeps the pH of the refreshed dough relatively low (making it more acidic).[31] pH levels below 4.0 inhibit lactobacilli and favor acid-tolerant yeasts.[citation needed ]",
          "where": "about 12% into the page"
        },
        {
          "passage": "A drier and cooler starter has less bacterial activity and more yeast growth, which results in the bacterial production of more acetic acid relative to lactic acid. Conversely, a wetter and warmer s…
```

</details>


<details><summary>Response · 74 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough starter lactic acid bacteria yeast ratio typical 100:1 recent study 2023 2024",
    "num_results": 5
  }
}
```

</details>

- `web_search` {"query":"sourdough starter lactic acid bacteria yeast ratio typical 100:1 recent study 2023 2024","num_results":5}
  → ok: {"query":"sourdough starter lactic acid bacteria yeast ratio typical 100:1 recent study 2023 2024","results":[{"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url":"https://doi.org/10.1016/j.fm.2024.104474","published":"2024-01-10","extract":"# …

**Step 3 · model** (0.9 s)

<details><summary>Request: system prompt + 5 tools + 6 message(s), 3 new · 3045 tokens in</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough starter lactic acid bacteria yeast ratio typical 100:1 recent study 2023 2024",
    "num_results": 5
  }
}
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough starter lactic acid bacteria yeast ratio typical 100:1 recent study 2023 2024",
      "results": [
        {
          "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
          "url": "https://doi.org/10.1016/j.fm.2024.104474",
          "published": "2024-01-10",
          "extract": "# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia Food Microbiology. Published: 2024-01-10. 19 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.fm.2024.104474 - PMID: 38431320 ## Abstract This work describes the characterization of an artisanal sourdough set of bakeries located in the city of Valencia. Culture-dependent and –independent analyses detected Fructilactobacillus sanfranciscensis, Saccharomyces cerevisiae and Kazachstania humilis as dominant species. Nevertheless, specific technological parameters, including backslopping temperature, dough yield, or the addition of salt affected microbial counting, LAB/Yeast ratio, and gassing performance, favouring the appearance of several species of Lactobacillus sp., Limosilactobacillus pontis or Torulaspora delbrueckii as additional players. Sourdough leavening activity was affect"
        },
        {
          "title": "The leavening Ability of many lactic acid bacteria Isolated from Spontaneous Sourdough",
          "url": "https://doi.org/10.…
```

</details>


<details><summary>Response · 74 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough lactic acid bacteria yeast ratio 100:1 10:1 CFU typical starter research review ratio ranges",
    "num_results": 5
  }
}
```

</details>

- `web_search` {"query":"sourdough lactic acid bacteria yeast ratio 100:1 10:1 CFU typical starter research review ratio ranges","num_results":5}
  → ok: {"query":"sourdough lactic acid bacteria yeast ratio 100:1 10:1 CFU typical starter research review ratio ranges","results":[{"title":"Sourdough Microbiome Comparison and Benefits","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC8306212/","published":"2021-06-23","extract":"# Sourdough Microbiome Co…

**Step 4 · model** (1.4 s)

<details><summary>Request: system prompt + 5 tools + 9 message(s), 3 new · 4463 tokens in</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough lactic acid bacteria yeast ratio 100:1 10:1 CFU typical starter research review ratio ranges",
    "num_results": 5
  }
}
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough lactic acid bacteria yeast ratio 100:1 10:1 CFU typical starter research review ratio ranges",
      "results": [
        {
          "title": "Sourdough Microbiome Comparison and Benefits",
          "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8306212/",
          "published": "2021-06-23",
          "extract": "# Sourdough Microbiome Comparison and Benefits Microorganisms. Published: 2021-06-23. Review. 158 citations. ## Identifiers - DOI: https://doi.org/10.3390/microorganisms9071355 - PMID: 34201420 - PMCID: PMC8306212 ## Abstract Sourdough is the oldest form of leavened bread used as early as 2000 BC by the ancient Egyptians. It may have been discovered by accident when wild yeast drifted into dough that had been left out resulting in fermentation of good microorganisms, which made bread with better flavour and texture. The discovery was continued where sourdough was produced as a means of reducing wastage with little known (at that point of time) beneficial effects to health. With the progress and advent of science and technology in nutrition, sourdough fermentation is now known to possess many desirable attributes in terms of health benefits. It has become the focus of attention and p"
        },
        {
          "title": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs",
          "url": "https://pubmed.ncbi.nlm.nih.gov/26439422/",
…
```

</details>


<details><summary>Response · 161 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://pubmed.ncbi.nlm.nih.gov/26439422/"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://doi.org/10.1016/j.fm.2024.104474"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://journals.asm.org/doi/full/10.1128/spectrum.01370-23"
  }
}
```

</details>

- `read_url` {"url":"https://pubmed.ncbi.nlm.nih.gov/26439422/"}
  → ok: {"title":"Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs","url":"https://pubmed.ncbi.nlm.nih.gov/26439422/","text":"Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs - PubMed\n\nSearch: Search\n\nAdvanced\n\nSave Email\n\nSend …
- `read_url` {"url":"https://doi.org/10.1016/j.fm.2024.104474"}
  → ok: {"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url":"https://doi.org/10.1016/j.fm.2024.104474","text":"# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia\n\nFood Microbiology. Published: 2024-01-10. 1…
- `read_url` {"url":"https://journals.asm.org/doi/full/10.1128/spectrum.01370-23"}
  → ok: {"title":"Cyclic pairwise interaction representing a rock–paper–scissors game maintains the population of the vulnerable yeast Saccharomyces cerevisiae within a multispecies sourdough microbiome | Microbiology Spectrum","url":"https://journals.asm.org/doi/full/10.1128/spectrum.01370-23","text":"Cycl…

**Step 5 · model** (3.4 s)

<details><summary>Request: system prompt + 5 tools + 16 message(s), 7 new · 9317 tokens in</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://pubmed.ncbi.nlm.nih.gov/26439422/"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://doi.org/10.1016/j.fm.2024.104474"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://journals.asm.org/doi/full/10.1128/spectrum.01370-23"
  }
}
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs",
      "url": "https://pubmed.ncbi.nlm.nih.gov/26439422/",
      "text": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs - PubMed\n\nSearch: Search\n\nAdvanced\n\nSave Email\n\nSend to\n\nDisplay options\n\nFull text links Cite\n\nDisplay options\n\n## Abstract\n\nSixteen sourdoughs (FS1-FS16) used for the manufacture of traditional French breads were characterized by strongly acid conditions (median value of pH 3.5). The concentration of free amino acids (FAA) was highly variable, due to different proteolytic activity of flour used for back slopping and of dominant microorganisms. Median value of cell density of lactic acid bacteria (LAB) was 9.2 log CFU/g. The ratio between LAB and yeasts ranged from 10,000:1 to 10:1. According to the culture-dependent method and 16S metagenetics, Lactobacillus sanfranciscensis was the dominant species in French sourdoughs. FS5 and FS15, propagated according to protocols including one back slopping step at 14 °C, were the only exceptions. High positive correlations were found between L. sanfranciscensis, temperature of back slopping and FAA. The results of this study highlighted the broad adaptability of L. sanfranciscensis to very acid sourdough. Besides species frequently encountered (e.g., Lactobacillus parabrevis/Lactobacillus hammes…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
      "url": "https://doi.org/10.1016/j.fm.2024.104474",
      "text": "# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia\n\nFood Microbiology. Published: 2024-01-10. 19 citations.\n\n## Identifiers\n\n- DOI: https://doi.org/10.1016/j.fm.2024.104474\n- PMID: 38431320\n\n## Abstract\n\nThis work describes the characterization of an artisanal sourdough set of bakeries located in the city of Valencia. Culture-dependent and –independent analyses detected Fructilactobacillus sanfranciscensis, Saccharomyces cerevisiae and Kazachstania humilis as dominant species. Nevertheless, specific technological parameters, including backslopping temperature, dough yield, or the addition of salt affected microbial counting, LAB/Yeast ratio, and gassing performance, favouring the appearance of several species of Lactobacillus sp., Limosilactobacillus pontis or Torulaspora delbrueckii as additional players. Sourdough leavening activity was affected positively by yeast counts and negatively by the presence of salt. In addition, the predominance of a particular yeast species appeared to impact the dynamics of CO2 release. Seven important flavour-active compounds (ethyl acetate, 1-hexanol, 2-penthylfuran, 3-ethyl-2-methyl-1,3-hexadiene, 2-octen-1-ol, nonanal and 1-nonanol) were dete…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Cyclic pairwise interaction representing a rock–paper–scissors game maintains the population of the vulnerable yeast Saccharomyces cerevisiae within a multispecies sourdough microbiome | Microbiology Spectrum",
      "url": "https://journals.asm.org/doi/full/10.1128/spectrum.01370-23",
      "text": "Cyclic pairwise interaction representing a rock–paper–scissors game maintains the population of the vulnerable yeast Saccharomyces cerevisiae within a multispecies sourdough microbiome | Microbiology Spectrum\n\nOpen access Food Microbiology Observation 2 November 2023\n\n# Cyclic pairwise interaction representing a rock–paper–scissors game maintains the population of the vulnerable yeast Saccharomyces cerevisiae within a multispecies sourdough microbiome\n\nAuthors: Mugihito Oshiro https://orcid.org/0000-0002-7260-4570 oshiro@agr.kyushu-u.ac.jp, Takeshi Zendo https://orcid.org/0000-0001-5147-7026, Yukihiro Tashiro https://orcid.org/0000-0003-3245-7227, Jiro Nakayama Authors Info & Affiliations\n\n## ABSTRACT\n\nSourdough starters are spontaneously generated multispecies communities consisting of lactic acid bacteria (LAB) and yeasts. Traditionally used to make baked goods, these communities of microorganisms can be propagated through successive transfers to other containers. Successive transfers result in microbial community dynamics; however, the mechanisms guiding the dynamics are not fully eluc…
```

</details>


<details><summary>Response · 563 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "LAB-to-yeast ratio",
    "sections": [
      {
        "heading": "Typical range",
        "body": "For sourdough, a commonly reported **lactic acid bacteria (LAB):yeast ratio is about 10:1 to 100:1**, measured by cell counts—not by starter weight. It isn’t a fixed target: one survey of 16 French starters found a much wider range, **10:1 to 10,000:1**. The Wikipedia page you’re reading describes the two groups’ roles, but doesn’t give a usual numerical ratio."
      },
      {
        "heading": "Recent research",
        "body": "Yes. A **2024 study** of artisan starters found that temperature, dough hydration (dough yield), and salt affected the LAB-to-yeast ratio and leavening. A **2023 study** examined how LAB and yeast interact during repeated feedings, finding that community context can help maintain yeast populations. Together, these studies suggest the balance depends on starter conditions and microbial community—not one ideal ratio."
      }
    ],
    "sources": [
      {
        "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
        "url": "https://doi.org/10.1016/j.fm.2024.104474"
      },
      {
        "title": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs",
        "url": "https://pubmed.ncbi.nlm.nih.gov/26439422/"
      },
      {
        "title": "Cyclic pairwise interaction representing a …
```

</details>

- `give_answer` {"title":"LAB-to-yeast ratio","sections":[{"heading":"Typical range","body":"For sourdough, a commonly reported **lactic acid bacteria (LAB):yeast ratio is about 10:1 to 100:1**, measured by cell coun…
  → ok: {"shown_to_user":true}

## Answer

### LAB-to-yeast ratio

**Typical range**

For sourdough, a commonly reported **lactic acid bacteria (LAB):yeast ratio is about 10:1 to 100:1**, measured by cell counts—not by starter weight. It isn’t a fixed target: one survey of 16 French starters found a much wider range, **10:1 to 10,000:1**. The Wikipedia page you’re reading describes the two groups’ roles, but doesn’t give a usual numerical ratio.

**Recent research**

Yes. A **2024 study** of artisan starters found that temperature, dough hydration (dough yield), and salt affected the LAB-to-yeast ratio and leavening. A **2023 study** examined how LAB and yeast interact during repeated feedings, finding that community context can help maintain yeast populations. Together, these studies suggest the balance depends on starter conditions and microbial community—not one ideal ratio.

Sources:
- [Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia](https://doi.org/10.1016/j.fm.2024.104474)
- [Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs](https://pubmed.ncbi.nlm.nih.gov/26439422/)
- [Cyclic pairwise interaction representing a rock–paper–scissors game maintains the population of the vulnerable yeast Saccharomyces cerevisiae within a multispecies sourdough microbiome](https://journals.asm.org/doi/full/10.1128/spectrum.01370-23)

