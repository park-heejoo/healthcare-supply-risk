"""박희주가 담당한 FlowSMOTE-ORD × FlowAdd 조합의 실행 예제."""

import argparse
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.metrics import average_precision_score

from common.data import FIRST_T, H, build
from generators.member_heejoo_flowsmote_ord import build as build_generator
from predictors.member_heejoo_flowadd import build as build_predictor


EXAMPLE_PANEL = Path(__file__).resolve().parent / "examples" / "demo_panel.csv"
VALIDATION_YEARS = (2016, 2017, 2018)
FOLLOWUP_YEARS = (2021, 2022)
STUDY_SEEDS = (42, 43, 44)


def prepare_year(features, labels, meta, year):
    train = labels.notna() & meta["연도"].between(FIRST_T, year - H)
    test = labels.notna() & meta["연도"].eq(year)
    y_train = labels.loc[train].astype(int).reset_index(drop=True)
    if not test.any() or y_train.value_counts().reindex([0, 1], fill_value=0).min() < 5:
        raise ValueError(f"{year}년 평가 행과 학습용 위험·비위험 사례 각각 5건 이상이 필요합니다.")

    # 평가연도의 분포가 학습 때 쓰이지 않도록 학습 행에서만 중앙값을 구한다.
    imputer = SimpleImputer(strategy="median").fit(features.loc[train])
    x_train = pd.DataFrame(imputer.transform(features.loc[train]), columns=features.columns)
    x_test = pd.DataFrame(imputer.transform(features.loc[test]), columns=features.columns)
    train_regions = meta.loc[train, ["지역코드", "연도"]].reset_index(drop=True)
    return x_train, y_train, train_regions, x_test, test


def predict(x_train, y_train, train_regions, x_test, seed):
    # 공식 실행 규약에서 합성 후 목표 위험 비율은 25%다.
    n_positive = int(y_train.sum())
    n_negative = len(y_train) - n_positive
    n_synthetic = max(0, round(0.25 / 0.75 * n_negative) - n_positive)

    generator = build_generator(seed)
    generator.fit(x_train, y_train, meta=train_regions)
    synthetic = generator.sample(n_synthetic).astype(float)
    x_augmented = pd.concat([x_train, synthetic], ignore_index=True)
    y_augmented = np.r_[y_train.to_numpy(), np.ones(len(synthetic), dtype=int)]
    is_real = np.r_[np.ones(len(x_train), dtype=bool), np.zeros(len(synthetic), dtype=bool)]
    predictor = build_predictor(seed)
    predictor.fit(x_augmented, y_augmented, is_real)
    return predictor.predict_proba(x_test), len(synthetic)


def run_example(features, labels, meta):
    year = VALIDATION_YEARS[0]
    x_train, y_train, regions, x_test, test = prepare_year(features, labels, meta, year)
    scores, n_synthetic = predict(x_train, y_train, regions, x_test, STUDY_SEEDS[0])
    print(f"가상 지역 예제 | 학습 {FIRST_T}~{year - H}년 | 평가 {year}년")
    print(f"학습 {len(x_train)}행 (위험 {int(y_train.sum())}행) + 합성 {n_synthetic}행")
    print(f"예제 지역 {len(x_test)}곳의 점수 중 처음 세 곳")
    for name, score in zip(meta.loc[test, "시군구명"].iloc[:3], scores[:3]):
        print(f"  {name}  {score:.3f}")


def evaluate_panel(features, labels, meta):
    for stage, years in (("검증", VALIDATION_YEARS), ("후속 평가", FOLLOWUP_YEARS)):
        annual_ap = []
        for year in years:
            x_train, y_train, regions, x_test, test = prepare_year(features, labels, meta, year)
            y_test = labels.loc[test].astype(int)
            seed_ap = []
            for seed in STUDY_SEEDS:
                scores, _ = predict(x_train, y_train, regions, x_test, seed)
                seed_ap.append(average_precision_score(y_test, scores))
            annual_ap.append(np.mean(seed_ap))
            print(f"{year}년 | {len(y_test)}개 지역 | 시드 평균 AP {annual_ap[-1]:.3f}", flush=True)
        print(f"{stage} 평균 AP {np.mean(annual_ap):.3f}", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--panel", type=Path, help="연구 키트와 같은 형식의 region_year.csv 경로")
    args = parser.parse_args()
    path = args.panel or EXAMPLE_PANEL
    if not path.is_file():
        parser.error(f"지정한 패널 파일을 찾을 수 없습니다: {path}")
    features, labels, meta = build(panel_path=path)
    if path.resolve() == EXAMPLE_PANEL:
        run_example(features, labels, meta)
    else:
        print(f"입력 패널 {path.name} | FlowSMOTE-ORD × FlowAdd | 시드 42, 43, 44", flush=True)
        evaluate_panel(features, labels, meta)


if __name__ == "__main__":
    main()
