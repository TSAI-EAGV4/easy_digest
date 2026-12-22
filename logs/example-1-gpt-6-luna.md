# gpt-6-luna · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 17.8 s · model cost: $0.0015
- Tools used: search_page, web_search, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.6 s)

<details><summary>Request: system prompt + 5 tools + 1 message(s) · 946 tokens read</summary>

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


<details><summary>Response · 30 tokens out</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "ratio lactic acid bacteria yeast starter ratio",
    "max_results": 5
  }
}
```

</details>

- `search_page` {"query":"ratio lactic acid bacteria yeast starter ratio","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…

**Step 2 · model** (2.8 s)

<details><summary>Request: 5 tools + 1 message(s) · continues from resp_0f68eb4… · 1553 tokens read</summary>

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
```

</details>


<details><summary>Response · 83 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough starter lactic acid bacteria yeast ratio typical 100:1 recent research 2023 2024 microbial counts ratio",
    "num_results": 5
  }
}
```

</details>

- `web_search` {"query":"sourdough starter lactic acid bacteria yeast ratio typical 100:1 recent research 2023 2024 microbial counts ratio","num_results":5}
  → ok: {"query":"sourdough starter lactic acid bacteria yeast ratio typical 100:1 recent research 2023 2024 microbial counts ratio","results":[{"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url":"https://doi.org/10.1016/j.fm.2024.104474","published":…

**Step 3 · model** (2.9 s)

<details><summary>Request: 5 tools + 1 message(s) · continues from resp_0f68eb4… · 3048 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough starter lactic acid bacteria yeast ratio typical 100:1 recent research 2023 2024 microbial counts ratio",
      "results": [
        {
          "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
          "url": "https://doi.org/10.1016/j.fm.2024.104474",
          "published": "2024-01-10",
          "extract": "# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia Food Microbiology. Published: 2024-01-10. 19 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.fm.2024.104474 - PMID: 38431320 ## Abstract This work describes the characterization of an artisanal sourdough set of bakeries located in the city of Valencia. Culture-dependent and –independent analyses detected Fructilactobacillus sanfranciscensis, Saccharomyces cerevisiae and Kazachstania humilis as dominant species. Nevertheless, specific technological parameters, including backslopping temperature, dough yield, or the addition of salt affected microbial counting, LAB/Yeast ratio, and gassing performance, favouring the appearance of several species of Lactobacillus sp., Limosilactobacillus pontis or Torulaspora delbrueckii as additional players. Sourdough leavening activity was affect"
        },
        {
          "title": "The leavening Ability of many lactic acid bacteria Isolated from Spontaneous Sourdough",
          "…
```

</details>


<details><summary>Response · 72 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough lactic acid bacteria yeast ratio 10:1 100:1 cells starter review ratio LAB yeasts typical counts recent 2024 study",
    "num_results": 5
  }
}
```

</details>

- `web_search` {"query":"sourdough lactic acid bacteria yeast ratio 10:1 100:1 cells starter review ratio LAB yeasts typical counts recent 2024 study","num_results":5}
  → ok: {"query":"sourdough lactic acid bacteria yeast ratio 10:1 100:1 cells starter review ratio LAB yeasts typical counts recent 2024 study","results":[{"title":"Sourdough Bread Quality: Facts and Factors","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC11241011/","published":"2024-07-04","extract":"# So…

**Step 4 · model** (3.1 s)

<details><summary>Request: 5 tools + 1 message(s) · continues from resp_0f68eb4… · 4529 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough lactic acid bacteria yeast ratio 10:1 100:1 cells starter review ratio LAB yeasts typical counts recent 2024 study",
      "results": [
        {
          "title": "Sourdough Bread Quality: Facts and Factors",
          "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11241011/",
          "published": "2024-07-04",
          "extract": "# Sourdough Bread Quality: Facts and Factors Foods. Published: 2024-07-04. Review. 62 citations. ## Identifiers - DOI: https://doi.org/10.3390/foods13132132 - PMID: 38998638 - PMCID: PMC11241011 ## Abstract The term “sourdough” denotes a dough composed of flour and water, fermented through the action of yeast and lactic acid bacteria. The utilization of sourdough fermentation technology can enhance the nutritional attributes of bread made from wheat grain. In recent times, sourdough bread has experienced a resurgence, fueled by growing consumer demand for healthier bread options. The market dynamics for sourdough illustrate its rapid expansion and significant role in the contemporary food industry. Sourdough fermentation improves nutritional qualities by altering the structure and function of proteins and starch, enhancing dietary fiber, volatile compound profiles, and antioxidant a"
        },
        {
          "title": "Wheat Sourdough Breadmaking: A Scoping Review | Annual Reviews",
          "url": "https://www.annualreviews.org/content/journal…
```

</details>


