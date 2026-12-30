# gpt-6-luna · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 14.4 s · model cost: $0.0012
- Tools used: search_page, web_search, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.8 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 3220 tokens read</summary>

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


<details><summary>Response · 27 tokens out</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "lactic acid bacteria yeast",
    "max_results": 5
  }
}
```

</details>

- `search_page` (extension) {"query":"lactic acid bacteria yeast","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…

**Step 2 · model** (2.7 s)

<details><summary>Request: 12 tools + 1 message(s) · continues from resp_08885b1… · 3836 tokens read</summary>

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
```

</details>


<details><summary>Response · 70 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough starter lactic acid bacteria yeast ratio recent study LAB yeast ratio 2023 2024",
    "num_results": 5
  }
}
```

</details>

- `web_search` (MCP server) {"query":"sourdough starter lactic acid bacteria yeast ratio recent study LAB yeast ratio 2023 2024","num_results":5}
  → ok: {"query":"sourdough starter lactic acid bacteria yeast ratio recent study LAB yeast ratio 2023 2024","results":[{"title":"Optimizing Lactic Acid Bacteria Proportions in Sourdough to Enhance Antifungal Activity and Quality of Partially and Fully Baked Bread","url":"https://www.mdpi.com/2304-8158/13/1…

**Step 3 · model** (3.1 s)

<details><summary>Request: 12 tools + 1 message(s) · continues from resp_08885b1… · 5355 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough starter lactic acid bacteria yeast ratio recent study LAB yeast ratio 2023 2024",
      "results": [
        {
          "title": "Optimizing Lactic Acid Bacteria Proportions in Sourdough to Enhance Antifungal Activity and Quality of Partially and Fully Baked Bread",
          "url": "https://www.mdpi.com/2304-8158/13/15/2318",
          "published": "2024-07-23",
          "extract": "Optimizing Lactic Acid Bacteria Proportions in Sourdough to Enhance Antifungal Activity and Quality of Partially and Fully Baked Bread 23 July 2024 19 Pages # Optimizing Lactic Acid Bacteria Proportions in Sourdough to Enhance Antifungal Activity and Quality of Partially and Fully Baked Bread Ricardo H. Hernández-Figueroa, Emma Mani-López, Nelly Ramírez-Corona and Aurelio López-Malo<sup> \\*</sup> Departamento de Ingeniería Química, Alimentos y Ambiental, Universidad de las Américas Puebla, San Andrés Cholula 72810, Mexico Author to whom correspondence should be addressed. Foods 2024, 13(15), 2318; https://doi.org/10.3390/foods13152318 This article belongs to the Special Issue Lactic Acid Bacteria and Their Metabolites: Industrial and Health Applications — 2nd Edition Academic Editor Xinping Lin Xinping Lin Publication History - Received: 24 June 2024 - Revised: 19 July 2024"
        },
        {
          "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valen…
```

</details>


<details><summary>Response · 147 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough LAB yeast ratio 100:1 10:1 review microbial counts lactic acid bacteria yeasts ratio study",
    "num_results": 5
  }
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

- `web_search` (MCP server) {"query":"sourdough LAB yeast ratio 100:1 10:1 review microbial counts lactic acid bacteria yeasts ratio study","num_results":5}
  → ok: {"query":"sourdough LAB yeast ratio 100:1 10:1 review microbial counts lactic acid bacteria yeasts ratio study","results":[{"title":"Thirty years of knowledge on sourdough fermentation: A systematic review","url":"https://doi.org/10.1016/j.tifs.2020.12.008","published":"2020-12-16","extract":"# Thir…
- `read_url` (MCP server) {"url":"https://doi.org/10.1016/j.fm.2024.104474"}
  → ok: {"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url":"https://doi.org/10.1016/j.fm.2024.104474","text":"# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia\n\nFood Microbiology. Published: 2024-01-10. 1…

**Step 4 · model** (4.6 s)

<details><summary>Request: 12 tools + 2 message(s) · continues from resp_08885b1… · 8705 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough LAB yeast ratio 100:1 10:1 review microbial counts lactic acid bacteria yeasts ratio study",
      "results": [
        {
          "title": "Thirty years of knowledge on sourdough fermentation: A systematic review",
          "url": "https://doi.org/10.1016/j.tifs.2020.12.008",
          "published": "2020-12-16",
          "extract": "# Thirty years of knowledge on sourdough fermentation: A systematic review Trends in Food Science & Technology. Published: 2020-12-16. Review. 458 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.tifs.2020.12.008 ## Abstract Sourdough is one of the oldest examples of natural starters, mostly used for making fermented baked goods as an alternative to baker's yeast and chemical leavening. Almost 30 years of research have accumulated showing its performance. Time is mature to elaborate collectively these data and to draw conclusions, which would represent milestones for scientists, industries and consumers. With the scope of highlighting its microbiological, biochemical, technological and nutritional potential, we used “sourdough” as the only keyword and the PRISMA flow diagram to retrieve, select and systematically review 1230 peer reviewed research articles from four databa"
        },
        {
          "title": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs",
          "url": "https://pubmed.ncbi.nlm.n…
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


<details><summary>Response · 471 tokens out</summary>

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
        "heading": "Typical range",
        "body": "A common **lactic acid bacteria (LAB) to yeast** ratio in sourdough is about **10:1 to 100:1**—roughly 10–100 bacterial cells for each yeast cell. It’s a broad rule of thumb, not a fixed target; measured ratios vary with flour and fermentation conditions."
      },
      {
        "heading": "Recent research",
        "body": "A 2024 study of sourdoughs from **10 artisan bakeries in Valencia, Spain**, found that conditions such as refreshment temperature, dough consistency, and salt affected the LAB-to-yeast ratio and gas production. So the research supports variability rather than one ideal ratio. The Wikipedia page explains the bacteria–yeast partnership and their different roles, but doesn’t give a numerical ratio."
      }
    ],
    "sources": [
      {
        "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
        "url": "https://doi.org/10.1016/j.fm.2024.104474"
      }
    ],
    "from_page": true,
    "follow_ups": [
      "How do temperature and hydration shift the balance between LAB and yeast?",
      "How do researchers measure the LAB-to-yeast ratio?",
      "What do LAB and yeast each contribute to sourdough flavor and rise?"
    ]
  }
}
```

</details>

- `give_answer` (extension) {"title":"Sourdough bacteria-to-yeast ratio","sections":[{"heading":"Typical range","body":"A common **lactic acid bacteria (LAB) to yeast** ratio in sourdough is about **10:1 to 100:1**—roughly 10–10…
  → ok: {"shown_to_user":true}

## Answer

### Sourdough bacteria-to-yeast ratio

**Typical range**

A common **lactic acid bacteria (LAB) to yeast** ratio in sourdough is about **10:1 to 100:1**—roughly 10–100 bacterial cells for each yeast cell. It’s a broad rule of thumb, not a fixed target; measured ratios vary with flour and fermentation conditions.

**Recent research**

A 2024 study of sourdoughs from **10 artisan bakeries in Valencia, Spain**, found that conditions such as refreshment temperature, dough consistency, and salt affected the LAB-to-yeast ratio and gas production. So the research supports variability rather than one ideal ratio. The Wikipedia page explains the bacteria–yeast partnership and their different roles, but doesn’t give a numerical ratio.

Sources:
- [Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia](https://doi.org/10.1016/j.fm.2024.104474)

Follow-ups:
- How do temperature and hydration shift the balance between LAB and yeast?
- How do researchers measure the LAB-to-yeast ratio?
- What do LAB and yeast each contribute to sourdough flavor and rise?

