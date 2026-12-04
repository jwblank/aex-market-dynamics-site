# AEX Market Pulse

**Better informed. Better prepared.**

AEX Market Pulse is an independent data science project that translates complex machine learning into a simple daily market outlook. Before the AEX opens, it estimates the probability of a Large Range (an intraday price range of at least 1.25% of the opening level) versus a Limited Range (below 1.25%), regardless of market direction. A turbulent session can close at exactly its opening price. The outlook helps visitors prepare for different market conditions, not predict gains or losses. The daily probability is placed in the context of the historical test sample when a decision is issued.

[Explore AEX Market Pulse](https://jwblank.github.io/aex-market-dynamics-site/)

## Behind the score

I developed and maintain the forecasting engine privately. It combines regularised logistic regression, random forest and histogram gradient boosting, using probability calibration and time-aware validation.

This public repository contains only the website and published forecast and evaluation data. Model training and daily inference take place in a separate private environment under my control. The model, its implementation and trained artifacts are not included here.

## Evidence before confidence

A daily assessment does not necessarily lead to a forecast. The model issues a decision only when its estimated probability for either Limited Range or Large Range reaches 65%.

The website makes the results open to scrutiny through three sections:

- **Today** — the current market outlook and its pre-market registration time.
- **Performance** — historical research, comparisons with conventional indicator-based reference models, probability calibration and a separate live track record.
- **Methodology** — the modelling approach, data sources, evaluation principles and the additional custom-built combined reference model.

Forecast records are dated and linked to their original GitHub commits. Historical performance is not presented as proof of future accuracy.

This project explores how rigorous statistical modelling can make uncertain market conditions easier to understand, without hiding the uncertainty.

Personal research experiment. Not investment advice.

## VIX and the AEX

Read the evidence-based comparison of VIX, the historical VAEX and AEX Market Pulse: [Nederlands](https://jwblank.github.io/aex-market-dynamics-site/vix.html) · [English](https://jwblank.github.io/aex-market-dynamics-site/vix-en.html).
