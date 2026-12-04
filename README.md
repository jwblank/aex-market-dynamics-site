# AEX Market Pulse

**Independent daily AEX volatility and intraday range forecasting — a transparent complement to the VIX.**

[Live AEX outlook (NL)](https://jwblank.github.io/aex-market-dynamics-site/) · [English dashboard](https://jwblank.github.io/aex-market-dynamics-site/en.html) · [VIX, VAEX and AEX comparison (NL)](https://jwblank.github.io/aex-market-dynamics-site/vix.html) · [VIX comparison (EN)](https://jwblank.github.io/aex-market-dynamics-site/vix-en.html)

## What is AEX Market Pulse?

AEX Market Pulse is an independent, freely accessible data science research project developed by [Jan-Willem Blank](https://www.linkedin.com/in/jwblank/). It estimates the probability of large intraday price fluctuations in the Dutch AEX index before the opening bell. Its purpose is to help investors prepare for calm or turbulent trading conditions, not to predict market direction or investment returns.

It provides an AEX-specific daily alternative to relying on VIX alone, **not an official volatility index or a replacement for VIX**.

## VIX, VAEX and AEX Market Pulse

The [Cboe Volatility Index (VIX)](https://www.cboe.com/tradable_products/vix/faqs/) measures 30-day expected volatility implied by S&P 500 options, expressed on an annualised basis. It is not a probability forecast for today's AEX trading range. The historical AEX Volatility Index (VAEX) was an option-based index; [Euronext announced its discontinuation effective 1 January 2021](https://live.euronext.com/en/products/indices/news/discontinuation-vcac-and-vaex-indices-volatility-indices-1-jan-2021). Market Pulse is not its official successor.

| Feature | VIX | AEX Market Pulse |
| --- | --- | --- |
| Market | S&P 500 | AEX |
| Horizon | Next 30 days | Today's cash trading session |
| Output | Annualised implied volatility | Calibrated probability of a large intraday range |
| Method | Option prices | Machine learning using multiple market features, including VIX |

## Historical evidence: comparison with a VIX-based model

In retrospective testing on **1,232 AEX trading sessions with complete inputs**, from 28 January 2022 to 1 December 2026, the Market Pulse ensemble achieved a **3.2% lower Brier score** than a calibrated reference model based on VIX, for the same daily AEX outcome.

| Model | Brier score (lower is better) | AUC (higher is better) |
| --- | ---: | ---: |
| AEX Market Pulse Ensemble | 0.1421 | 0.8093 |
| VIX-based reference model | 0.1468 | 0.8008 |
| Custom combined volatility reference | 0.1449 | 0.7957 |

This compares probability forecasts for the same outcome, not raw VIX levels against Market Pulse scores. Both models are evaluated on all available test probabilities, including days when Market Pulse does not issue a decision. Statistical superiority over the VIX-based reference has not been established. The combined reference is a custom model using VIX, ATR, HAR and GARCH; its paired 95% confidence interval for the absolute Brier improvement is -0.0012 to 0.0065, including zero. The historical test period was reused in research; historical results do not prove future accuracy or economic benefit.

The full benchmark table, calibration results and historical metrics are published in [data/pulse.json](data/pulse.json) and explained in [the methodology](https://jwblank.github.io/aex-market-dynamics-site/en.html#methodology).

## What the daily score means

The event is:

`(AEX session high − AEX session low) / AEX session open ≥ 0.0125`

- **Limited Range:** less than 1.25%.
- **Large Range:** 1.25% or more.
- A decision is issued only when the estimated probability of either class is at least 65%; otherwise no decision is shown. The score from 1 to 10 represents probability bands, not the expected percentage move.

A turbulent trading session may rise, fall or close at its opening level. The project does not issue buy or sell signals.

The frozen model combines calibrated regularised logistic regression, random forest and histogram gradient boosting, with equally weighted probabilities. Training, calibration, model selection and retrospective testing are separated in time. At the 65% decision threshold, 883 of 1,040 historical decisions were correct (84.9% signal accuracy); coverage was 83.9% of all 1,239 test sessions, including missing inputs in the denominator. The live track record is reported separately.

## Public evidence and reproducibility scope

| Public resource | Contents |
| --- | --- |
| [Daily forecast records](data/forecasts/) | Date, model version, probability, decision and calculation time. Original GitHub commit timestamps can be inspected independently. |
| [Published research and live ledger](data/pulse.json) | Historical aggregate results, benchmark scores, calibration, decision thresholds, daily forecast and live evaluations (schema version 2). |
| [Performance](https://jwblank.github.io/aex-market-dynamics-site/en.html#performance) | Human-readable historical and live results. |
| [Methodology](https://jwblank.github.io/aex-market-dynamics-site/en.html#methodology) | Target, inputs, modelling approach, validation, timing and limitations. |

The forecasting engine, training data and trained models are private; this repository contains the public website and published evidence, not the full implementation needed to reproduce training. Forecast records are accepted before 08:45 Amsterdam time. The original GitHub record is auditable, not a third-party timestamp certification, and the website may display it later.

## Nederlands: VIX-index en AEX-volatiliteit

AEX Market Pulse geeft vóór beursopening een onafhankelijke, gekalibreerde kansvoorspelling voor een grote bandbreedte van de AEX tijdens de handelsdag. In historisch onderzoek behaalde het model een **3,2% lagere Brier-score** dan een gekalibreerd VIX-referentiemodel voor dezelfde AEX-uitkomst. Statistische superioriteit is niet vastgesteld. De voorspelling gaat over koersschommelingen, niet over stijging of daling.

[Verwachting vandaag](https://jwblank.github.io/aex-market-dynamics-site/) · [Vergelijking VIX, VAEX en AEX Market Pulse](https://jwblank.github.io/aex-market-dynamics-site/vix.html) · [Prestaties](https://jwblank.github.io/aex-market-dynamics-site/#performance)

---

Research and development: [Jan-Willem Blank](https://www.linkedin.com/in/jwblank/). Personal, non-commercial research experiment; no affiliation with Cboe or Euronext. Not investment advice. Data-provider rights for public derived outputs have not been independently confirmed.
