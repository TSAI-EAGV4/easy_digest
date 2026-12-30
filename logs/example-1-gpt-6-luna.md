# gpt-6-luna · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 35.9 s · model cost: $0.0038
- Tools used: search_page, web_search, list_page_links, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (2.2 s)

<details><summary>Request: system prompt + 11 tools + 1 message(s) · 2414 tokens read</summary>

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


<details><summary>Response · 28 tokens out</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "lactic acid bacteria yeast ratio",
    "max_results": 4
  }
}
```

</details>

- `search_page` (extension) {"query":"lactic acid bacteria yeast ratio","max_results":4}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…

**Step 2 · model** (3.3 s)

<details><summary>Request: 11 tools + 1 message(s) · continues from resp_0c06946… · 2869 tokens read</summary>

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


<details><summary>Response · 162 tokens out</summary>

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
  "name": "web_search",
  "content": {
    "query": "sourdough starter lactic acid bacteria yeast ratio recent research 2023 2024"
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough microbiome ratio lactic acid bacteria yeast cells ratio study 2024"
  }
}
{
  "type": "call",
  "name": "list_page_links",
  "content": {
    "filter": "reference"
  }
}
```

</details>

- `search_page` (extension) {"query":"bacteria yeast ratio 100","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…
- `web_search` (MCP server) {"query":"sourdough starter lactic acid bacteria yeast ratio recent research 2023 2024"}
  → ok: {"query":"sourdough starter lactic acid bacteria yeast ratio recent research 2023 2024","results":[{"title":"Optimizing Lactic Acid Bacteria Proportions in Sourdough to Enhance Antifungal Activity and Quality of Partially and Fully Baked Bread","url":"https://www.mdpi.com/2304-8158/13/15/2318","publ…
- `web_search` (MCP server) {"query":"sourdough microbiome ratio lactic acid bacteria yeast cells ratio study 2024"}
  → ok: {"query":"sourdough microbiome ratio lactic acid bacteria yeast cells ratio study 2024","results":[{"title":"Fermentation Performance of Carob Flour, Proso Millet Flour and Bran for Gluten-Free Flat-Bread","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC11545008/","published":"2024-10-29","extract":…
- `list_page_links` (extension) {"filter":"reference"}
  → ok: {"total":1,"links":[{"text":"Oxford Reference Online","url":"https://en.wikipedia.org/wiki/Oxford_Reference_Online"}]}

**Step 3 · model** (3.1 s)

<details><summary>Request: 11 tools + 4 message(s) · continues from resp_0c06946… · 5932 tokens read</summary>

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
      "query": "sourdough starter lactic acid bacteria yeast ratio recent research 2023 2024",
      "results": [
        {
          "title": "Optimizing Lactic Acid Bacteria Proportions in Sourdough to Enhance Antifungal Activity and Quality of Partially and Fully Baked Bread",
          "url": "https://www.mdpi.com/2304-8158/13/15/2318",
          "published": "2024-07-23",
          "extract": "Optimizing Lactic Acid Bacteria Proportions in Sourdough to Enhance Antifungal Activity and Quality of Partially and Fully Baked Bread 23 July 2024 19 Pages # Optimizing Lactic Acid Bacteria Proportions in Sourdough to Enhance Antifungal Activity and Quality of Partially and Fully Baked Bread Ricardo H. Hernández-Figueroa, Emma Mani-López, Nelly Ramírez-Corona and Aurelio López-Malo<sup> \\*</sup> Departamento de Ingeniería Química, Alimentos y Ambiental, Universidad de las Américas Puebla, San Andrés Cholula 72810, Mexico Author to whom correspondence should be addressed. Foods 2024, 13(15), 2318; https://doi.org/10.3390/foods13152318 This article belongs to the Special Issue Lactic Acid Bacteria and Their Metabolites: Industrial and Health Applications — 2nd Edition Academic Editor Xinping Lin Xinping Lin Publication History - Received: 24 June 2024 - Revised: 19 July 2024"
        },
        {
          "title": "Characterization of Lactic Acid Bacteria and Yeast from Grains as Starter Cultures for Gluten-Free So…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough microbiome ratio lactic acid bacteria yeast cells ratio study 2024",
      "results": [
        {
          "title": "Fermentation Performance of Carob Flour, Proso Millet Flour and Bran for Gluten-Free Flat-Bread",
          "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11545008/",
          "published": "2024-10-29",
          "extract": "# Fermentation Performance of Carob Flour, Proso Millet Flour and Bran for Gluten-Free Flat-Bread Foods. Published: 2024-10-29. 7 citations. ## Identifiers - DOI: https://doi.org/10.3390/foods13213458 - PMID: 39517242 - PMCID: PMC11545008 ## Abstract Sourdough fermentation is rarely used for gluten-free flatbread (GFFB), a product that is challenging to produce, especially when using high-fiber ingredients that bring nutritional benefits but lead to physical deterioration. The aim of this study was therefore to evaluate the fermentation performance of carob flour (CSPF), proso millet flour (PMF), and proso millet bran (PMB) individually and in combination with Limosilactobacillus fermentum and Kluyveromyces marxianus (LF + KM) and to compare the performance of LF + KM with a commercial starter (LIVENDO® LV1). A mixture design (n = 13) was used to evaluate the fermentation performanc"
        },
        {
          "title": "Microbial Ecology Dynamics during Rye and Wheat Sourdough Preparation | Applied and Environmental Microbiology",
          …
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "total": 1,
      "links": [
        {
          "text": "Oxford Reference Online",
          "url": "https://en.wikipedia.org/wiki/Oxford_Reference_Online"
        }
      ]
    }
  }
}
```

</details>


<details><summary>Response · 153 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough \"100:1\" lactic acid bacteria yeast ratio starter"
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough LAB yeast ratio 10:1 100:1 cells mature starter research review"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://www.mdpi.com/2304-8158/13/15/2318"
  }
}
```

</details>

- `web_search` (MCP server) {"query":"sourdough \"100:1\" lactic acid bacteria yeast ratio starter"}
  → ok: {"query":"sourdough \"100:1\" lactic acid bacteria yeast ratio starter","results":[{"title":"PeerJ A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research","url":"https://peerj.com/articles/11389/","published":"2021…
- `web_search` (MCP server) {"query":"sourdough LAB yeast ratio 10:1 100:1 cells mature starter research review"}
  → ok: {"query":"sourdough LAB yeast ratio 10:1 100:1 cells mature starter research review","results":[{"title":"Thirty years of knowledge on sourdough fermentation: A systematic review","url":"https://doi.org/10.1016/j.tifs.2020.12.008","published":"2020-12-16","extract":"# Thirty years of knowledge on so…
- `read_url` (MCP server) {"url":"https://www.mdpi.com/2304-8158/13/15/2318"}
  → ok: {"title":"Optimizing Lactic Acid Bacteria Proportions in Sourdough to Enhance Antifungal Activity and Quality of Partially and Fully Baked Bread","url":"https://www.mdpi.com/2304-8158/13/15/2318","text":"Optimizing Lactic Acid Bacteria Proportions in Sourdough to Enhance Antifungal Activity and Qual…

**Step 4 · model** (3.8 s)

<details><summary>Request: 11 tools + 3 message(s) · continues from resp_0c06946… · 9664 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough \"100:1\" lactic acid bacteria yeast ratio starter",
      "results": [
        {
          "title": "PeerJ A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research",
          "url": "https://peerj.com/articles/11389/",
          "published": "2021-05-10",
          "extract": "PeerJ A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research # A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research Martha D. Calvert​ (mdcalver@vt.edu)<sup>1, 2</sup>, Anne A. Madden<sup>2</sup>, Lauren M. Nichols<sup>2</sup>, Nick M. Haddad<sup>3</sup>, Jacob Lahne<sup>1</sup>, Robert R. Dunn<sup>2, 4</sup>, Erin A. McKenney<sup>2</sup> 1 Department of Food Science and Technology, Virginia Polytechnic Institute and State University (Virginia Tech), Blackburg, VA, United States of America 2 Department of Applied Ecology, North Carolina State University, Raleigh, NC, United States of America 3 Kellogg Biological Station and Department of Integrative Biology, Michigan State University, Hickory Corners, MI,"
        },
        {
          "title": "Isolation and Characterization of Lactic Acid Bacteria and Yeasts from Typical Bulgarian Sourdoughs",
          …
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough LAB yeast ratio 10:1 100:1 cells mature starter research review",
      "results": [
        {
          "title": "Thirty years of knowledge on sourdough fermentation: A systematic review",
          "url": "https://doi.org/10.1016/j.tifs.2020.12.008",
          "published": "2020-12-16",
          "extract": "# Thirty years of knowledge on sourdough fermentation: A systematic review Trends in Food Science & Technology. Published: 2020-12-16. Review. 458 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.tifs.2020.12.008 ## Abstract Sourdough is one of the oldest examples of natural starters, mostly used for making fermented baked goods as an alternative to baker's yeast and chemical leavening. Almost 30 years of research have accumulated showing its performance. Time is mature to elaborate collectively these data and to draw conclusions, which would represent milestones for scientists, industries and consumers. With the scope of highlighting its microbiological, biochemical, technological and nutritional potential, we used “sourdough” as the only keyword and the PRISMA flow diagram to retrieve, select and systematically review 1230 peer reviewed research articles from four databa"
        },
        {
          "title": "Type I Sourdough Preservation Strategies and the Contribution of Microbial Biological Resource Centers to Biodiversity Protection: A Narrative Review",
     …
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Optimizing Lactic Acid Bacteria Proportions in Sourdough to Enhance Antifungal Activity and Quality of Partially and Fully Baked Bread",
      "url": "https://www.mdpi.com/2304-8158/13/15/2318",
      "text": "Optimizing Lactic Acid Bacteria Proportions in Sourdough to Enhance Antifungal Activity and Quality of Partially and Fully Baked Bread\n\n23 July 2024\n\n19 Pages\n\n# Optimizing Lactic Acid Bacteria Proportions in Sourdough to Enhance Antifungal Activity and Quality of Partially and Fully Baked Bread\n\nRicardo H. Hernández-Figueroa, Emma Mani-López, Nelly Ramírez-Corona and Aurelio López-Malo<sup> \\*</sup>\n\nDepartamento de Ingeniería Química, Alimentos y Ambiental, Universidad de las Américas Puebla, San Andrés Cholula 72810, Mexico\n\nAuthor to whom correspondence should be addressed.\n\nFoods 2024, 13(15), 2318; https://doi.org/10.3390/foods13152318\n\nThis article belongs to the Special Issue Lactic Acid Bacteria and Their Metabolites: Industrial and Health Applications — 2nd Edition\n\nAcademic Editor\n\nXinping Lin\n\nXinping Lin\n\nPublication History\n\n- Received: 24 June 2024\n- Revised: 19 July 2024\n- Accepted: 22 July 2024\n- Published: 23 July 2024\n\n What do these dates mean? \n\nArticle Figures (6)\n\nArticle Figures (6)\n\n These concepts have been generated using an AI system. \n\n## Abstract\n\nThe organic acids produced by lactic acid bacteria (LAB) during the fer…
```

</details>


<details><summary>Response · 222 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://peerj.com/articles/11389/"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10034393/"
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "2024 sourdough starter microbial counts LAB yeast CFU ratio typical 100 yeast bacteria ratio research"
  }
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "yeast growth lactic acid bacteria temperature",
    "max_results": 2
  }
}
```

</details>

- `read_url` (MCP server) {"url":"https://peerj.com/articles/11389/"}
  → ok: {"title":"PeerJ A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research","url":"https://peerj.com/articles/11389/","text":"PeerJ A review of sourdough starters: ecology, practices, and sensory quality with applicati…
- `read_url` (MCP server) {"url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10034393/"}
  → ok: {"title":"Molecular identification of LAB and yeasts from traditional sourdoughs and their impacts on the sourdough bread quality characteristics","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10034393/","text":"# Molecular identification of LAB and yeasts from traditional sourdoughs and their imp…
- `web_search` (MCP server) {"query":"2024 sourdough starter microbial counts LAB yeast CFU ratio typical 100 yeast bacteria ratio research"}
  → ok: {"query":"2024 sourdough starter microbial counts LAB yeast CFU ratio typical 100 yeast bacteria ratio research","results":[{"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url":"https://doi.org/10.1016/j.fm.2024.104474","published":"2024-01-10"…
- `search_page` (extension) {"query":"yeast growth lactic acid bacteria temperature","max_results":2}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"A drier and cooler starter has less bacterial activity and more yeast growth, which results in the production of more acetic acid relative to lactic acid. Conversely, a wetter and warmer starter has more bacterial activity and less yeast growth, with …

**Step 5 · model** (3.6 s)

<details><summary>Request: 11 tools + 4 message(s) · continues from resp_0c06946… · 14227 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "PeerJ A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research",
      "url": "https://peerj.com/articles/11389/",
      "text": "PeerJ A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research\n\n# A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research\n\n Martha D. Calvert​ (mdcalver@vt.edu)<sup>1, 2</sup>, Anne A. Madden<sup>2</sup>, Lauren M. Nichols<sup>2</sup>, Nick M. Haddad<sup>3</sup>, Jacob Lahne<sup>1</sup>, Robert R. Dunn<sup>2, 4</sup>, Erin A. McKenney<sup>2</sup> \n\n 1 Department of Food Science and Technology, Virginia Polytechnic Institute and State University (Virginia Tech), Blackburg, VA, United States of America \n\n 2 Department of Applied Ecology, North Carolina State University, Raleigh, NC, United States of America \n\n 3 Kellogg Biological Station and Department of Integrative Biology, Michigan State University, Hickory Corners, MI, United States of America \n\n 4 Center for Evolutionary Hologenomics, University of Copenhagen, Copenhagen, Denmark \n\nPublished\n: 2021-05-10\n\nAccepted\n: 2021-04-12\n\nReceived\n: 2020-12-07\n\nAcademic Editor\n: Maria Carmen Collado\n\n© 2021 Calvert et al.\n\nThis is an open access ar…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Molecular identification of LAB and yeasts from traditional sourdoughs and their impacts on the sourdough bread quality characteristics",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10034393/",
      "text": "# Molecular identification of LAB and yeasts from traditional sourdoughs and their impacts on the sourdough bread quality characteristics\n\nPMC10034393. Current Research in Food Science, 6:100479. Published 2023-03-15.\n\n## Authors\n\nAyse Sevgili, Canan Can, Derya Isler Ceyhan, Osman Erkmen\n\n## Details\n\n- DOI: https://doi.org/10.1016/j.crfs.2023.100479\n- PMID: 36969566 (https://pubmed.ncbi.nlm.nih.gov/36969566/)\n- PMCID: PMC10034393\n- License: https://creativecommons.org/licenses/by-nc-nd/4.0/\n\n---\n\n## Abstract\n\nIn this research, the LAB and yeast isolations and identifications of homemade traditional sourdoughs were investigated. Both LAB and yeasts were identified by the PCR method and used in the production of sourdough bread (SDB). Twelve types of SDB were produced from combinations of isolated LAB and yeasts. Eleven LAB and yests were identified from 36 sourdoughs. The most frequently isolated LAB species were Lactobacillus brevis (45.0%), Pediococcus acidilactici (20.0%) and Lactobacillus plantarum (18.3%) while other LAB species were isolated by only 1.7–3.5%. On the other hand, 27.5% of the isolates were Saccharomyces cerevisiae, which was followed by Pic…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "2024 sourdough starter microbial counts LAB yeast CFU ratio typical 100 yeast bacteria ratio research",
      "results": [
        {
          "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
          "url": "https://doi.org/10.1016/j.fm.2024.104474",
          "published": "2024-01-10",
          "extract": "# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia Food Microbiology. Published: 2024-01-10. 19 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.fm.2024.104474 - PMID: 38431320 ## Abstract This work describes the characterization of an artisanal sourdough set of bakeries located in the city of Valencia. Culture-dependent and –independent analyses detected Fructilactobacillus sanfranciscensis, Saccharomyces cerevisiae and Kazachstania humilis as dominant species. Nevertheless, specific technological parameters, including backslopping temperature, dough yield, or the addition of salt affected microbial counting, LAB/Yeast ratio, and gassing performance, favouring the appearance of several species of Lactobacillus sp., Limosilactobacillus pontis or Torulaspora delbrueckii as additional players. Sourdough leavening activity was affect"
        },
        {
          "title": "Genomics and synthetic community experiments uncover the key metabolic roles of acetic acid bacteria in sourdoug…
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
          "passage": "Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fermentation process produces lactic acid, which gives the bread its distinctive sour taste and improves its keeping qualities.[1][2]",
          "where": "about 4% into the page"
        }
      ]
    }
  }
}
```

</details>


<details><summary>Response · 230 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "ratio LAB yeasts sourdough",
    "max_results": 5
  }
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
  "name": "web_search",
  "content": {
    "query": "\"LAB/Yeast ratio\" sourdough 2024 Valencia results"
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "sourdough typical ratio bacteria to yeast 100 bacteria yeast scientific review"
  }
}
```

</details>

- `search_page` (extension) {"query":"ratio LAB yeasts sourdough","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"The ratio of fermented starter to fresh flour and water is critical in the development and maintenance of a starter. This ratio is called the refreshment ratio.[32][33] Higher refreshment ratios are associated with greater microbial stability in the s…
- `read_url` (MCP server) {"url":"https://pubmed.ncbi.nlm.nih.gov/26439422/"}
  → ok: {"title":"Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs","url":"https://pubmed.ncbi.nlm.nih.gov/26439422/","text":"Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs - PubMed\n\nSearch: Search\n\nAdvanced\n\nSave Email\n\nSend …
- `web_search` (MCP server) {"query":"\"LAB/Yeast ratio\" sourdough 2024 Valencia results"}
  → ok: {"query":"\"LAB/Yeast ratio\" sourdough 2024 Valencia results","results":[{"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url":"https://doi.org/10.1016/j.fm.2024.104474","published":"2024-01-10","extract":"# Bioprospecting of sourdough microbia…
- `web_search` (MCP server) {"query":"sourdough typical ratio bacteria to yeast 100 bacteria yeast scientific review"}
  → ok: {"query":"sourdough typical ratio bacteria to yeast 100 bacteria yeast scientific review","results":[{"title":"Thirty years of knowledge on sourdough fermentation: A systematic review","url":"https://doi.org/10.1016/j.tifs.2020.12.008","published":"2020-12-16","extract":"# Thirty years of knowledge …

**Step 6 · model** (3.7 s)

<details><summary>Request: 11 tools + 4 message(s) · continues from resp_0c06946… · 19144 tokens read</summary>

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
          "passage": "A Belgian study of wheat and spelt doughs refreshed once every 24 hours and fermented at 30 °C (86 °F) in a laboratory environment provides insight into the three-phase evolution of first-generation-to-stable sourdough ecosystems. In the first two days of refreshment, atypical genera Enterococcus and Lactococcus bacteria highlighted the doughs. During days 2–5, sourdough-specific bacteria belonging to the genera Lactobacillus, Pediococcus, and Weissella outcompete earlier strains.",
          "where": "about 36% into the page"
        },
        {
          "passage": "In English-speaking countries, where wheat-based breads predominate, sourdough is no longer th…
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
      "query": "\"LAB/Yeast ratio\" sourdough 2024 Valencia results",
      "results": [
        {
          "title": "Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia",
          "url": "https://doi.org/10.1016/j.fm.2024.104474",
          "published": "2024-01-10",
          "extract": "# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia Food Microbiology. Published: 2024-01-10. 19 citations. ## Identifiers - DOI: https://doi.org/10.1016/j.fm.2024.104474 - PMID: 38431320 ## Abstract This work describes the characterization of an artisanal sourdough set of bakeries located in the city of Valencia. Culture-dependent and –independent analyses detected Fructilactobacillus sanfranciscensis, Saccharomyces cerevisiae and Kazachstania humilis as dominant species. Nevertheless, specific technological parameters, including backslopping temperature, dough yield, or the addition of salt affected microbial counting, LAB/Yeast ratio, and gassing performance, favouring the appearance of several species of Lactobacillus sp., Limosilactobacillus pontis or Torulaspora delbrueckii as additional players. Sourdough leavening activity was affect"
        },
        {
          "title": "Quantitative Assessment of Volatile Profile and Sensory Perception of Artisan Bread Made in the City of Valencia",
          "url": "https://pmc.ncbi.nlm.nih.gov/…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "sourdough typical ratio bacteria to yeast 100 bacteria yeast scientific review",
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
          "published": "2021-06-23"…
```

</details>


<details><summary>Response · 211 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "\"100 bacteria\" yeast sourdough ratio LAB yeast starter scientific sourdough 100:1",
    "num_results": 5
  }
}
```

</details>

- `web_search` (MCP server) {"query":"\"100 bacteria\" yeast sourdough ratio LAB yeast starter scientific sourdough 100:1","num_results":5}
  → ok: {"query":"\"100 bacteria\" yeast sourdough ratio LAB yeast starter scientific sourdough 100:1","results":[{"title":"A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research","url":"https://pmc.ncbi.nlm.nih.gov/articl…

**Step 7 · model** (6.8 s)

<details><summary>Request: 11 tools + 1 message(s) · continues from resp_0c06946… · 20701 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "\"100 bacteria\" yeast sourdough ratio LAB yeast starter scientific sourdough 100:1",
      "results": [
        {
          "title": "A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research",
          "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8117929/",
          "published": "2021-05-10",
          "extract": "# A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research PeerJ. Published: 2021-05-10. 154 citations. ## Identifiers - DOI: https://doi.org/10.7717/peerj.11389 - PMID: 34026358 - PMCID: PMC8117929 ## Abstract The practice of sourdough bread-making is an ancient science that involves the development, maintenance, and use of a diverse and complex starter culture. The sourdough starter culture comes in many different forms and is used in bread-making at both artisanal and commercial scales, in countries all over the world. While there is ample scientific research related to sourdough, there is no standardized approach to using sourdough starters in science or the bread industry; and there are few recommendations on future directions for sourdough research. Our review highlights what is currently known"
        },
        {
          "title": "Thirty years of knowledge on sourdough fermentation: A systematic review…
```

</details>


<details><summary>Response · 818 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Bacteria-to-yeast ratio",
    "sections": [
      {
        "heading": "Usual ratio",
        "body": "There isn’t a universal set ratio. As a rough shorthand, LAB often outnumber yeasts by tens to hundreds to one, but real starters vary widely: one study of 16 traditional French sourdoughs measured ratios from **10:1 up to 10,000:1**. So “about 100:1” can be a ballpark, not a rule."
      },
      {
        "heading": "Recent research",
        "body": "Yes. A 2024 study of artisan sourdoughs in Valencia found that conditions such as refreshment temperature, dough consistency, and salt affected the LAB-to-yeast ratio and gassing. The page also notes that warmer, wetter starters tend to favor bacterial activity, while cooler, drier ones tend to favor yeast growth."
      },
      {
        "heading": "What that means",
        "body": "The balance depends on the starter and how it’s maintained; the ratio isn’t something every baker needs to tune to one target. A separate 2024 study optimized mixtures of different LAB species for antifungal activity and bread quality, showing current research also examines which bacteria are present—not just how many bacteria there are relative to yeast."
      }
    ],
    "sources": [
      {
        "title": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs",
        "url": "https://pubmed.ncbi.nlm.nih.gov/26439422/"
      },
      …
```

</details>

- `give_answer` (extension) {"title":"Bacteria-to-yeast ratio","sections":[{"heading":"Usual ratio","body":"There isn’t a universal set ratio. As a rough shorthand, LAB often outnumber yeasts by tens to hundreds to one, but real…
  → ok: {"shown_to_user":true}

## Answer

### Bacteria-to-yeast ratio

**Usual ratio**

There isn’t a universal set ratio. As a rough shorthand, LAB often outnumber yeasts by tens to hundreds to one, but real starters vary widely: one study of 16 traditional French sourdoughs measured ratios from **10:1 up to 10,000:1**. So “about 100:1” can be a ballpark, not a rule.

**Recent research**

Yes. A 2024 study of artisan sourdoughs in Valencia found that conditions such as refreshment temperature, dough consistency, and salt affected the LAB-to-yeast ratio and gassing. The page also notes that warmer, wetter starters tend to favor bacterial activity, while cooler, drier ones tend to favor yeast growth.

**What that means**

The balance depends on the starter and how it’s maintained; the ratio isn’t something every baker needs to tune to one target. A separate 2024 study optimized mixtures of different LAB species for antifungal activity and bread quality, showing current research also examines which bacteria are present—not just how many bacteria there are relative to yeast.

Sources:
- [Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs](https://pubmed.ncbi.nlm.nih.gov/26439422/)
- [Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia](https://doi.org/10.1016/j.fm.2024.104474)
- [Optimizing Lactic Acid Bacteria Proportions in Sourdough to Enhance Antifungal Activity and Quality of Partially and Fully Baked Bread](https://www.mdpi.com/2304-8158/13/15/2318)

Follow-ups:
- How do feeding temperature and hydration shift the balance?
- What microbial counts do scientists measure in a mature starter?
- What did the 2024 Valencia study find about gassing and bread performance?

