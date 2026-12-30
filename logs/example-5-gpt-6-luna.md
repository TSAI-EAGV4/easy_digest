# gpt-6-luna · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: (none)
- Question: Check three main claims on this page against the web, save the findings to my library, and show me a dashboard.
- Time: 35.2 s · model cost: $0.0033
- Tools used: search_page, list_page_links, web_search, read_url, save_findings, show_dashboard, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.8 s)

<details><summary>Request: system prompt + 11 tools + 1 message(s) · 2410 tokens read</summary>

```json
{
  "type": "user",
  "content": {
    "question": "Check three main claims on this page against the web, save the findings to my library, and show me a dashboard.",
    "selected_text": "",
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


<details><summary>Response · 66 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "fermentation lactic acid bacteria yeast",
    "max_results": 5
  }
}
```

</details>

- `search_page` (extension) {"query":"fermentation lactic acid bacteria yeast","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…

**Step 2 · model** (3.5 s)

<details><summary>Request: 11 tools + 1 message(s) · continues from resp_0eeb6d9… · 3065 tokens read</summary>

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
          "passage": "Sourdough is a stable culture of lactic acid bacteria and yeast in a mixture of flour and water. Broadly speaking, the yeast produces gas (carbon dioxide) which leavens the dough, and the lactic acid bacteria produce lactic acid, which contributes flavor in the form of sourness. The lactic acid bacteria metabolize sugars that the yeast cannot, while the yeast metabolizes the by-products of lactic acid fermentation.",
          "where": "about 29% into the page"
        },
        {
          "passage": "A drier and cooler starter has less bacterial activity and more yeast growth, which results in the production of more acetic acid relative to lactic acid. Conversely, a wetter and warmer starter has more bacterial activity and less yeast growth, with more lactic acid relative to acetic acid.[37] The yeasts produce mainly CO2 and ethanol.",
          "where": "about …
```

</details>


<details><summary>Response · 191 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "phytate mineral bioavailability",
    "max_results": 3
  }
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "glycemic index blood glucose",
    "max_results": 3
  }
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "gluten celiac disease",
    "max_results": 3
  }
}
{
  "type": "call",
  "name": "list_page_links",
  "content": {
    "filter": "references"
  }
}
```

</details>

- `search_page` (extension) {"query":"phytate mineral bioavailability","max_results":3}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough bread has a relatively low glycemic index compared with other types of bread.[96][97][98] The activity of cereal enzymes during sourdough fermentation hydrolyses phytates, which improves the absorption of some dietary minerals[98] and vitami…
- `search_page` (extension) {"query":"glycemic index blood glucose","max_results":3}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough bread has a relatively low glycemic index compared with other types of bread.[96][97][98] The activity of cereal enzymes during sourdough fermentation hydrolyses phytates, which improves the absorption of some dietary minerals[98] and vitami…
- `search_page` (extension) {"query":"gluten celiac disease","max_results":3}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"The term sourfaux has been applied to such breads by the Real Bread Campaign, an initiative that has advised against the consumption of most modern breads (sourdough and otherwise) because of such preparation techniques plus the inclusion of leavening…
- `list_page_links` (extension) {"filter":"references"}
  → error: {"error":"No link text or URL contains \"references\".","hint":"Try a shorter filter, or call with {\"filter\": \"\"} to see all links."}

**Step 3 · model** (3.3 s)

<details><summary>Request: 11 tools + 4 message(s) · continues from resp_0eeb6d9… · 4193 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "page_title": "Sourdough",
      "matches": [
        {
          "passage": "Sourdough bread has a relatively low glycemic index compared with other types of bread.[96][97][98] The activity of cereal enzymes during sourdough fermentation hydrolyses phytates, which improves the absorption of some dietary minerals[98] and vitamins, most of which are found in the bran.",
          "where": "about 42% into the page"
        },
        {
          "passage": "Bakers have devised several ways of encouraging a stable culture of microorganisms in the starter. Unbleached, unbromated flour contains more microorganisms than more processed flours. Bran-containing (wholemeal) flour provides the greatest variety of organisms and additional minerals, though some cultures use an initial mixture of white flour and rye or whole wheat flour or \"seed\" the culture using unwashed organic grapes (for the wild yeasts on their skins).",
          "where": "about 17% into the page"
        }
      ]
    }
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
          "passage": "Sourdough bread has a relatively low glycemic index compared with other types of bread.[96][97][98] The activity of cereal enzymes during sourdough fermentation hydrolyses phytates, which improves the absorption of some dietary minerals[98] and vitamins, most of which are found in the bran.",
          "where": "about 42% into the page"
        },
        {
          "passage": "To initially create the pre-ferment, water and flour are mixed and left in a warm place for a week or two.[19] When wheat flour comes into contact with water, the naturally occurring enzyme amylase breaks down the starch into the sugars glucose and maltose, which sourdough's natural yeast can metabolize.[20] With sufficient time, temperature, and refreshments with new or fresh dough, the mixture develops a stable culture.[17][21] This culture will cause a dough to rise.",
          "where": "about 9% into the page"
        },
        {
          "passage": "In order to produce acetic acid, F. sanfrancisensis needs maltose and fructose.[78] Wheat dough contains abundant starch and some polyfructosanes, which enzymes degrade to \"maltose, fructose and little glucose.\"[79] The terms \"fructosan, glucofructan, sucrosyl fructan, polyfructan, and polyfructosan\" are all used to describe a class of compounds that are \"structurally and metabolically\" related…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "page_title": "Sourdough",
      "matches": [
        {
          "passage": "The term sourfaux has been applied to such breads by the Real Bread Campaign, an initiative that has advised against the consumption of most modern breads (sourdough and otherwise) because of such preparation techniques plus the inclusion of leavening agents, such as baking soda and baking powder, which may be linked to celiac disease.[medical citation needed][13][14][15][16]",
          "where": "about 8% into the page"
        },
        {
          "passage": "Sourdough fermentation reduces wheat components that may contribute to non-celiac wheat sensitivity and irritable bowel syndrome.[98][99][100] Sourdough fermentation and lactic acid bacteria may be useful to improve the quality of gluten-free breads, such as by enhancing texture, aroma, and shelf life.[101][102]",
          "where": "about 42% into the page"
        },
        {
          "passage": "Obtaining a satisfactory rise from sourdough takes longer than a dough leavened with baker's yeast because the yeast in a sourdough is less vigorous.[54][55] In the presence of lactic acid bacteria, however, some sourdough yeasts have been observed to produce twice the gas of baker's yeast.[56] The acidic conditions in sourdough, along with the bacteria also producing enzymes that break down proteins, result in weaker gluten and may produce a denser finished product.[57]",…
{
  "type": "result",
  "content": {
    "ok": false,
    "error": "No link text or URL contains \"references\".",
    "hint": "Try a shorter filter, or call with {\"filter\": \"\"} to see all links."
  }
}
```

</details>


<details><summary>Response · 176 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough fermentation yeast lactic acid bacteria carbon dioxide acid review microbiology sourdough bread",
    "num_results": 4
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough bread glycemic index compared conventional bread systematic review clinical study evidence",
    "num_results": 4
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough fermentation phytate degradation mineral bioavailability human absorption evidence review",
    "num_results": 4
  }
}
```

</details>

- `web_search` (MCP server) {"query":"sourdough fermentation yeast lactic acid bacteria carbon dioxide acid review microbiology sourdough bread","num_results":4}
  → ok: {"query":"sourdough fermentation yeast lactic acid bacteria carbon dioxide acid review microbiology sourdough bread","results":[{"title":"Thirty years of knowledge on sourdough fermentation: A systematic review","url":"https://doi.org/10.1016/j.tifs.2020.12.008","published":"2020-12-16","extract":"#…
- `web_search` (MCP server) {"query":"sourdough bread glycemic index compared conventional bread systematic review clinical study evidence","num_results":4}
  → ok: {"query":"sourdough bread glycemic index compared conventional bread systematic review clinical study evidence","results":[{"title":"Nutritional benefits of sourdoughs: A systematic review","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10103004/","published":"2022-12-16","extract":"# Nutritional b…
- `web_search` (MCP server) {"query":"sourdough fermentation phytate degradation mineral bioavailability human absorption evidence review","num_results":4}
  → ok: {"query":"sourdough fermentation phytate degradation mineral bioavailability human absorption evidence review","results":[{"title":"Frontiers | Effects of sourdough- or regular-bread fermentation, and phytate reduction on iron bioavailability, absorption, and iron status in humans: a systematic revi…

**Step 4 · model** (3.5 s)

<details><summary>Request: 11 tools + 3 message(s) · continues from resp_0eeb6d9… · 7636 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough fermentation yeast lactic acid bacteria carbon dioxide acid review microbiology sourdough bread",
      "results": [
        {
          "title": "Thirty years of knowledge on sourdough fermentation: A systematic review",
          "url": "https://doi.org/10.1016/j.tifs.2020.12.008",
          "published": "2020-12-16",
          "extract": "# Thirty years of knowledge on sourdough fermentation: A systematic review Trends in Food Science & Technology. Published: 2020-12-16. Review. 458 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.tifs.2020.12.008 ## Abstract Sourdough is one of the oldest examples of natural starters, mostly used for making fermented baked goods as an alternative to baker's yeast and chemical leavening. Almost 30 years of research have accumulated showing its performance. Time is mature to elaborate collectively these data and to draw conclusions, which would represent milestones for scientists, industries and consumers. With the scope of highlighting its microbiological, biochemical, technological and nutritional potential, we used “sourdough” as the only keyword and the PRISMA flow diagram to retrieve, select and systematically review 1230 peer reviewed research articles from four databa"
        },
        {
          "title": "Frontiers | Role of lactic acid bacteria and yeasts in sourdough fermentation during breadmaking: Evaluation of postbiotic-li…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough bread glycemic index compared conventional bread systematic review clinical study evidence",
      "results": [
        {
          "title": "Nutritional benefits of sourdoughs: A systematic review",
          "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10103004/",
          "published": "2022-12-16",
          "extract": "# Nutritional benefits of sourdoughs: A systematic review Advances in Nutrition. Published: 2022-12-16. Review. 65 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.advnut.2022.10.003 - PMID: 36811591 - PMCID: PMC10103004 ## Abstract Food fermentation using sourdough—i.e., consortia of lactic bacteria and yeasts—is increasingly considered among the public as a natural transformation yielding nutritional benefits; however, it is unclear whether its alleged properties are validated by science. The aim of this study was to systematically review the clinical evidence related to the effect of sourdough bread on health. Bibliographic searches were performed in 2 different databases (The Lens and PubMed) up to February 2022. Eligible studies were randomized controlled trials involving adults, healthy or not, given any type of sourdough bread compared with those given any type of y"
        },
        {
          "title": "Consumption of sourdough bread and changes in the glycemic control and satiety: A systematic review: Critical Reviews in Food Science and N…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough fermentation phytate degradation mineral bioavailability human absorption evidence review",
      "results": [
        {
          "title": "Frontiers | Effects of sourdough- or regular-bread fermentation, and phytate reduction on iron bioavailability, absorption, and iron status in humans: a systematic review of intervention studies",
          "url": "https://www.frontiersin.org/journals/nutrition/articles/10.3389/fnut.2026.1778997/full",
          "published": "2026-05-05",
          "extract": "Frontiers | Effects of sourdough- or regular-bread fermentation, and phytate reduction on iron bioavailability, absorption, and iron status in humans: a systematic review of intervention studies ## SYSTEMATIC REVIEW article Front. Nutr., 05 May 2026 Sec. Nutrition and Microbes ### Editor & Reviewers Edited by M J Maria João Fraqueza Reviewed by Dr. Dina Mostafa Mohammed Imane EL HOUSSNI Figures and Tables - Figure 1 View in article - Figure 2 View in article - Figure 3 View in article - Table 1 Acute postprandial bioavailability studies. View in article - Table 2 Long-term bioavailability studies. View in article ## SYSTEMATIC REVIEW article Front. Nutr., 05 May 2026 Sec. Nutrition and Microbes # Effects of sourdough- or regular-bread fermentation, and phytate reduction on iron bioavailability, absorption, and iron status in humans: a systematic review of i"
        },
        {
          "…
```

</details>


<details><summary>Response · 225 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10103004/"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10399781/"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://www.frontiersin.org/journals/microbiology/articles/10.3389/fmicb.2022.969460/full"
  }
}
```

</details>

- `read_url` (MCP server) {"url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10103004/"}
  → ok: {"title":"Nutritional benefits of sourdoughs: A systematic review","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10103004/","text":"# Nutritional benefits of sourdoughs: A systematic review\n\nPMC10103004. Advances in Nutrition, 14(1):22–29. Published 2022-12-16.\n\n## Authors\n\nLéa Ribet, Robin …
- `read_url` (MCP server) {"url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10399781/"}
  → ok: {"title":"Does sourdough bread provide clinically relevant health benefits?","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10399781/","text":"# Does sourdough bread provide clinically relevant health benefits?\n\nPMC10399781. Frontiers in Nutrition, 10:1230043. Published 2023-07-20.\n\n## Authors\…
- `read_url` (MCP server) {"url":"https://www.frontiersin.org/journals/microbiology/articles/10.3389/fmicb.2022.969460/full"}
  → ok: {"title":"Frontiers | Role of lactic acid bacteria and yeasts in sourdough fermentation during breadmaking: Evaluation of postbiotic-like components and health benefits","url":"https://www.frontiersin.org/journals/microbiology/articles/10.3389/fmicb.2022.969460/full","text":"Frontiers | Role of lact…

**Step 5 · model** (4.4 s)

<details><summary>Request: 11 tools + 3 message(s) · continues from resp_0eeb6d9… · 11886 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Nutritional benefits of sourdoughs: A systematic review",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10103004/",
      "text": "# Nutritional benefits of sourdoughs: A systematic review\n\nPMC10103004. Advances in Nutrition, 14(1):22–29. Published 2022-12-16.\n\n## Authors\n\nLéa Ribet, Robin Dessalles, Corinne Lesens, Nele Brusselaers, Mickaël Durand-Dubief\n\n## Details\n\n- DOI: https://doi.org/10.1016/j.advnut.2022.10.003\n- PMID: 36811591 (https://pubmed.ncbi.nlm.nih.gov/36811591/)\n- PMCID: PMC10103004\n- License: https://creativecommons.org/licenses/by/4.0/\n\n---\n\n## Abstract\n\nFood fermentation using sourdough—i.e., consortia of lactic bacteria and yeasts—is increasingly considered among the public as a natural transformation yielding nutritional benefits; however, it is unclear whether its alleged properties are validated by science. The aim of this study was to systematically review the clinical evidence related to the effect of sourdough bread on health. Bibliographic searches were performed in 2 different databases (The Lens and PubMed) up to February 2022. Eligible studies were randomized controlled trials involving adults, healthy or not, given any type of sourdough bread compared with those given any type of yeast bread. A total of 573 articles were retrieved and investigated, of which 25 clinical trials met the inclusion criteria. The 25 clinical trials included …
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Does sourdough bread provide clinically relevant health benefits?",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10399781/",
      "text": "# Does sourdough bread provide clinically relevant health benefits?\n\nPMC10399781. Frontiers in Nutrition, 10:1230043. Published 2023-07-20.\n\n## Authors\n\nVera D’Amico, Michael Gänzle, Lisa Call, Benjamin Zwirzitz, Heinrich Grausgruber, Stefano D’Amico, Fred Brouns\n\n## Details\n\n- DOI: https://doi.org/10.3389/fnut.2023.1230043\n- PMID: 37545587 (https://pubmed.ncbi.nlm.nih.gov/37545587/)\n- PMCID: PMC10399781\n- License: https://creativecommons.org/licenses/by/4.0/\n\n---\n\n## Abstract\n\nDuring the last decade, scientific interest in and consumer attention to sourdough fermentation in bread making has increased. On the one hand, this technology may favorably impact product quality, including flavor and shelf-life of bakery products; on the other hand, some cereal components, especially in wheat and rye, which are known to cause adverse reactions in a small subset of the population, can be partially modified or degraded. The latter potentially reduces their harmful effects, but depends strongly on the composition of sourdough microbiota, processing conditions and the resulting acidification. Tolerability, nutritional composition, potential health effects and consumer acceptance of sourdough bread are often suggested to be superior compared…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Frontiers | Role of lactic acid bacteria and yeasts in sourdough fermentation during breadmaking: Evaluation of postbiotic-like components and health benefits",
      "url": "https://www.frontiersin.org/journals/microbiology/articles/10.3389/fmicb.2022.969460/full",
      "text": "Frontiers | Role of lactic acid bacteria and yeasts in sourdough fermentation during breadmaking: Evaluation of postbiotic-like components and health benefits\n\n## REVIEW article\n\nFront. Microbiol., 08 September 2022\n\n Sec. Food Microbiology\n\n### Editor & Reviewers\n\nEdited by\n\nG S\n\nGiuseppe Spano\n\nUniversity of Foggia, Italy\n\nReviewed by\n\nM F\n\nMariagiovanna Fragasso\n\nUniversity of Foggia, Italy\n\nM T\n\nMercedes Tamame\n\nOther, Spain\n\nFigures and Tables \n\n- Figure 1\n\nView in article \n- Table 1\n\nLactic acid bacteria (LAB) and yeasts found in different types of sourdough.\n\nView in article \n- Table 2\n\nHealth benefits and characteristics of the main postbiotic components.\n\nView in article \n- Table 3\n\nCompounds synthetized during sourdough fermentation and in the final bread.\n\nView in article \n- Table 4\n\nEvaluation of the benefits of sourdough bread in human health and disease.\n\nView in article \n\n## REVIEW article\n\nFront. Microbiol., 08 September 2022\n\n Sec. Food Microbiology\n\n# Role of lactic acid bacteria and yeasts in sourdough fermentation during breadmaking: E…
```

</details>


<details><summary>Response · 359 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough fermentation phytate mineral absorption human randomized trial mineral bioavailability sourdough review clinical evidence phytate",
    "num_results": 4
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough bread glycemic index meta-analysis no convincing evidence lower GI bread 2023 review clinical trials",
    "num_results": 4
  }
}
```

</details>

- `web_search` (MCP server) {"query":"sourdough fermentation phytate mineral absorption human randomized trial mineral bioavailability sourdough review clinical evidence phytate","num_results":4}
  → ok: {"query":"sourdough fermentation phytate mineral absorption human randomized trial mineral bioavailability sourdough review clinical evidence phytate","results":[{"title":"Frontiers | Effects of sourdough- or regular-bread fermentation, and phytate reduction on iron bioavailability, absorption, and …
- `web_search` (MCP server) {"query":"sourdough bread glycemic index meta-analysis no convincing evidence lower GI bread 2023 review clinical trials","num_results":4}
  → ok: {"query":"sourdough bread glycemic index meta-analysis no convincing evidence lower GI bread 2023 review clinical trials","results":[{"title":"Does sourdough bread provide clinically relevant health benefits?","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10399781/","published":"2023-07-20","extra…

**Step 6 · model** (5.5 s)

<details><summary>Request: 11 tools + 2 message(s) · continues from resp_0eeb6d9… · 14529 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough fermentation phytate mineral absorption human randomized trial mineral bioavailability sourdough review clinical evidence phytate",
      "results": [
        {
          "title": "Frontiers | Effects of sourdough- or regular-bread fermentation, and phytate reduction on iron bioavailability, absorption, and iron status in humans: a systematic review of intervention studies",
          "url": "https://www.frontiersin.org/journals/nutrition/articles/10.3389/fnut.2026.1778997/full",
          "published": "2026-05-05",
          "extract": "Frontiers | Effects of sourdough- or regular-bread fermentation, and phytate reduction on iron bioavailability, absorption, and iron status in humans: a systematic review of intervention studies ## SYSTEMATIC REVIEW article Front. Nutr., 05 May 2026 Sec. Nutrition and Microbes ### Editor & Reviewers Edited by M J Maria João Fraqueza Reviewed by Dr. Dina Mostafa Mohammed Imane EL HOUSSNI Figures and Tables - Figure 1 View in article - Figure 2 View in article - Figure 3 View in article - Table 1 Acute postprandial bioavailability studies. View in article - Table 2 Long-term bioavailability studies. View in article ## SYSTEMATIC REVIEW article Front. Nutr., 05 May 2026 Sec. Nutrition and Microbes # Effects of sourdough- or regular-bread fermentation, and phytate reduction on iron bioavailability, absorption, and iron status in humans: a systematic revie…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough bread glycemic index meta-analysis no convincing evidence lower GI bread 2023 review clinical trials",
      "results": [
        {
          "title": "Does sourdough bread provide clinically relevant health benefits?",
          "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10399781/",
          "published": "2023-07-20",
          "extract": "# Does sourdough bread provide clinically relevant health benefits? Frontiers in Nutrition. Published: 2023-07-20. Review. 81 citations. ## Identifiers - DOI: https://doi.org/10.3389/fnut.2023.1230043 - PMID: 37545587 - PMCID: PMC10399781 ## Abstract During the last decade, scientific interest in and consumer attention to sourdough fermentation in bread making has increased. On the one hand, this technology may favorably impact product quality, including flavor and shelf-life of bakery products; on the other hand, some cereal components, especially in wheat and rye, which are known to cause adverse reactions in a small subset of the population, can be partially modified or degraded. The latter potentially reduces their harmful effects, but depends strongly on the composition of sourdough microbiota, processing conditions and the resulting acidification. Tolerability, nutritional com"
        },
        {
          "title": "Consumption of sourdough bread and changes in the glycemic control and satiety: A systematic review: Critical Reviews i…
```

</details>


<details><summary>Response · 633 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "save_findings",
  "content": {
    "page_title": "Sourdough",
    "page_url": "https://en.wikipedia.org/wiki/Sourdough",
    "findings": [
      {
        "claim": "Sourdough is a stable culture of lactic acid bacteria and yeast: yeasts and some bacteria leaven dough, while lactic acid bacteria acidify it and contribute sour flavor.",
        "verdict": "supported",
        "evidence": "A 2022 review describes sourdough as flour and water fermented by lactic acid bacteria and yeasts, with acidification mainly by bacteria and leavening by yeasts and heterofermentative bacteria. This supports the page’s core description of the organisms’ roles.",
        "sources": [
          {
            "title": "Role of lactic acid bacteria and yeasts in sourdough fermentation during breadmaking",
            "url": "https://www.frontiersin.org/journals/microbiology/articles/10.3389/fmicb.2022.969460/full"
          }
        ]
      },
      {
        "claim": "Sourdough bread has a relatively low glycemic index compared with other types of bread.",
        "verdict": "disputed",
        "evidence": "A 2023 critical review reports that a meta-analysis found no convincing evidence that sourdough itself lowers bread GI or improves glucose homeostasis. A 2022 systematic review of 25 clinical trials likewise found no clear consensus, though some specific strains and fermentation conditions improved glycemic-response measures. The broad comparison on the page is …
```

</details>

- **Waits for approval:** `save_findings`
- `save_findings` (MCP server, approved by the user) {"page_title":"Sourdough","page_url":"https://en.wikipedia.org/wiki/Sourdough","findings":[{"claim":"Sourdough is a stable culture of lactic acid bacteria and yeast: yeasts and some bacteria leaven do…
  → ok: {"saved":[{"id":"F-1","claim":"Sourdough is a stable culture of lactic acid bacteria and yeast: yeasts and some bacteria leaven dough, while lactic acid bacteria acidify it and contribute sour flavor."},{"id":"F-2","claim":"Sourdough bread has a relatively low glycemic index compared with other type…

**Step 7 · model** (2.8 s)

<details><summary>Request: 11 tools + 1 message(s) · continues from resp_0eeb6d9… · 15290 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "saved": [
        {
          "id": "F-1",
          "claim": "Sourdough is a stable culture of lactic acid bacteria and yeast: yeasts and some bacteria leaven dough, while lactic acid bacteria acidify it and contribute sour flavor."
        },
        {
          "id": "F-2",
          "claim": "Sourdough bread has a relatively low glycemic index compared with other types of bread."
        },
        {
          "id": "F-3",
          "claim": "Sourdough fermentation hydrolyzes phytates and thereby improves absorption of some minerals and vitamins."
        }
      ],
      "already_saved": []
    }
  }
}
```

</details>


<details><summary>Response · 35 tokens out</summary>

```json
{
  "type": "call",
  "name": "show_dashboard",
  "content": {
    "title": "Sourdough claim check",
    "page_url": "https://en.wikipedia.org/wiki/Sourdough"
  }
}
```

</details>

- `show_dashboard` (MCP server) {"title":"Sourdough claim check","page_url":"https://en.wikipedia.org/wiki/Sourdough"}
  → ok: {"shown_to_user":true,"findings_shown":3}

**Step 8 · model** (4.4 s)

<details><summary>Request: 11 tools + 1 message(s) · continues from resp_0eeb6d9… · 15356 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "shown_to_user": true,
      "findings_shown": 3
    }
  }
}
```

</details>


<details><summary>Response · 425 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Sourdough claim check",
    "sections": [
      {
        "heading": "Results",
        "body": "I checked three claims and saved all three findings to your library; the dashboard is now open.\n- **Microbes and fermentation — Supported.** Research backs the page’s description: lactic acid bacteria acidify sourdough, while yeasts and some bacteria help leaven it.\n- **Low glycemic index — Disputed.** Reviews find no convincing general evidence that sourdough itself lowers bread’s glycemic index; results depend on the bread and fermentation conditions.\n- **Phytates and nutrient absorption — Unclear.** Sourdough can reduce phytates and improve nutrient bioaccessibility, but whether that reliably improves absorption in people is not established."
      },
      {
        "heading": "Context",
        "body": "The first claim is about fermentation biology; the other two are health-related claims, where laboratory findings do not always translate into proven human benefits."
      }
    ],
    "sources": [
      {
        "title": "Role of lactic acid bacteria and yeasts in sourdough fermentation during breadmaking",
        "url": "https://www.frontiersin.org/journals/microbiology/articles/10.3389/fmicb.2022.969460/full"
      },
      {
        "title": "Does sourdough bread provide clinically relevant health benefits?",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10399781/"
      },
      {
 …
```

</details>

- `give_answer` (extension) {"title":"Sourdough claim check","sections":[{"heading":"Results","body":"I checked three claims and saved all three findings to your library; the dashboard is now open.\n- **Microbes and fermentation…
  → ok: {"shown_to_user":true}

## Answer

### Sourdough claim check

**Results**

I checked three claims and saved all three findings to your library; the dashboard is now open.
- **Microbes and fermentation — Supported.** Research backs the page’s description: lactic acid bacteria acidify sourdough, while yeasts and some bacteria help leaven it.
- **Low glycemic index — Disputed.** Reviews find no convincing general evidence that sourdough itself lowers bread’s glycemic index; results depend on the bread and fermentation conditions.
- **Phytates and nutrient absorption — Unclear.** Sourdough can reduce phytates and improve nutrient bioaccessibility, but whether that reliably improves absorption in people is not established.

**Context**

The first claim is about fermentation biology; the other two are health-related claims, where laboratory findings do not always translate into proven human benefits.

Sources:
- [Role of lactic acid bacteria and yeasts in sourdough fermentation during breadmaking](https://www.frontiersin.org/journals/microbiology/articles/10.3389/fmicb.2022.969460/full)
- [Does sourdough bread provide clinically relevant health benefits?](https://pmc.ncbi.nlm.nih.gov/articles/PMC10399781/)
- [Nutritional benefits of sourdoughs: A systematic review](https://pmc.ncbi.nlm.nih.gov/articles/PMC10103004/)

Follow-ups:
- Which sourdough health claims have the strongest human evidence?
- Why does sourdough sometimes produce a lower glucose response?
- How do fermentation time and flour type affect phytate breakdown?

