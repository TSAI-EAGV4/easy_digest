# gpt-6-luna · en.wikipedia.org

- Page: https://en.wikipedia.org/wiki/Sourdough
- Selected text: "lactic acid bacteria"
- Question: What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?
- Time: 17.4 s · model cost: $0.0024
- Tools used: search_page, web_search, read_url, highlight_on_page, give_answer

## Reasoning chain

**Step 1 · model** (0.9 s)
- `search_page` {"query":"ratio lactic acid bacteria yeast starter ratio","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…

**Step 2 · model** (1.1 s)
- `search_page` {"query":"100 bacteria yeast ratio numbers abundance","max_results":5}
  → ok: {"page_title":"Sourdough","matches":[{"passage":"Sourdough is a leavening agent containing naturally occurring yeast and lactobacillus bacteria. The term is used to describe bread baked with sourdough, while the sourdough itself is referred to as a starter. In addition to leavening the bread, the fe…
- `web_search` {"query":"sourdough starter lactic acid bacteria yeast ratio typical 2023 2024 research abundance ratio","num_results":5}
  → ok: {"query":"sourdough starter lactic acid bacteria yeast ratio typical 2023 2024 research abundance ratio","results":[{"title":"Microbial ecology and metabolite dynamics of backslopped triticale sourdough productions and the impact of scale","url":"https://doi.org/10.1016/j.ijfoodmicro.2023.110445","p…

**Step 3 · model** (1.0 s)
- `web_search` {"query":"sourdough lactic acid bacteria yeast cell count ratio 100:1 typical scientific review LAB yeast ratio","num_results":5}
  → ok: {"query":"sourdough lactic acid bacteria yeast cell count ratio 100:1 typical scientific review LAB yeast ratio","results":[{"title":"Thirty years of knowledge on sourdough fermentation: A systematic review","url":"https://doi.org/10.1016/j.tifs.2020.12.008","published":"2020-12-16","extract":"# Thi…

**Step 4 · model** (1.5 s)
- `read_url` {"url":"https://pubmed.ncbi.nlm.nih.gov/26439422/"}
  → ok: {"title":"Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs","url":"https://pubmed.ncbi.nlm.nih.gov/26439422/","text":"Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs - PubMed\n\nSearch: Search\n\nAdvanced\n\nSave Email\n\nSend …
- `read_url` {"url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10559884/"}
  → ok: {"title":"Sourdough starters exhibit similar succession patterns but develop flour-specific climax communities","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10559884/","text":"# Sourdough starters exhibit similar succession patterns but develop flour-specific climax communities\n\nPMC10559884. Pe…
- `web_search` {"query":"\"LAB/Yeast ratio\" sourdough typical 100 2024 starter","num_results":4}
  → ok: {"query":"\"LAB/Yeast ratio\" sourdough typical 100 2024 starter","results":[{"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url":"https://doi.org/10.1016/j.fm.2024.104474","published":"2024-01-10","extract":"# Bioprospecting of sourdough micro…

**Step 5 · model** (2.2 s)
- `web_search` {"query":"sourdough \"100:1\" lactic acid bacteria yeast ratio study sourdough starter","num_results":4}
  → ok: {"query":"sourdough \"100:1\" lactic acid bacteria yeast ratio study sourdough starter","results":[{"title":"A review of sourdough starters: ecology, practices, and sensory quality with applications for baking and recommendations for future research","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC8…

**Step 6 · model** (1.3 s)
- `read_url` {"url":"https://doi.org/10.1016/j.fm.2024.104474"}
  → ok: {"title":"Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia","url":"https://doi.org/10.1016/j.fm.2024.104474","text":"# Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia\n\nFood Microbiology. Published: 2024-01-10. 1…

**Step 7 · model** (1.3 s)
- `highlight_on_page` {"quote":"Sourdough is a stable culture of lactic acid bacteria and yeast"}
  → ok: {"highlighted":true}

**Step 8 · model** (3.3 s)
- `give_answer` {"title":"LAB-to-yeast ratio","sections":[{"heading":"Usual ratio","body":"A commonly reported sourdough range is **10:1 to 100:1 lactic acid bacteria (LAB) per yeast**. It isn’t a fixed rule: one stu…
  → ok: {"shown_to_user":true}

## Answer

### LAB-to-yeast ratio

**Usual ratio**

A commonly reported sourdough range is **10:1 to 100:1 lactic acid bacteria (LAB) per yeast**. It isn’t a fixed rule: one study of 16 French sourdoughs found ratios spanning **10:1 to 10,000:1**, depending on the starter and how it was maintained.

**Recent research**

Yes. A 2024 study of artisan sourdoughs in Valencia found that conditions such as refreshment temperature, dough consistency, and salt affected LAB-to-yeast ratios and gas production. A 2023 study tracking 40 starters also found that communities change as starters mature, with flour influencing which bacteria dominate. The Wikipedia page describes the bacteria-and-yeast partnership, but doesn’t give a numeric ratio.

Sources:
- [Bioprospecting of sourdough microbial species from artisan bakeries in the city of Valencia](https://doi.org/10.1016/j.fm.2024.104474)
- [Lactic acid bacterium and yeast microbiotas of sixteen French traditional sourdoughs](https://pubmed.ncbi.nlm.nih.gov/26439422/)
- [Sourdough starters exhibit similar succession patterns but develop flour-specific climax communities](https://pmc.ncbi.nlm.nih.gov/articles/PMC10559884/)

