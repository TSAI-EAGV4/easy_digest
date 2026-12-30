# claude-haiku-5-5 · en.wikipedia.org

- Tab: Ask
- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 14.5 s · model cost: $0.0017
- Tools used: search_page, web_search, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (6.1 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s) · 2618 tokens read</summary>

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


<details><summary>Response · 176 tokens out</summary>

```json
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
    "query": "sourdough starter lactic acid bacteria to yeast ratio study recent research",
    "num_results": 5
  }
}
```

</details>

- `search_page` (extension) {"query":"lactic acid bacteria yeast ratio","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…
- `web_search` (extension) {"query":"sourdough starter lactic acid bacteria to yeast ratio study recent research","num_results":5}
  → ok: {"query":"sourdough starter lactic acid bacteria to yeast ratio study recent research","results":[{"title":"Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium | Applied and Environmental Microbiology","url":"https://journals.asm.org/do…

**Step 2 · model** (7.4 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXxD… · 6342 tokens read</summary>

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
      "query": "sourdough starter lactic acid bacteria to yeast ratio study recent research",
      "results": [
        {
          "title": "Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium | Applied and Environmental Microbiology",
          "url": "https://journals.asm.org/doi/10.1128/aem.01030-26",
          "published": "2026-09-17",
          "extract": "Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium | Applied and Environmental Microbiology Open access Food Microbiology Research Article 17 September 2026 # Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium Authors: Anna Elizabeth Wittwer https://orcid.org/0000-0003-1212-8282, Diego Segond, Thèrése Marlin, Céline Serre, Amanda Li, Delphine Sicard, Kate Howell https://orcid.org/0000-0001-6498-0472 khowell@unimelb.edu.au Authors Info & Affiliations ## ABSTRACT Sourdough starters contain simple microbial communities, typically consisting of a few bacterial species and one or two yeast species. The yeast Maudiozyma humilis and the lactic acid bacterium Fructilactobacillus sanfranciscensis often co-occur in sourdough starters and have been presumed to exist"
        },
        {
          "title": "",
          "url": "https://iris.unina.it/fragment/handle/11588…
```

</details>


<details><summary>Response · 1666 tokens out</summary>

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
        "body": "The page gives no usual numeric ratio. It describes a stable culture of lactic acid bacteria and yeast in flour and water, with the bacteria making lactic acid (sourness) and the yeast making CO2 (rise). I found no widely accepted bacteria-to-yeast ratio in my searches, so treat any single number with caution."
      },
      {
        "heading": "What the page says",
        "body": "- Starters are mostly lactic acid bacteria (often Lactobacillus or Fructilactobacillus species) plus yeasts.\n- The balance shifts with conditions: a drier, cooler starter has less bacterial activity and more yeast growth, giving more acetic acid relative to lactic acid. A wetter, warmer starter favors bacteria and more lactic acid.\n- The bacteria metabolize sugars the yeast can't, and the yeast uses by-products of lactic fermentation."
      },
      {
        "heading": "Recent research",
        "body": "- A 2026 study in Applied and Environmental Microbiology (Wittwer et al., Fructilactobacillus sanfranciscensis impairs the yeast Maudiozyma humilis in synthetic wheat sourdough) examines how the bacterium and yeast that often co-occur affect each other. Its listed date is 17 Sept 2026, and I only saw the abstract, so I can't confirm its findings on ratios.\n- A 2020 review article (Microorgan…
```

</details>

- `give_answer` (extension) {"title":"Lactic acid bacteria to yeast ratio in sourdough","sections":[{"heading":"Short answer","body":"The page gives no usual numeric ratio. It describes a stable culture of lactic acid bacteria a…
  → ok: {"shown_to_user":true}

## Answer

### Lactic acid bacteria to yeast ratio in sourdough

**Short answer**

The page gives no usual numeric ratio. It describes a stable culture of lactic acid bacteria and yeast in flour and water, with the bacteria making lactic acid (sourness) and the yeast making CO2 (rise). I found no widely accepted bacteria-to-yeast ratio in my searches, so treat any single number with caution.

**What the page says**

- Starters are mostly lactic acid bacteria (often Lactobacillus or Fructilactobacillus species) plus yeasts.
- The balance shifts with conditions: a drier, cooler starter has less bacterial activity and more yeast growth, giving more acetic acid relative to lactic acid. A wetter, warmer starter favors bacteria and more lactic acid.
- The bacteria metabolize sugars the yeast can't, and the yeast uses by-products of lactic fermentation.

**Recent research**

- A 2026 study in Applied and Environmental Microbiology (Wittwer et al., Fructilactobacillus sanfranciscensis impairs the yeast Maudiozyma humilis in synthetic wheat sourdough) examines how the bacterium and yeast that often co-occur affect each other. Its listed date is 17 Sept 2026, and I only saw the abstract, so I can't confirm its findings on ratios.
- A 2020 review article (Microorganisms, PMC7074792) on Kazachstania humilis and lactic acid bacteria in sourdough says their interactions shape the community and the final bread, but its abstract does not give a fixed ratio.
- A 2021 Applied Sciences paper made breads from sourdoughs at different bacteria/yeast ratios, including 1.5. That is one experimental setting, not a standard. It found lactic acid was highest in the bread made with that ratio.
- A 2011 Korean study varied probiotic-to-baker's-yeast ratios (g/g) in starters. It used commercial probiotics, not a typical sourdough.

These studies show that the ratio is a variable researchers set or measure, not a fixed rule. The page's own point, that the balance depends on hydration and temperature, is consistent with them.

Sources:
- [Sourdough - Wikipedia](https://en.wikipedia.org/wiki/Sourdough)
- [Lactic acid bacterium F. sanfranciscensis impairs fitness of yeast M. humilis in a synthetic wheat sourdough medium (Applied and Environmental Microbiology)](https://journals.asm.org/doi/10.1128/aem.01030-26)
- [Interactions between Kazachstania humilis Yeast Species and Lactic Acid Bacteria in Sourdough](https://pmc.ncbi.nlm.nih.gov/articles/PMC7074792/)
- [Sourdough and Bread Properties Utilizing Different Ratios of Probiotics and Yeast as Starters](https://doi.org/10.9721/kjfst.2011.43.1.045)
- [Fermentation quotient study on sourdough bread (Applied Sciences, 2021)](https://iris.unina.it/fragment/handle/11588/835214)

Follow-ups:
- How does hydration and temperature change the lactic acid to acetic acid balance in a starter?
- What are the main yeast and bacteria species that usually make up a sourdough starter?
- Can you explain the findings of the 2026 Wittwer et al. study on sourdough yeast and bacteria?

