# Public results contract (v1)

Only data/results.json is updated by the private publisher. It contains schema_version, daily (date, signal, probability, published_at), evaluations (test and live separately; date range, session count, accuracy, coverage, high_impact_recall, calibration rows), and history (date, signal, probability, published_at, actual). Null means unavailable, never zero. No model inputs, artifacts, source data or parameters are included. Historical tests must be approved and independently reproducible; live forecasts must be recorded before the open. No example figures are presented as actual results.

The separate historical-research.json file contains only aggregate, preliminary holdout statistics, explicitly not approved live forecasts. No raw prices or model details are included. Its evaluation date is independent of the latest live forecast date. The daily publisher never overwrites it.

Historical-sessions.json contains retrospective test dates, predicted labels, rounded signal probabilities (0.1 percentage points) and actual day labels. It contains no prices or inputs. Never mix these records with the live ledger. Daily Intelligence may show the most recent historical session, explicitly labelled as historical, when no live forecast is available.

Live results are experimental personal research, not a production-validated service. Historical and live results remain separate. Yahoo Finance inputs are not redistributed.
