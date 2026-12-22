# gpt-6-luna · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 18.9 s · model cost: $0.0016
- Tools used: search_page, web_search, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.6 s)

<details><summary>Request: system prompt + 5 tools + 1 message(s) · 1169 tokens read</summary>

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


<details><summary>Response · 28 tokens out</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "lactic acid bacteria yeast ratio",
    "max_results": 5
  }
}
```

</details>

- `search_page` {"query":"lactic acid bacteria yeast ratio","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…

**Step 2 · model** (3.0 s)

<details><summary>Request: 5 tools + 1 message(s) · continues from resp_0d1c2ce… · 1787 tokens read</summary>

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
```

</details>


<details><summary>Response · 103 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "ratio bacteria yeast",
    "max_results": 5
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough starter lactic acid bacteria yeast ratio recent research 2023 2024 population ratio LAB yeast study",
    "num_results": 5
  }
}
```

</details>

- `search_page` {"query":"ratio bacteria yeast","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…
- `web_search` {"query":"sourdough starter lactic acid bacteria yeast ratio recent research 2023 2024 population ratio LAB yeast study","num_results":5}
  → ok: {"query":"sourdough starter lactic acid bacteria yeast ratio recent research 2023 2024 population ratio LAB yeast study","results":[{"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url":"https://doi.org/10.1016/j.fm.2024.104474","published":"202…

**Step 3 · model** (3.1 s)

<details><summary>Request: 5 tools + 2 message(s) · continues from resp_0d1c2ce… · 3817 tokens read</summary>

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
          "passage": "Sourdough leavening requires a pre-ferment (the starter or leaven, variously known as the chief, chef, head, mother, or sponge), a live mixture of flour and water, containing a colony of microorganisms including wild yeast and lactobacilli.[17] The purpose of the starter is to produce a vigorous leavening and to develop the flavour of the bread. In practice there are several kinds of starters, as the ratio of water to flour in the starter (hydration) varies. A starter may be a liquid batter or a stiff dough.[18]",
          "where": "about 9% into the page"
        },
        {
          "passage": "[17] The bacteria ferment starches that the yeast cannot metabolise, and the by-products, chiefly maltose, are metabolised by the yeast, which produces carbon dioxide gas, leavening the dough.[22][23][24][25][26][note 1]",
          "where": "about 10% into the page"
  …
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough starter lactic acid bacteria yeast ratio recent research 2023 2024 population ratio LAB yeast study",
      "results": [
        {
          "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
          "url": "https://doi.org/10.1016/j.fm.2024.104474",
          "published": "2024-01-10",
          "extract": "# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia Food Microbiology. Published: 2024-01-10. 19 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.fm.2024.104474 - PMID: 38431320 ## Abstract This work describes the characterization of an artisanal sourdough set of bakeries located in the city of Valencia. Culture-dependent and –independent analyses detected Fructilactobacillus sanfranciscensis, Saccharomyces cerevisiae and Kazachstania humilis as dominant species. Nevertheless, specific technological parameters, including backslopping temperature, dough yield, or the addition of salt affected microbial counting, LAB/Yeast ratio, and gassing performance, favouring the appearance of several species of Lactobacillus sp., Limosilactobacillus pontis or Torulaspora delbrueckii as additional players. Sourdough leavening activity was affect"
        },
        {
          "title": "Yeast dispersion is the main driver of microbial community diversity in sourdough bread-making",
       …
```

</details>


<details><summary>Response · 94 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "typical sourdough lactic acid bacteria yeast ratio 100:1 10^8 10^6 CFU/g review",
    "num_results": 5
  }
}
```

</details>

- `web_search` {"query":"typical sourdough lactic acid bacteria yeast ratio 100:1 10^8 10^6 CFU/g review","num_results":5}
  → ok: {"query":"typical sourdough lactic acid bacteria yeast ratio 100:1 10^8 10^6 CFU/g review","results":[{"title":"Sourdough Microbiome Comparison and Benefits","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC8306212/","published":"2021-06-23","extract":"# Sourdough Microbiome Comparison and Benefits M…

**Step 4 · model** (3.3 s)

<details><summary>Request: 5 tools + 1 message(s) · continues from resp_0d1c2ce… · 5194 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "typical sourdough lactic acid bacteria yeast ratio 100:1 10^8 10^6 CFU/g review",
      "results": [
        {
          "title": "Sourdough Microbiome Comparison and Benefits",
          "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8306212/",
          "published": "2021-06-23",
          "extract": "# Sourdough Microbiome Comparison and Benefits Microorganisms. Published: 2021-06-23. Review. 158 citations. ## Identifiers - DOI: https://doi.org/10.3390/microorganisms9071355 - PMID: 34201420 - PMCID: PMC8306212 ## Abstract Sourdough is the oldest form of leavened bread used as early as 2000 BC by the ancient Egyptians. It may have been discovered by accident when wild yeast drifted into dough that had been left out resulting in fermentation of good microorganisms, which made bread with better flavour and texture. The discovery was continued where sourdough was produced as a means of reducing wastage with little known (at that point of time) beneficial effects to health. With the progress and advent of science and technology in nutrition, sourdough fermentation is now known to possess many desirable attributes in terms of health benefits. It has become the focus of attention and p"
        },
        {
          "title": "Sourdough production: fermentation strategies, microbial ecology, and use of non-flour ingredients",
          "url": "https://doi.org/10.1080/10408398.2021.1976100",
     …
```

