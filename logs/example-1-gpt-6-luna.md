# gpt-6-luna · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 11.9 s · model cost: $0.0015
- Tools used: search_page, web_search, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.8 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 3490 tokens read</summary>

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


<details><summary>Response · 84 tokens out</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "lactic acid bacteria yeasts ratio",
    "max_results": 4
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "recent research sourdough lactic acid bacteria yeast ratio LAB yeast ratio review 2023 2024",
    "num_results": 4
  }
}
```

</details>

- `search_page` (extension) {"query":"lactic acid bacteria yeasts ratio","max_results":4}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"A drier and cooler starter has less bacterial activity and more yeast growth, which results in the production of more acetic acid relative to lactic acid. Conversely, a wetter and warmer starter has more bacterial activity and less yeast growth, with …
- `web_search` (MCP server) {"query":"recent research sourdough lactic acid bacteria yeast ratio LAB yeast ratio review 2023 2024","num_results":4}
  → ok: {"query":"recent research sourdough lactic acid bacteria yeast ratio LAB yeast ratio review 2023 2024","results":[{"title":"Sourdoughs as Natural Enhancers of Bread Quality and Shelf Life: A Review","url":"https://doi.org/10.3390/fermentation10010007","published":"2023-12-21","extract":"# Sourdoughs…

**Step 2 · model** (3.1 s)

<details><summary>Request: 12 tools + 2 message(s) · continues from resp_0b86231… · 5213 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "page_title": "Sourdough",
      "matches": [
        {
          "passage": "A drier and cooler starter has less bacterial activity and more yeast growth, which results in the production of more acetic acid relative to lactic acid. Conversely, a wetter and warmer starter has more bacterial activity and less yeast growth, with more lactic acid relative to acetic acid.[37] The yeasts produce mainly CO2 and ethanol.",
          "where": "about 13% into the page"
        },
        {
          "passage": "Obtaining a satisfactory rise from sourdough takes longer than a dough leavened with baker's yeast because the yeast in a sourdough is less vigorous.[54][55] In the presence of lactic acid bacteria, however, some sourdough yeasts have been observed to produce twice the gas of baker's yeast.[56] The acidic conditions in sourdough, along with the bacteria also producing enzymes that break down proteins, result in weaker gluten and may produce a denser finished product.[57]",
          "where": "about 22% into the page"
        },
        {
          "passage": "sanfranciscensis and Limosilactobacillus pontis often highlight a lactic-acid bacterial flora that includes Limosilactobacillus fermentum, Fructilactobacillus fructivorans, Levilactobacillus brevis, and Companilactobacillus paralimentarius.[49][72][73][11] The yeasts Saccharomyces exiguus, Kasachstania humilis, or Candida holmii[72] usually populate s…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "recent research sourdough lactic acid bacteria yeast ratio LAB yeast ratio review 2023 2024",
      "results": [
        {
          "title": "Sourdoughs as Natural Enhancers of Bread Quality and Shelf Life: A Review",
          "url": "https://doi.org/10.3390/fermentation10010007",
          "published": "2023-12-21",
          "extract": "# Sourdoughs as Natural Enhancers of Bread Quality and Shelf Life: A Review Fermentation. Published: 2023-12-21. Review. 68 citations. ## Identifiers - DOI: https://doi.org/10.3390/fermentation10010007 ## Abstract Sourdough is a key component in traditional and artisanal bread making. It imparts unique flavors and textures to bread, which are highly sought after by consumers. The use of sourdoughs to prepare bakery products has been researched for more than 30 years, and accumulated research shows the performance of sourdoughs as an alternative to improve the organoleptic characteristics of bread and its shelf life. The purpose of this review is to present an overview of the research carried out on the use of sourdoughs from lactic acid bacteria and their benefits in the quality characteristics of bread, as well as to present relevant and recent information on the use of sourdoughs"
        },
        {
          "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
          "url": "https://doi.org/10.1016/j…
```

</details>


