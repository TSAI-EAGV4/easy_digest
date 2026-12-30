# gpt-6-luna · en.wikipedia.org

- Tab: Ask
- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 26.7 s · model cost: $0.0020
- Tools used: search_page, web_search, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (2.9 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s) · 1306 tokens read</summary>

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
    }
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
    "max_results": 4
  }
}
```

</details>

- `search_page` (extension) {"query":"lactic acid bacteria yeast","max_results":4}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…

**Step 2 · model** (4.0 s)

<details><summary>Request: 6 tools + 1 message(s) · continues from resp_0179837… · 1760 tokens read</summary>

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


<details><summary>Response · 110 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "ratio bacteria yeasts",
    "max_results": 5
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "2023 2024 sourdough starter lactic acid bacteria yeast ratio abundance research review LAB yeast ratio",
    "num_results": 5
  }
}
```

</details>

- `search_page` (extension) {"query":"ratio bacteria yeasts","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"The ratio of fermented starter to fresh flour and water is critical in the development and maintenance of a starter. This ratio is called the refreshment ratio.[32][33] Higher refreshment ratios are associated with greater microbial stability in the s…
- `web_search` (extension) {"query":"2023 2024 sourdough starter lactic acid bacteria yeast ratio abundance research review LAB yeast ratio","num_results":5}
  → ok: {"query":"2023 2024 sourdough starter lactic acid bacteria yeast ratio abundance research review LAB yeast ratio","results":[{"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url":"https://doi.org/10.1016/j.fm.2024.104474","published":"2024-01-10…

**Step 3 · model** (3.6 s)

<details><summary>Request: 6 tools + 2 message(s) · continues from resp_0179837… · 3882 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "page_title": "Sourdough",
      "matches": [
        {
          "passage": "The ratio of fermented starter to fresh flour and water is critical in the development and maintenance of a starter. This ratio is called the refreshment ratio.[32][33] Higher refreshment ratios are associated with greater microbial stability in the sourdough. In San Francisco sourdough, the ratio[34] is 40% of the total weight, which is roughly equivalent to 67% of the new-dough's weight. A high refreshment ratio keeps the pH of the refreshed dough relatively low (making it more acidic).[31] pH levels below 4.0 inhibit lactobacilli and favor acid-tolerant yeasts.[citation needed ]",
          "where": "about 12% into the page"
        },
        {
          "passage": "A drier and cooler starter has less bacterial activity and more yeast growth, which results in the production of more acetic acid relative to lactic acid. Conversely, a wetter and warmer starter has more bacterial activity and less yeast growth, with more lactic acid relative to acetic acid.[37] The yeasts produce mainly CO2 and ethanol.",
          "where": "about 13% into the page"
        },
        {
          "passage": "The intervals between refreshments of the starter may be reduced in order to increase the rate of gas (CO2) production, a process described as \"acceleration.\"[40] In this process, the ratio of yeasts to lactobacilli may be altered.[41] Ge…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "2023 2024 sourdough starter lactic acid bacteria yeast ratio abundance research review LAB yeast ratio",
      "results": [
        {
          "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
          "url": "https://doi.org/10.1016/j.fm.2024.104474",
          "published": "2024-01-10",
          "extract": "# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia Food Microbiology. Published: 2024-01-10. 19 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.fm.2024.104474 - PMID: 38431320 ## Abstract This work describes the characterization of an artisanal sourdough set of bakeries located in the city of Valencia. Culture-dependent and –independent analyses detected Fructilactobacillus sanfranciscensis, Saccharomyces cerevisiae and Kazachstania humilis as dominant species. Nevertheless, specific technological parameters, including backslopping temperature, dough yield, or the addition of salt affected microbial counting, LAB/Yeast ratio, and gassing performance, favouring the appearance of several species of Lactobacillus sp., Limosilactobacillus pontis or Torulaspora delbrueckii as additional players. Sourdough leavening activity was affect"
        },
        {
          "title": "Sourdough production: fermentation strategies, microbial ecology, and use of non-flour ingredients",
          …
```

</details>


<details><summary>Response · 205 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough lactic acid bacteria yeast ratio 10:1 100:1 CFU review ratio literature sourdough starters recent study LAB yeast counts 2024 Valencia ratio value counts CFU/g",
    "num_results": 5
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://peerj.com/articles/16163/"
  }
}
```

</details>

- `web_search` (extension) {"query":"sourdough lactic acid bacteria yeast ratio 10:1 100:1 CFU review ratio literature sourdough starters recent study LAB yeast counts 2024 Valencia ratio value counts CFU/g","num_results":5}
  → ok: {"query":"sourdough lactic acid bacteria yeast ratio 10:1 100:1 CFU review ratio literature sourdough starters recent study LAB yeast counts 2024 Valencia ratio value counts CFU/g","results":[{"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url"…
- `read_url` (extension) {"url":"https://peerj.com/articles/16163/"}
  → ok: {"title":"PeerJ Sourdough starters exhibit similar succession patterns but develop flour-specific climax communities","url":"https://peerj.com/articles/16163/","text":"PeerJ Sourdough starters exhibit similar succession patterns but develop flour-specific climax communities\n\nWhy is acidification b…

**Step 4 · model** (3.6 s)

<details><summary>Request: 6 tools + 2 message(s) · continues from resp_0179837… · 6945 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough lactic acid bacteria yeast ratio 10:1 100:1 CFU review ratio literature sourdough starters recent study LAB yeast counts 2024 Valencia ratio value counts CFU/g",
      "results": [
        {
          "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
          "url": "https://doi.org/10.1016/j.fm.2024.104474",
          "published": "2024-01-10",
          "extract": "# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia Food Microbiology. Published: 2024-01-10. 19 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.fm.2024.104474 - PMID: 38431320 ## Abstract This work describes the characterization of an artisanal sourdough set of bakeries located in the city of Valencia. Culture-dependent and –independent analyses detected Fructilactobacillus sanfranciscensis, Saccharomyces cerevisiae and Kazachstania humilis as dominant species. Nevertheless, specific technological parameters, including backslopping temperature, dough yield, or the addition of salt affected microbial counting, LAB/Yeast ratio, and gassing performance, favouring the appearance of several species of Lactobacillus sp., Limosilactobacillus pontis or Torulaspora delbrueckii as additional players. Sourdough leavening activity was affect"
        },
        {
          "title": "Lactic acid bacterium and yeast microbiotas …
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "PeerJ Sourdough starters exhibit similar succession patterns but develop flour-specific climax communities",
      "url": "https://peerj.com/articles/16163/",
      "text": "PeerJ Sourdough starters exhibit similar succession patterns but develop flour-specific climax communities\n\nWhy is acidification by absorption of CO2 not included as an element of the early stage acidificaiton of the new starter?\n\n Doc Dougherty • 0 \n\n• 2 years ago \n\n## Sourdough starters exhibit similar succession patterns but develop flour-specific climax communities\n\n# Sourdough starters exhibit similar succession patterns but develop flour-specific climax communities\n\n Erin A. McKenney​ (eamckenn@ncsu.edu)<sup>1, 2</sup>, Lauren M. Nichols<sup>1</sup>, Samuel Alvarado<sup>3, 4</sup>, Shannon Hardy<sup>5</sup>, Kristen Kemp<sup>6</sup>, Rachael Polmanteer<sup>7</sup>, April Shoemaker<sup>8</sup>, Robert R. Dunn<sup>1</sup> \n\nPublished October 4, 2023\n\n## Author and article information\n\n 1 Department of Applied Ecology, North Carolina State University, Raleigh, North Carolina, United States \n\n 2 North Carolina Museum of Natural Sciences, Raleigh, North Carolina, United States \n\n 3 Department of Biology, University of West Florida, Pensacola, Florida, United States \n\n 4 Biotechnology Program, North Carolina State University, Biotechnology-based Sequencing-based Undergraduate Research Experience (BIT…
```

</details>


<details><summary>Response · 240 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "\"Bioprospecting of sourdough microbial species\" LAB yeast ratio 2024 results count ratio",
    "num_results": 3
  }
}
```

</details>

- `web_search` (extension) {"query":"\"Bioprospecting of sourdough microbial species\" LAB yeast ratio 2024 results count ratio","num_results":3}
  → ok: {"query":"\"Bioprospecting of sourdough microbial species\" LAB yeast ratio 2024 results count ratio","results":[{"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url":"https://doi.org/10.1016/j.fm.2024.104474","published":"2024-01-10","extract":…

**Step 5 · model** (3.2 s)

<details><summary>Request: 6 tools + 1 message(s) · continues from resp_0179837… · 7980 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "\"Bioprospecting of sourdough microbial species\" LAB yeast ratio 2024 results count ratio",
      "results": [
        {
          "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
          "url": "https://doi.org/10.1016/j.fm.2024.104474",
          "published": "2024-01-10",
          "extract": "# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia Food Microbiology. Published: 2024-01-10. 19 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.fm.2024.104474 - PMID: 38431320 ## Abstract This work describes the characterization of an artisanal sourdough set of bakeries located in the city of Valencia. Culture-dependent and –independent analyses detected Fructilactobacillus sanfranciscensis, Saccharomyces cerevisiae and Kazachstania humilis as dominant species. Nevertheless, specific technological parameters, including backslopping temperature, dough yield, or the addition of salt affected microbial counting, LAB/Yeast ratio, and gassing performance, favouring the appearance of several species of Lactobacillus sp., Limosilactobacillus pontis or Torulaspora delbrueckii as additional players. Sourdough leavening activity was affect"
        },
        {
          "title": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs",
          "url": "https://pubmed.ncb…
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
  "name": "web_search",
  "content": {
    "query": "sourdough \"10:1\" \"100:1\" LAB yeast ratio usual",
    "num_results": 4
  }
}
```

</details>

- `web_search` (extension) {"query":"sourdough \"10:1\" \"100:1\" LAB yeast ratio usual","num_results":4}
  → ok: {"query":"sourdough \"10:1\" \"100:1\" LAB yeast ratio usual","results":[{"title":"Thirty years of knowledge on sourdough fermentation: A systematic review","url":"https://doi.org/10.1016/j.tifs.2020.12.008","published":"2020-12-16","extract":"# Thirty years of knowledge on sourdough fermentation: A…

**Step 6 · model** (4.7 s)

<details><summary>Request: 6 tools + 1 message(s) · continues from resp_0179837… · 9247 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough \"10:1\" \"100:1\" LAB yeast ratio usual",
      "results": [
        {
          "title": "Thirty years of knowledge on sourdough fermentation: A systematic review",
          "url": "https://doi.org/10.1016/j.tifs.2020.12.008",
          "published": "2020-12-16",
          "extract": "# Thirty years of knowledge on sourdough fermentation: A systematic review Trends in Food Science & Technology. Published: 2020-12-16. Review. 458 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.tifs.2020.12.008 ## Abstract Sourdough is one of the oldest examples of natural starters, mostly used for making fermented baked goods as an alternative to baker's yeast and chemical leavening. Almost 30 years of research have accumulated showing its performance. Time is mature to elaborate collectively these data and to draw conclusions, which would represent milestones for scientists, industries and consumers. With the scope of highlighting its microbiological, biochemical, technological and nutritional potential, we used “sourdough” as the only keyword and the PRISMA flow diagram to retrieve, select and systematically review 1230 peer reviewed research articles from four databa"
        },
        {
          "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
          "url": "https://doi.org/10.1016/j.fm.2024.104474",
          "published": "2…
```

</details>


<details><summary>Response · 492 tokens out</summary>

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
        "heading": "The usual balance",
        "body": "There isn’t one fixed ratio. **Lactic acid bacteria (LAB) usually outnumber yeasts**, but a study of 16 traditional French sourdoughs found LAB-to-yeast ratios from **10:1 up to 10,000:1**—so a single “standard” number would be misleading. The page also notes that starter conditions such as temperature and hydration can shift bacterial activity relative to yeast."
      },
      {
        "heading": "Recent research",
        "body": "Yes. A **2024 study of artisan sourdoughs in Valencia** found that factors such as feeding temperature, dough hydration, and salt affected the LAB-to-yeast ratio and gas production. The takeaway: the balance varies with the starter’s recipe and maintenance, rather than following a universal target."
      }
    ],
    "sources": [
      {
        "title": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs",
        "url": "https://pubmed.ncbi.nlm.nih.gov/26439422/"
      },
      {
        "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
        "url": "https://doi.org/10.1016/j.fm.2024.104474"
      }
    ],
    "from_page": true,
    "follow_ups": [
      "What starter conditions tend to favor yeast over LAB?",
      "How do LAB and yeast affect flavor and rise differently?",
    …
```

</details>

- `give_answer` (extension) {"title":"LAB-to-yeast ratio","sections":[{"heading":"The usual balance","body":"There isn’t one fixed ratio. **Lactic acid bacteria (LAB) usually outnumber yeasts**, but a study of 16 traditional Fre…
  → ok: {"shown_to_user":true}

## Answer

### LAB-to-yeast ratio

**The usual balance**

There isn’t one fixed ratio. **Lactic acid bacteria (LAB) usually outnumber yeasts**, but a study of 16 traditional French sourdoughs found LAB-to-yeast ratios from **10:1 up to 10,000:1**—so a single “standard” number would be misleading. The page also notes that starter conditions such as temperature and hydration can shift bacterial activity relative to yeast.

**Recent research**

Yes. A **2024 study of artisan sourdoughs in Valencia** found that factors such as feeding temperature, dough hydration, and salt affected the LAB-to-yeast ratio and gas production. The takeaway: the balance varies with the starter’s recipe and maintenance, rather than following a universal target.

Sources:
- [Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs](https://pubmed.ncbi.nlm.nih.gov/26439422/)
- [Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia](https://doi.org/10.1016/j.fm.2024.104474)

Follow-ups:
- What starter conditions tend to favor yeast over LAB?
- How do LAB and yeast affect flavor and rise differently?
- What did the 2024 Valencia study find about hydration and salt?

