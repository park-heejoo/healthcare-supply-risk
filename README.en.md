# Predicting Regional Declines in Healthcare Facility Counts

[한국어](README.md) · **English**

**Which areas are likely to lose at least 3% of their healthcare facilities over the next three years?** We ranked 227 cities, counties and districts in South Korea, excluding Seoul, using facility counts, opening and closure records, demographics and measures of geographic access.

[Open the research dashboard](https://medical-supply-heejoo-2026.ruralsong8.chatgpt.site/?lang=en) · [Dashboard code and demo](dashboard/) · [Study design (Korean)](docs/study-design.md) · [Performance by area type (Korean)](docs/analysis.md)

In the follow-up evaluation, the model the team selected achieved an average precision (AP) of **0.522**, compared with **0.366** for a population-only baseline. Yet when we flagged the 23 highest-scoring areas nationwide each year, **none of the 22 city or district cases** that met the decline threshold appeared on the list. We counted each area in each year as a separate case.

[![Healthcare Supply Atlas showing the study map. Select a year and a metric on the left, then compare up to three areas on the map.](assets/healthcare-supply-atlas.jpg)](https://medical-supply-heejoo-2026.ruralsong8.chatgpt.site/?lang=en)

*Click the screenshot to open Healthcare Supply Atlas in English and explore the study data. The examples bundled with this repository use synthetic data.*

## Quick start

| Goal | How to start | What you can explore |
| --- | --- | --- |
| Compare areas on the map | Download the repository, open [dashboard/index.html](dashboard/index.html) in a browser and select **Load 3 examples**. | Facility counts, risk rankings, changes in distance and a simulated 2028 forecast for 227 fictional areas |
| Train the model and generate scores | Run the commands below from the repository root using Python 3.12. | FlowSMOTE-ORD and FlowAdd on synthetic data for 30 areas |
| Review study results | Open the [results tables](results/) and [additional analyses (Korean)](docs/analysis.md). | Validation and follow-up metrics and confidence intervals from the study data |

```bash
python -m pip install -r requirements.txt
python run.py
```

Use **KO / EN** in the upper right of the [dashboard demo](dashboard/README.md) to switch languages without losing the selected areas, year, analysis mode or map zoom. The demo uses a formula to generate illustrative scores. The Python example trains a model on a [separate synthetic dataset](examples/demo_panel.csv).

## Design and Implementation of FlowSMOTE-ORD and FlowAdd

Heejoo Park designed and implemented **FlowSMOTE-ORD** to generate synthetic examples of facility decline and **FlowAdd** to score each area's risk. [run.py](run.py) runs the two methods together.

### [FlowSMOTE-ORD](generators/member_heejoo_flowsmote_ord.py) · Generating synthetic cases

Averaging records from two areas can produce 2.5 facilities. Interpolating counts and rates separately can also yield rates that disagree with the underlying counts. FlowSMOTE-ORD first interpolates facility counts by type and the numbers of entries and exits, rounds them to integers, then recomputes totals and rates. It gives lower priority to near-duplicates of training records and to candidates in parts of the feature space dominated by cases below the 3% threshold.

### [FlowAdd](predictors/member_heejoo_flowadd.py) · Scoring the risk of decline

Losing one facility amounts to a 20% decline in an area with five facilities and a 1% decline in an area with 100. FlowAdd allows the slope of the fitted relationship to change at different values of the log facility count and the three-year entry and exit rates. It adds three hinge terms for each of these variables to the 11 original inputs. The resulting L2-regularized logistic regression uses 20 features and gives each synthetic case half the weight of an observed case.

## Study results

We evaluated **36 combinations** by pairing each of six augmentation settings with each of six predictors. The team selected from **16 candidates** combining four team-developed augmentation methods with four team-developed predictors. The highest validation AP among those candidates came from Hyoeun Yun's **region-constrained Borderline-SMOTE** paired with Soyul Kim's **group-weighted logistic regression with 19 inputs**.

### Validation and follow-up

Average precision (AP) rewards rankings that place areas with observed declines near the top. We averaged AP across random seeds 42, 43 and 44 within each baseline year, then averaged the annual values. The final two columns report follow-up AP after ranking counties separately from cities and districts.

| Augmentation × predictor | Validation AP<br>2016–2018 | Follow-up AP<br>2021–2022 | County AP | City/district AP |
| --- | ---: | ---: | ---: | ---: |
| FlowSMOTE-ORD × FlowAdd | 0.463 | 0.489 | 0.597 | 0.270 |
| **Team selection** · Region-constrained Borderline-SMOTE × group-weighted logistic regression | **0.472** | **0.522** | 0.609 | 0.250 |
| Same group-weighted logistic regression without augmentation | 0.465 | 0.520 | 0.609 | 0.245 |
| Baseline logistic regression with 51 inputs and no augmentation | 0.380 | 0.505 | 0.582 | 0.274 |

With **augmentation removed** and the selected predictor held fixed, follow-up AP was 0.520. The difference was 0.002, with a 95% confidence interval of −0.008 to 0.010 from resampling whole geographic areas. The interval includes zero, so the evidence for an additional benefit from augmentation is inconclusive.

In the 2021 ranking, one area placed **3rd among cities and districts** but **30th nationwide** once counties were included (seed 42). It fell outside the national top 23, even though its facility count fell by at least 3% by 2024. The [ranking and uncertainty analysis (Korean)](docs/analysis.md) shows how the two rankings differ.

### Results files

| File | Contents |
| --- | --- |
| [Validation AP for all 36 combinations](results/validation_ap.csv) | Rows correspond to augmentation settings and columns to predictors. The column labeled `base_lgbm` reports scikit-learn's histogram-based gradient boosting. |
| [Follow-up results for eight combinations](results/followup_summary.csv) | Annual AP, mean annual AP, and precision and recall for the top 10% |
| [Follow-up by area type](results/followup_by_area.csv) | Within-group AP and the share of actual declines in each group captured by the national top 10% |
| [Simple baselines](results/followup_baselines.csv) | County status, population size and past trends in facility counts. The row labeled `규모만_로지스틱` uses log population alone. |
| [Model inputs](results/feature_sets.csv) | The 19 inputs for the selected model and the 11 for FlowAdd, drawn from 51 common variables |
| [51 vs. 19 inputs](results/feature_set_validation.csv) | AP and confidence intervals for differences across 24 paired validation comparisons. See the [study design (Korean)](docs/study-design.md) for the scope of this experiment. |

## Running the Python example and reproducing results

The default example adds six synthetic positive cases to 90 training records from 2011 through 2013. It scores 30 areas using 2016 as the baseline year and prints the first three scores in dataset order.

With access to the original study panel, the command below evaluates **FlowSMOTE-ORD × FlowAdd** for the three validation years and two follow-up years. For a baseline year T, training uses records through T−3 so the three-year outcomes are available by T. For example, the model trained on records through 2018 to score areas in 2021. The [preprocessing code](common/data.py) defines the 51 variables and the decline threshold.

```bash
python run.py --panel data/region_year.csv
```

The original experiments used scikit-learn 1.9.0. A rerun of this combination on the same study panel with version 1.8.0, pinned in [requirements.txt](requirements.txt), yielded 0.458 validation AP and 0.491 follow-up AP. The table above and the CSV files retain the original study results.

## Data and sources

We aggregated records from 2008 through 2025 using 2025 administrative boundaries. Facility counts include clinics, hospitals, general hospitals, public health centers and public health medical centers. Across 227 areas and 12 baseline years (2011–2022), **437 of 2,724 area-year observations (16.0%)** met the three-year decline threshold of 3%.

| Source | Use in the study |
| --- | --- |
| Ministry of the Interior and Safety · [Clinic licensing records](https://www.data.go.kr/data/15045024/fileData.do) and [hospital licensing records](https://www.data.go.kr/data/15045025/fileData.do) | Facility counts, entries and exits |
| Ministry of the Interior and Safety · [Resident population by area and age](https://www.data.go.kr/data/3033304/fileData.do) | Population size and age distribution |
| Health Insurance Review & Assessment Service · [Facility closures](https://www.data.go.kr/data/15051056/fileData.do) through 2025 · [Korea Open Government License Type 1](https://www.kogl.or.kr/info/license.do) | Cross-checking facility histories and correcting closure dates |
| Ministry of Data and Statistics · [SGIS](https://sgis.mods.go.kr/view/pss/dataProvdIntrcn) · 1 km population grid and 2025 administrative boundaries | Geographic aggregation, mapping and population-weighted mean straight-line distance to the nearest facility |
| [Kakao Local API](https://developers.kakao.com/docs/latest/ko/local/dev-guide) · used in 2026 | Reconstructing coordinates for some facilities |

We reconstructed some facility histories and coordinates retrospectively. Performance using only the information available at each prediction date still requires separate evaluation.

This repository includes the implementations of both methods, shared preprocessing code, dashboard source code, synthetic examples and study results. The tables also report results for the other team members' models. The repository excludes raw administrative boundaries, population grids, facility addresses and coordinates, API responses, the original panel and the data files behind the live dashboard.

**Joint study** · *지역 의료기관 공급 감소 위험 예측과 지역 유형별 활용 한계*

Heejoo Park · Hyoeun Yun · Soyul Kim · Jeongwon Han · Sungwoo Park