<details><summary>Response · 220 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "bacteria yeast ratio 100",
    "max_results": 5
  }
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "LAB yeast counts ratio sourdough",
    "max_results": 5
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
    "url": "https://doi.org/10.1146/annurev-food-110923-034834"
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough starter typical lactic acid bacteria yeast ratio 100:1 scientific study CFU",
    "num_results": 4
  }
}
```

</details>

- `search_page` (extension) {"query":"bacteria yeast ratio 100","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…
- `search_page` (extension) {"query":"LAB yeast counts ratio sourdough","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough leavening requires a pre-ferment (the starter or leaven, variously known as the chief, chef, head, mother, or sponge), a live mixture of flour and water, containing a colony of microorganisms including wild yeast and lactobacilli.[17] The pu…
- `read_url` (MCP server) {"url":"https://doi.org/10.1016/j.fm.2024.104474"}
  → ok: {"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url":"https://doi.org/10.1016/j.fm.2024.104474","text":"# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia\n\nFood Microbiology. Published: 2024-01-10. 1…
- `read_url` (MCP server) {"url":"https://doi.org/10.1146/annurev-food-110923-034834"}
  → ok: {"title":"Wheat Sourdough Breadmaking: A Scoping Review","url":"https://doi.org/10.1146/annurev-food-110923-034834","text":"# Wheat Sourdough Breadmaking: A Scoping Review\n\nAnnual Review of Food Science and Technology. Published: 2024-01-25. Review. 31 citations.\n\n## Identifiers\n\n- DOI: https:…
- `web_search` (MCP server) {"query":"sourdough starter typical lactic acid bacteria yeast ratio 100:1 scientific study CFU","num_results":4}
  → ok: {"query":"sourdough starter typical lactic acid bacteria yeast ratio 100:1 scientific study CFU","results":[{"title":"A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research","url":"https://pmc.ncbi.nlm.nih.gov/arti…

**Step 3 · model** (4.3 s)

<details><summary>Request: 12 tools + 5 message(s) · continues from resp_0b86231… · 11731 tokens read</summary>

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
      "page_title": "Sourdough",
      "matches": [
        {
          "passage": "Sourdough leavening requires a pre-ferment (the starter or leaven, variously known as the chief, chef, head, mother, or sponge), a live mixture of flour and water, containing a colony of microorganisms including wild yeast and lactobacilli.[17] The purpose of the starter is to produce a vigorous leavening and to develop the flavour of the bread. In practice there are several kinds of starters, as the ratio of water to flour in the starter (hydration) varies. A starter may be a liquid batter or a stiff dough.[18]",
          "where": "about 9% into the page"
        },
        {
          "passage": "The ratio of fermented starter to fresh flour and water is critical in the development and maintenance of a starter. This ratio is called the refreshment ratio.[32][33] Higher refreshment ratios are associated with greater microbial stability in the sourdough. In San Francisco sourdough, the ratio[34] is 40% of the total weight, which is roughly equivalent to 67% of the new-dough's weight. A high refreshment ratio keeps the pH of the refreshed dough relatively low (making it more acidic).[31] pH levels below 4.0 inhibit lactobacilli and favor acid-tolerant yeasts.[citation needed ]",
          "where": "about 12% into the page"
        },
        {
          "passage": "A Belgian study of wheat and spelt doughs refreshed once every …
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
      "title": "Wheat Sourdough Breadmaking: A Scoping Review",
      "url": "https://doi.org/10.1146/annurev-food-110923-034834",
      "text": "# Wheat Sourdough Breadmaking: A Scoping Review\n\nAnnual Review of Food Science and Technology. Published: 2024-01-25. Review. 31 citations.\n\n## Identifiers\n\n- DOI: https://doi.org/10.1146/annurev-food-110923-034834\n- PMID: 38271645\n\n## Abstract\n\nUsing sourdough in breadmaking can enhance bread's shelf-life and flavor compared to exclusive baker's yeast use and is believed to increase its nutritional quality and healthiness. Previous research established insight into the microbial ecology of sourdough, but the link between leavening agent use, processing, and bread quality remains elusive. However, such knowledge is key for standardization, research on the health benefits, and the definition of sourdough bread. In this systematic scoping review, we analyzed 253 studies and identified large variations in the type and amount of leavening agent, fermentation conditions, and bread quality (specific loaf volume and acidification). The interrelation between these elements and their effect on the extent of fermentation is discussed, together with issues preventing proper comparison of breadmaking procedures. With this review, we want to contribute to the dialogue concerning the definition of sourdough-type bread products and the research into the health benefits a…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough starter typical lactic acid bacteria yeast ratio 100:1 scientific study CFU",
      "results": [
        {
          "title": "A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research",
          "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8117929/",
          "published": "2021-05-10",
          "extract": "# A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research PeerJ. Published: 2021-05-10. 154 citations. ## Identifiers - DOI: https://doi.org/10.7717/peerj.11389 - PMID: 34026358 - PMCID: PMC8117929 ## Abstract The practice of sourdough bread-making is an ancient science that involves the development, maintenance, and use of a diverse and complex starter culture. The sourdough starter culture comes in many different forms and is used in bread-making at both artisanal and commercial scales, in countries all over the world. While there is ample scientific research related to sourdough, there is no standardized approach to using sourdough starters in science or the bread industry; and there are few recommendations on future directions for sourdough research. Our review highlights what is currently known"
        },
        {
          "title": "Microbial Ecology Dynamics during Rye and Wheat Sourdough Preparation"…
```