<details><summary>Response · 173 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11241011/"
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
    "url": "https://peerj.com/articles/11389/"
  }
}
```

</details>

- `read_url` {"url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC11241011/"}
  → ok: {"title":"Sourdough Bread Quality: Facts and Factors","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC11241011/","text":"# Sourdough Bread Quality: Facts and Factors\n\nPMC11241011. Foods, 13(13):2132. Published 2024-07-04.\n\n## Authors\n\nMd Ahmadul Islam, Shahidul Islam\n\n## Details\n\n- DOI: ht…
- `read_url` {"url":"https://doi.org/10.1016/j.fm.2024.104474"}
  → ok: {"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url":"https://doi.org/10.1016/j.fm.2024.104474","text":"# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia\n\nFood Microbiology. Published: 2024-01-10. 1…
- `read_url` {"url":"https://peerj.com/articles/11389/"}
  → ok: {"title":"PeerJ A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research","url":"https://peerj.com/articles/11389/","text":"PeerJ A review of sourdough starters: ecology, practices, and sensory quality with applicati…

**Step 5 · model** (4.3 s)

<details><summary>Request: 5 tools + 3 message(s) · continues from resp_0f68eb4… · 8965 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Sourdough Bread Quality: Facts and Factors",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11241011/",
      "text": "# Sourdough Bread Quality: Facts and Factors\n\nPMC11241011. Foods, 13(13):2132. Published 2024-07-04.\n\n## Authors\n\nMd Ahmadul Islam, Shahidul Islam\n\n## Details\n\n- DOI: https://doi.org/10.3390/foods13132132\n- PMID: 38998638 (https://pubmed.ncbi.nlm.nih.gov/38998638/)\n- PMCID: PMC11241011\n- License: https://creativecommons.org/licenses/by/4.0/\n\n---\n\n## Abstract\n\nThe term “sourdough” denotes a dough composed of flour and water, fermented through the action of yeast and lactic acid bacteria. The utilization of sourdough fermentation technology can enhance the nutritional attributes of bread made from wheat grain. In recent times, sourdough bread has experienced a resurgence, fueled by growing consumer demand for healthier bread options. The market dynamics for sourdough illustrate its rapid expansion and significant role in the contemporary food industry. Sourdough fermentation improves nutritional qualities by altering the structure and function of proteins and starch, enhancing dietary fiber, volatile compound profiles, and antioxidant activity, and reducing FODMAPs. The quality of sourdough bread is influenced by several factors, including fermentation environment, flour particle size, protein quality, starch characteristics, and dietary fiber compositi…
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
      "title": "PeerJ A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research",
      "url": "https://peerj.com/articles/11389/",
      "text": "PeerJ A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research\n\n# A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research\n\n Martha D. Calvert​ (mdcalver@vt.edu)<sup>1, 2</sup>, Anne A. Madden<sup>2</sup>, Lauren M. Nichols<sup>2</sup>, Nick M. Haddad<sup>3</sup>, Jacob Lahne<sup>1</sup>, Robert R. Dunn<sup>2, 4</sup>, Erin A. McKenney<sup>2</sup> \n\n 1 Department of Food Science and Technology, Virginia Polytechnic Institute and State University (Virginia Tech), Blackburg, VA, United States of America \n\n 2 Department of Applied Ecology, North Carolina State University, Raleigh, NC, United States of America \n\n 3 Kellogg Biological Station and Department of Integrative Biology, Michigan State University, Hickory Corners, MI, United States of America \n\n 4 Center for Evolutionary Hologenomics, University of Copenhagen, Copenhagen, Denmark \n\nPublished\n: 2021-05-10\n\nAccepted\n: 2021-04-12\n\nReceived\n: 2020-12-07\n\nAcademic Editor\n: Maria Carmen Collado\n\n© 2021 Calvert et al.\n\nThis is an open access ar…
```

</details>


<details><summary>Response · 392 tokens out</summary>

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
        "body": "A common **lactic acid bacteria (LAB) : yeast** ratio is about **10:1 to 100:1** by microbial count—roughly 10–100 bacterial cells per yeast cell. It’s a broad typical range, not a target every starter must hit; the page’s “refreshment ratio” means something different: how much starter is mixed with fresh flour and water."
      },
      {
        "heading": "Recent research",
        "body": "Yes. A **2024 study of artisan sourdoughs in Valencia** found that temperature, dough hydration (dough yield), and salt affected LAB/yeast ratios and fermentation performance. So the ratio varies with starter conditions and ingredients. The page also notes that warmer, wetter starters tend toward more bacterial activity and less yeast growth."
      }
    ],
    "sources": [
      {
        "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
        "url": "https://doi.org/10.1016/j.fm.2024.104474"
      }
    ],
    "from_page": true,
    "follow_ups": []
  }
}
```

</details>

- `give_answer` {"title":"LAB-to-yeast ratio","sections":[{"heading":"Usual range","body":"A common **lactic acid bacteria (LAB) : yeast** ratio is about **10:1 to 100:1** by microbial count—roughly 10–100 bacterial …
  → ok: {"shown_to_user":true}

## Answer

### LAB-to-yeast ratio

**Usual range**

A common **lactic acid bacteria (LAB) : yeast** ratio is about **10:1 to 100:1** by microbial count—roughly 10–100 bacterial cells per yeast cell. It’s a broad typical range, not a target every starter must hit; the page’s “refreshment ratio” means something different: how much starter is mixed with fresh flour and water.

**Recent research**

Yes. A **2024 study of artisan sourdoughs in Valencia** found that temperature, dough hydration (dough yield), and salt affected LAB/yeast ratios and fermentation performance. So the ratio varies with starter conditions and ingredients. The page also notes that warmer, wetter starters tend toward more bacterial activity and less yeast growth.

Sources:
- [Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia](https://doi.org/10.1016/j.fm.2024.104474)

