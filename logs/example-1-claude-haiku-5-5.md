# claude-haiku-5-5 · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 16.0 s · model cost: $0.0020
- Tools used: search_page, web_search, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (9.3 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 6247 tokens read</summary>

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


<details><summary>Response · 184 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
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
    "query": "sourdough starter lactic acid bacteria to yeast ratio study",
    "num_results": 4
  }
}
```

</details>

- `search_page` (extension) {"query":"lactic acid bacteria yeast ratio","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…
- `web_search` (MCP server) {"query":"sourdough starter lactic acid bacteria to yeast ratio study","num_results":4}
  → ok: {"query":"sourdough starter lactic acid bacteria to yeast ratio study","results":[{"title":"Microbial Ecology of Greek Wheat Sourdoughs, Identified by a Culture-Dependent and a Culture-Independent Approach","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC7694216/","published":"2020-11-04","extract":…

**Step 2 · model** (5.8 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXo6… · 9241 tokens read</summary>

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
      "query": "sourdough starter lactic acid bacteria to yeast ratio study",
      "results": [
        {
          "title": "Microbial Ecology of Greek Wheat Sourdoughs, Identified by a Culture-Dependent and a Culture-Independent Approach",
          "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7694216/",
          "published": "2020-11-04",
          "extract": "# Microbial Ecology of Greek Wheat Sourdoughs, Identified by a Culture-Dependent and a Culture-Independent Approach Foods. Published: 2020-11-04. 48 citations. ## Identifiers - DOI: https://doi.org/10.3390/foods9111603 - PMID: 33158141 - PMCID: PMC7694216 ## Abstract The aim of the present study was to assess the microecosystem of 13 homemade spontaneously fermented wheat sourdoughs from different regions of Greece, through the combined use of culture-dependent (classical approach; clustering by Random Amplified Polymorphic DNA-Polymerase Chain Reaction (RAPD-PCR) and identification by PCR species-specific for Lactiplantibacillus plantarum, and sequencing of the 16S-rRNA and 26S-rRNA gene, for Lactic Acid Bacteria (LAB) and yeasts, respectively) and independent approaches [DNA- and RNA-based PCR-Denaturing Gradient Gel Electrophoresis (DGGE)]. The pH and Total Titratable Acidity (TT"
        },
        {
          "title": "Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs",
          "url": "https://pubmed.ncb…
```

</details>


<details><summary>Response · 1402 tokens out</summary>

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
        "body": "The Wikipedia page gives no ratio. It says a starter is a stable culture of lactic acid bacteria and yeast in flour and water, but it does not give numbers. Published studies report a wide range, and the balance shifts with conditions. In one study of 16 traditional French sourdoughs, the ratio of lactic acid bacteria to yeasts ranged from 10,000:1 to 10:1."
      },
      {
        "heading": "What the page says",
        "body": "- Yeast produces carbon dioxide, which leavens the dough.\n- Lactic acid bacteria produce lactic acid, which gives sourness. They metabolize sugars the yeast cannot, and the yeast uses by-products of that fermentation.\n- A drier, cooler starter has less bacterial activity and more yeast growth. A wetter, warmer one has more bacteria and less yeast, with more lactic acid relative to acetic acid."
      },
      {
        "heading": "Recent research",
        "body": "- **French traditional sourdoughs** (PubMed, 16 samples): median lactic acid bacteria count was 9.2 log CFU/g, and the LAB-to-yeast ratio ranged from 10,000:1 to 10:1. The dominant species was Lactobacillus sanfranciscensis.\n- **Rye and wheat sourdoughs** (Ercolini et al., Applied and Environmental Microbiology, 2013): the study tracked the LAB-to-yeast ratio along with acidification a…
```

</details>

- `give_answer` (extension) {"title":"Lactic acid bacteria to yeast ratio in sourdough","sections":[{"heading":"Short answer","body":"The Wikipedia page gives no ratio. It says a starter is a stable culture of lactic acid bacter…
  → ok: {"shown_to_user":true}

## Answer

### Lactic acid bacteria to yeast ratio in sourdough

**Short answer**

The Wikipedia page gives no ratio. It says a starter is a stable culture of lactic acid bacteria and yeast in flour and water, but it does not give numbers. Published studies report a wide range, and the balance shifts with conditions. In one study of 16 traditional French sourdoughs, the ratio of lactic acid bacteria to yeasts ranged from 10,000:1 to 10:1.

**What the page says**

- Yeast produces carbon dioxide, which leavens the dough.
- Lactic acid bacteria produce lactic acid, which gives sourness. They metabolize sugars the yeast cannot, and the yeast uses by-products of that fermentation.
- A drier, cooler starter has less bacterial activity and more yeast growth. A wetter, warmer one has more bacteria and less yeast, with more lactic acid relative to acetic acid.

**Recent research**

- **French traditional sourdoughs** (PubMed, 16 samples): median lactic acid bacteria count was 9.2 log CFU/g, and the LAB-to-yeast ratio ranged from 10,000:1 to 10:1. The dominant species was Lactobacillus sanfranciscensis.
- **Rye and wheat sourdoughs** (Ercolini et al., Applied and Environmental Microbiology, 2013): the study tracked the LAB-to-yeast ratio along with acidification and bacterial ecology during preparation. I could only read the abstract's opening, so I can't give its figures.
- **Greek wheat sourdoughs** (Foods, 2020) and **diverse sourdoughs from different origins** (Frontiers in Microbiology, 2020): these surveys characterize the microbial communities. I did not read their ratio figures.

The main point from these studies is that there is no single usual ratio. It depends on flour, water, temperature and how often the starter is refreshed.

Sources:
- [Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs](https://pubmed.ncbi.nlm.nih.gov/26439422/)
- [Microbial Ecology Dynamics during Rye and Wheat Sourdough Preparation](https://journals.asm.org/doi/epub/10.1128/aem.02955-13)
- [Microbial Ecology of Greek Wheat Sourdoughs, Identified by a Culture-Dependent and a Culture-Independent Approach](https://pmc.ncbi.nlm.nih.gov/articles/PMC7694216/)
- [Diverse Microbial Composition of Sourdoughs From Different Origins](https://pmc.ncbi.nlm.nih.gov/articles/PMC7374928/)

Follow-ups:
- What does the Ercolini 2013 study find about the LAB-to-yeast ratio during preparation?
- How do temperature and feeding schedule change the bacteria-to-yeast balance in a starter?
- Why do sourdough yeasts produce less gas than baker's yeast?