</details>


<details><summary>Response · 420 tokens out</summary>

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
        "body": "A common sourdough ratio is about **10–100 lactic acid bacteria (LAB) for every 1 yeast**. Treat it as a broad typical range, not a fixed recipe or target: flour, temperature, hydration, salt, and feeding schedule can shift it."
      },
      {
        "heading": "Recent research",
        "body": "Yes. A 2024 study of sourdoughs from 10 artisan bakeries in Valencia reports that LAB-to-yeast proportions varied with conditions such as temperature, dough yield, and salt. A 2024 review of 253 studies also highlights wide variation in fermentation practices and outcomes. The Wikipedia page describes the microbes and how conditions affect their activity, but doesn’t give this bacteria-to-yeast ratio."
      }
    ],
    "sources": [
      {
        "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
        "url": "https://doi.org/10.1016/j.fm.2024.104474"
      },
      {
        "title": "Wheat Sourdough Breadmaking: A Scoping Review",
        "url": "https://doi.org/10.1146/annurev-food-110923-034834"
      }
    ],
    "from_page": true,
    "follow_ups": [
      "How does the LAB-to-yeast balance affect sourness and rise?",
      "Which starter conditions tend to favor bacteria versus yeast?",
      "What did the Valencia study find about salt and ferment…
```

</details>

- `give_answer` (extension) {"title":"LAB-to-yeast ratio","sections":[{"heading":"Usual range","body":"A common sourdough ratio is about **10–100 lactic acid bacteria (LAB) for every 1 yeast**. Treat it as a broad typical range,…
  → ok: {"shown_to_user":true}

## Answer

### LAB-to-yeast ratio

**Usual range**

A common sourdough ratio is about **10–100 lactic acid bacteria (LAB) for every 1 yeast**. Treat it as a broad typical range, not a fixed recipe or target: flour, temperature, hydration, salt, and feeding schedule can shift it.

**Recent research**

Yes. A 2024 study of sourdoughs from 10 artisan bakeries in Valencia reports that LAB-to-yeast proportions varied with conditions such as temperature, dough yield, and salt. A 2024 review of 253 studies also highlights wide variation in fermentation practices and outcomes. The Wikipedia page describes the microbes and how conditions affect their activity, but doesn’t give this bacteria-to-yeast ratio.

Sources:
- [Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia](https://doi.org/10.1016/j.fm.2024.104474)
- [Wheat Sourdough Breadmaking: A Scoping Review](https://doi.org/10.1146/annurev-food-110923-034834)

Follow-ups:
- How does the LAB-to-yeast balance affect sourness and rise?
- Which starter conditions tend to favor bacteria versus yeast?
- What did the Valencia study find about salt and fermentation?

