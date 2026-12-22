# gpt-6-luna · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 8.1 s · model cost: $0.0012
- Tools used: search_page, web_search, read_url, give_answer

## Reasoning chain

Every request carries the system prompt, the tools and the whole conversation so far. Only what is new in each
request is listed here; the `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (0.6 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s), 1 new · 1017 tokens in</summary>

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


<details><summary>Response · 29 tokens out</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "ratio lactic acid bacteria yeast starter",
    "max_results": 5
  }
}
```

</details>

- `search_page` {"query":"ratio lactic acid bacteria yeast starter","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…

**Step 2 · model** (0.8 s)

<details><summary>Request: system prompt + 6 tools + 3 message(s), 2 new · 1623 tokens in</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "ratio lactic acid bacteria yeast starter",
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
          "passage": "A drier and cooler starter has less bacterial activity and more yeast growth, which results in the bacterial production of more acetic acid relative to lactic acid. Conversely, a wetter and warmer starter has more bacterial activity and less yeast growth, with more lactic acid relative to acetic acid.[37] The yeasts produce mainly CO2 and ethanol.",
          "where": "about 13% into the page"
        },
        {
          "passage": "The ratio of fermented starter to fresh flour and water is critical in the development and maintenance of a starter. This ratio is called the refreshment ratio.[32][33] Higher refreshment ratios are associated with greater microbial stability in the sourdough. In San Francisco sourdough, the ratio[34] is 40% of the total weight, which is roughly equivalent to 67% of the new-dough's weight. A high refreshment ratio keeps the pH of the…
```

</details>


<details><summary>Response · 81 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough starter lactic acid bacteria yeast ratio typical 100:1 recent research study 2023 2024",
    "num_results": 5
  }
}
```

</details>

- `web_search` {"query":"sourdough starter lactic acid bacteria yeast ratio typical 100:1 recent research study 2023 2024","num_results":5}
  → ok: {"query":"sourdough starter lactic acid bacteria yeast ratio typical 100:1 recent research study 2023 2024","results":[{"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url":"https://doi.org/10.1016/j.fm.2024.104474","published":"2024-01-10","ext…

**Step 3 · model** (0.7 s)

<details><summary>Request: system prompt + 6 tools + 6 message(s), 3 new · 3112 tokens in</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough starter lactic acid bacteria yeast ratio typical 100:1 recent research study 2023 2024",
    "num_results": 5
  }
}
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough starter lactic acid bacteria yeast ratio typical 100:1 recent research study 2023 2024",
      "results": [
        {
          "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
          "url": "https://doi.org/10.1016/j.fm.2024.104474",
          "published": "2024-01-10",
          "extract": "# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia Food Microbiology. Published: 2024-01-10. 19 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.fm.2024.104474 - PMID: 38431320 ## Abstract This work describes the characterization of an artisanal sourdough set of bakeries located in the city of Valencia. Culture-dependent and –independent analyses detected Fructilactobacillus sanfranciscensis, Saccharomyces cerevisiae and Kazachstania humilis as dominant species. Nevertheless, specific technological parameters, including backslopping temperature, dough yield, or the addition of salt affected microbial counting, LAB/Yeast ratio, and gassing performance, favouring the appearance of several species of Lactobacillus sp., Limosilactobacillus pontis or Torulaspora delbrueckii as additional players. Sourdough leavening activity was affect"
        },
        {
          "title": "The leavening Ability of many lactic acid bacteria Isolated from Spontaneous Sourdough",
          "url": "https://do…
```

</details>


<details><summary>Response · 58 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough LAB yeast ratio 100 to 1 cells per gram sourdough review ratio bacteria yeast",
    "num_results": 5
  }
}
```

</details>

- `web_search` {"query":"sourdough LAB yeast ratio 100 to 1 cells per gram sourdough review ratio bacteria yeast","num_results":5}
  → ok: {"query":"sourdough LAB yeast ratio 100 to 1 cells per gram sourdough review ratio bacteria yeast","results":[{"title":"Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs","url":"https://pubmed.ncbi.nlm.nih.gov/26439422/","published":null,"extract":"Lactic acid bact…

**Step 4 · model** (0.7 s)

<details><summary>Request: system prompt + 6 tools + 9 message(s), 3 new · 4585 tokens in</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough LAB yeast ratio 100 to 1 cells per gram sourdough review ratio bacteria yeast",
    "num_results": 5
  }
}
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough LAB yeast ratio 100 to 1 cells per gram sourdough review ratio bacteria yeast",
      "results": [
        {
          "title": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs",
          "url": "https://pubmed.ncbi.nlm.nih.gov/26439422/",
          "published": null,
          "extract": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs - PubMed Search: Search Advanced Save Email Send to Display options Full text links Cite Display options ## Abstract Sixteen sourdoughs (FS1-FS16) used for the manufacture of traditional French breads were characterized by strongly acid conditions (median value of pH 3.5). The concentration of free amino acids (FAA) was highly variable, due to different proteolytic activity of flour used for back slopping and of dominant microorganisms. Median value of cell density of lactic acid bacteria (LAB) was 9.2 log CFU/g. The ratio between LAB and yeasts ranged from 10,000:1 to 10:1. According to the culture-dependent method and 16S metagenetics, Lactobacillus sanfranciscensis was the dominant species in French sourdoughs. FS5 and FS15, propagated according to protocols including one back slopping step a"
        },
        {
          "title": "Microflora distribution and species ratio of Tunisian fermented doughs for bakery industry",
          "url": "https://doi.org/10.5897/ajb2007.0…
```

</details>


<details><summary>Response · 56 tokens out</summary>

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
```

</details>

- `read_url` {"url":"https://doi.org/10.1016/j.fm.2024.104474"}
  → ok: {"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url":"https://doi.org/10.1016/j.fm.2024.104474","text":"# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia\n\nFood Microbiology. Published: 2024-01-10. 1…

**Step 5 · model** (3.5 s)

<details><summary>Request: system prompt + 6 tools + 12 message(s), 3 new · 6117 tokens in</summary>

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
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
      "url": "https://doi.org/10.1016/j.fm.2024.104474",
      "text": "# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia\n\nFood Microbiology. Published: 2024-01-10. 19 citations.\n\n## Identifiers\n\n- DOI: https://doi.org/10.1016/j.fm.2024.104474\n- PMID: 38431320\n\n## Abstract\n\nThis work describes the characterization of an artisanal sourdough set of bakeries located in the city of Valencia. Culture-dependent and –independent analyses detected Fructilactobacillus sanfranciscensis, Saccharomyces cerevisiae and Kazachstania humilis as dominant species. Nevertheless, specific technological parameters, including backslopping temperature, dough yield, or the addition of salt affected microbial counting, LAB/Yeast ratio, and gassing performance, favouring the appearance of several species of Lactobacillus sp., Limosilactobacillus pontis or Torulaspora delbrueckii as additional players. Sourdough leavening activity was affected positively by yeast counts and negatively by the presence of salt. In addition, the predominance of a particular yeast species appeared to impact the dynamics of CO2 release. Seven important flavour-active compounds (ethyl acetate, 1-hexanol, 2-penthylfuran, 3-ethyl-2-methyl-1,3-hexadiene, 2-octen-1-ol, nonanal and 1-nonanol) were dete…
```

</details>


<details><summary>Response · 579 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Sourdough bacteria-to-yeast ratio",
    "sections": [
      {
        "heading": "Usual ratio",
        "body": "A commonly cited range is **about 10:1 to 100:1 lactic acid bacteria (LAB) to yeast**. It’s a rule of thumb, not a fixed target: flour, temperature, hydration, salt, and feeding practices can shift the balance."
      },
      {
        "heading": "Recent research",
        "body": "Yes. A **2024 study of artisan sourdoughs in Valencia** found that fermentation conditions—including temperature, dough yield (hydration), and salt—affected LAB/yeast counts and the ratio, as well as leavening performance. So the research supports variability rather than one universal ratio."
      }
    ],
    "sources": [
      {
        "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
        "url": "https://doi.org/10.1016/j.fm.2024.104474"
      }
    ],
    "from_page": false,
    "follow_ups": []
  }
}
```

</details>

- `give_answer` {"title":"Sourdough bacteria-to-yeast ratio","sections":[{"heading":"Usual ratio","body":"A commonly cited range is **about 10:1 to 100:1 lactic acid bacteria (LAB) to yeast**. It’s a rule of thumb, n…
  → ok: {"shown_to_user":true}

## Answer

### Sourdough bacteria-to-yeast ratio

**Usual ratio**

A commonly cited range is **about 10:1 to 100:1 lactic acid bacteria (LAB) to yeast**. It’s a rule of thumb, not a fixed target: flour, temperature, hydration, salt, and feeding practices can shift the balance.

**Recent research**

Yes. A **2024 study of artisan sourdoughs in Valencia** found that fermentation conditions—including temperature, dough yield (hydration), and salt—affected LAB/yeast counts and the ratio, as well as leavening performance. So the research supports variability rather than one universal ratio.

Sources:
- [Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia](https://doi.org/10.1016/j.fm.2024.104474)

