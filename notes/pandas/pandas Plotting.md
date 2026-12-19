---
type: howto
status: draft
sources: ["[[src 2026-11-29 pandas docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [df.plot, pandas charts, plot.bar, plot.hist]
tags: [pandas, python, data-analysis, plotting]
---

# pandas Plotting

> [!abstract] In one breath
> `df.plot` and `series.plot` draw a matplotlib chart straight from your data: `.plot()` for lines, `.plot.bar()`, `.plot.hist()`, `.plot.box()`, `.plot.scatter()` for the rest.
> It's for **looking at** data while you analyse it. The admin page's real charts are drawn by the web app from Parquet output.

## The story

Before shipping the salary stats, you want to eyeball them: does the seniority order make sense, and does any week of applications look broken?
A chart answers that in a second, and pandas can draw one without you building it in matplotlib by hand.

## How it works

`.plot` is "just a simple wrapper around `plt.plot()`", so it needs **matplotlib** (*no topic yet*: Python's standard plotting library) installed.[^1]

**Pattern**
```python
ax = df.plot.bar(x="label column", y="value column", title="…")   # .bar → any kind below; returns a matplotlib Axes
ax.figure.savefig("chart.png", bbox_inches="tight")
```
Kinds: `line` (the default), `bar`, `barh`, `hist`, `box`, `kde`, `area`, `scatter`, `hexbin`, `pie`.[^1]

**In the job board** (`scripts/scrape/analysis/charts.py`)
```python
import matplotlib
matplotlib.use("Agg")              # no window: render to files (cron job, CI, SSH)
import matplotlib.pyplot as plt

mids = jobs.assign(salaryMid=(pd.col("salaryMin") + pd.col("salaryMax")) / 2)
ax = (mids.groupby("seniority")["salaryMid"].median()
          .sort_values()
          .plot.barh(title="Median salary by seniority"))   # one bar per group
ax.set_xlabel("EUR")
ax.figure.savefig(OUT / "salary_by_seniority.png", bbox_inches="tight")
plt.close(ax.figure)                                         # free memory in loops

weekly = apps.set_index("createdAt").resample("W-MON")["id"].count()
weekly.plot(title="Applications per week", marker="o")       # a DatetimeIndex gets date ticks
```
With a date index, pandas formats the x-axis as dates for you.[^1]

| Question | Chart |
|---|---|
| compare groups | `plot.bar` / `plot.barh` on a groupby result |
| trend over time | `plot()` on a resampled Series |
| spread and outliers | `plot.hist(bins=…)`, `plot.box()` |
| two numbers related? | `plot.scatter(x=…, y=…)` |

## Gotchas

> [!warning] Plot the summary, not the raw rows
> `jobs.plot.bar()` draws a bar per row per numeric column. Aggregate first (`groupby`, `resample`, `pivot_table`), then plot.

> [!warning] Long-running scripts leak figures
> Every `.plot` call opens a figure. In a loop or a nightly job, `plt.close(fig)` after saving.

## Check yourself

> [!question]- What does `.plot` need installed, and what does it return?
> matplotlib. It returns a matplotlib `Axes`.

> [!question]- Why `matplotlib.use("Agg")` in the nightly script?
> No display exists on a server; `Agg` renders straight to image files.

> [!ai] Verified (2026-11-29, pandas 3.1.1, matplotlib 3.11.2, Python 3.14.10)
> The snippet ran with the Agg backend and wrote `salary_by_seniority.png` and `apps_per_week.png`; `.plot.barh` returned an `Axes`. `hist` and `box` also ran. The `plt.close` and Agg advice is standard matplotlib practice, not from the pandas docs.

## Related

[[pandas GroupBy and Aggregation]] · [[pandas Time Series Basics]] · [[pandas Analytics Workflow]]

[^1]: [[src 2026-11-29 pandas docs]]: visualization (Basic plotting: `plot`, other plot kinds)

> [!lesson-nav] pandas · 12 of 13
> [[pandas Time Series Basics|← Previous]] · [[_pandas|Topic map]] · [[pandas Analytics Workflow|Next → Analytics Workflow]]