</details>


<details><summary>Response · 129 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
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
    "url": "https://pubmed.ncbi.nlm.nih.gov/26439422/"
  }
}
```

</details>

- `read_url` {"url":"https://doi.org/10.1016/j.fm.2024.104474"}
  → ok: {"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url":"https://doi.org/10.1016/j.fm.2024.104474","text":"# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia\n\nFood Microbiology. Published: 2024-01-10. 1…
- `read_url` {"url":"https://pubmed.ncbi.nlm.nih.gov/26439422/"}
  → ok: {"title":"Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs","url":"https://pubmed.ncbi.nlm.nih.gov/26439422/","text":"Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs - PubMed\n\nSearch: Search\n\nAdvanced\n\nSave Email\n\nSend …

**Step 5 · model** (5.3 s)

<details><summary>Request: 5 tools + 2 message(s) · continues from resp_0d1c2ce… · 8734 tokens read</summary>

```json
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
      "title": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs",
      "url": "https://pubmed.ncbi.nlm.nih.gov/26439422/",
      "text": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs - PubMed\n\nSearch: Search\n\nAdvanced\n\nSave Email\n\nSend to\n\nDisplay options\n\nFull text links Cite\n\nDisplay options\n\n## Abstract\n\nSixteen sourdoughs (FS1-FS16) used for the manufacture of traditional French breads were characterized by strongly acid conditions (median value of pH 3.5). The concentration of free amino acids (FAA) was highly variable, due to different proteolytic activity of flour used for back slopping and of dominant microorganisms. Median value of cell density of lactic acid bacteria (LAB) was 9.2 log CFU/g. The ratio between LAB and yeasts ranged from 10,000:1 to 10:1. According to the culture-dependent method and 16S metagenetics, Lactobacillus sanfranciscensis was the dominant species in French sourdoughs. FS5 and FS15, propagated according to protocols including one back slopping step at 14 °C, were the only exceptions. High positive correlations were found between L. sanfranciscensis, temperature of back slopping and FAA. The results of this study highlighted the broad adaptability of L. sanfranciscensis to very acid sourdough. Besides species frequently encountered (e.g., Lactobacillus parabrevis/Lactobacillus hammes…
```

</details>


<details><summary>Response · 422 tokens out</summary>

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
        "heading": "Usual range",
        "body": "A common sourdough range is **about 10:1 to 100:1 lactic acid bacteria (LAB) per yeast**, measured by cell counts—not by starter weight. But it is not a fixed rule: one study of 16 French sourdoughs found ratios from **10:1 all the way to 10,000:1**."
      },
      {
        "heading": "Recent research",
        "body": "Yes. A **2024 study of artisan sourdoughs in Valencia** reported that temperature, dough yield, and salt affected the LAB-to-yeast ratio and gassing performance. That supports the idea that starter conditions can shift the balance; the sourdough page itself describes temperature and hydration as affecting bacterial versus yeast activity, but doesn’t give a standard numeric ratio."
      }
    ],
    "sources": [
      {
        "title": "Sourdough",
        "url": "https://en.wikipedia.org/wiki/Sourdough"
      },
      {
        "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
        "url": "https://doi.org/10.1016/j.fm.2024.104474"
      },
      {
        "title": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs",
        "url": "https://pubmed.ncbi.nlm.nih.gov/26439422/"
      }
    ],
    "from_page": true,
    "follow_ups": [
      "How do temperature and hydration change the LAB-to-yeast bal…
```

</details>

- `give_answer` {"title":"LAB-to-yeast ratio","sections":[{"heading":"Usual range","body":"A common sourdough range is **about 10:1 to 100:1 lactic acid bacteria (LAB) per yeast**, measured by cell counts—not by star…
  → ok: {"shown_to_user":true}

## Answer

### LAB-to-yeast ratio

**Usual range**

A common sourdough range is **about 10:1 to 100:1 lactic acid bacteria (LAB) per yeast**, measured by cell counts—not by starter weight. But it is not a fixed rule: one study of 16 French sourdoughs found ratios from **10:1 all the way to 10,000:1**.

**Recent research**

Yes. A **2024 study of artisan sourdoughs in Valencia** reported that temperature, dough yield, and salt affected the LAB-to-yeast ratio and gassing performance. That supports the idea that starter conditions can shift the balance; the sourdough page itself describes temperature and hydration as affecting bacterial versus yeast activity, but doesn’t give a standard numeric ratio.

Sources:
- [Sourdough](https://en.wikipedia.org/wiki/Sourdough)
- [Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia](https://doi.org/10.1016/j.fm.2024.104474)
- [Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs](https://pubmed.ncbi.nlm.nih.gov/26439422/)

Follow-ups:
- How do temperature and hydration change the LAB-to-yeast balance?
- What did the 2024 Valencia study measure in detail?
- How are LAB and yeast counts measured in a starter?

