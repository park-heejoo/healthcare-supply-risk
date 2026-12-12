"""공통 학습 데이터 (규약 v1.3 — 공급량 A, 3년 뒤 3% 이상 감소)

단위: 시군구(2025 경계) × 기준연도 t, 서울 제외
공급량 N: 의원 + 병원 + 종합병원 + 보건소·보건의료원 (공급량 정의 A)
주 정답: N(t) > 0 이고 N(t+3) ≤ 0.97 × N(t)  (3년 뒤 3% 이상 감소)
정답 있는 기준연도: 2011~2022 (2023~2025는 예측 전용)
v1.2.1 → v1.3 변경: 주 정답 5% → 3% (근거 문서 「예측 기준 근거: 3년·3% 감소」, 11/8). 5%는 민감도 ①로 이동.

build(target="main") 의 target
  [본문 민감도 — 대표 조합 + 기준 모델, 검증 구간만]
    main        주 정답 (3% 이상 감소)
    p5          민감도 ① 5% 이상 감소 (더 엄격하게 잡아도 결론이 같은가)
    min2        민감도 ② 3% 이상이면서 최소 2곳 감소 (1곳 감소 사례를 빼도 결론이 같은가)
  [보조 비교 — 필요할 때만]
    defB        공급량 B = A + 보건지소로 3% 이상 감소
    defC        공급량 C = A + 보건지소 + 보건진료소로 3% 이상 감소
    percap      인구 1만 명당 N이 3% 이상 감소
    any         한 곳이라도 감소
    p10         10% 이상 감소
    s1          N 대신 S1(의원+병원+종합병원)으로 3% 이상 감소 (보건소 제외)
    nocos       N에서 피부·성형 의원을 빼고 3% 이상 감소
    primary     1차 진료 의원(내과·가정의학과·소아청소년과·일반) + 병원 + 종합병원 + 보건소로 3% 이상 감소
    certain     주 정답, 단 폐업일이 불확실한 기관이 N(t)·N(t+3)에 영향을 주는 행 제외
    twofac      = min2 (예전 이름, 호환용)
입력 X는 target과 관계없이 같다(모두 t년 말까지 알 수 있는 값).
"""
import os
import numpy as np
import pandas as pd

W = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data") + os.sep
H = 3
FIRST_T = 2011
NCOL = "기관수_S6_N"

# 변수 묶음 (SHAP 해석은 묶음 단위로)
GROUPS = {
    "규모": ["N_로그기관수", "로그인구", "의원수", "병원수", "종합병원수", "한의원수", "치과의원수", "요양병원수"],
    "공급수준": ["N_기관수", "N_인구만명당", "N_65세이상만명당", "병원급비율", "보건소수", "보건지소수", "보건진료소수"],
    "최근흐름": ["N_1년순증감률", "N_3년순증감률", "S1_1년신규진입", "S1_1년종료", "S1_3년신규진입", "S1_3년종료",
             "S1_1년신규진입률", "S1_1년종료율", "S1_3년신규진입률", "S1_3년종료율"],
    "인구구조": ["인구_1년증감률", "인구_3년증감률", "65세이상비율", "75세이상비율", "0_14세비율", "65세이상비율_3년변화",
             "65세이상_3년증감률"],
    "접근성": ["N_평균거리km", "N_65세이상평균거리km", "N_75세이상평균거리km", "N_5km초과인구비율", "N_10km초과인구비율",
            "N_공급변화로인한거리변화km", "S2_평균거리km", "종합병원_평균거리km"],
    "이웃": ["이웃_N_3년증감률", "이웃_인구_3년증감률", "이웃_N_인구만명당"],
    "의원구성": ["의원_1차진료비율", "의원_피부성형비율", "의원_평균운영연수", "의원_20년이상비율", "의원_5년미만비율"],
    "지역구분": ["군지역", "광역시_구", "수도권"],
}


def _load(panel_path=None):
    path = panel_path if panel_path is not None else os.path.join(W, "region_year.csv")
    return pd.read_csv(path, encoding="utf-8-sig", dtype={"sgg25": str})


THRESHOLD = 0.03   # 주 정답 감소 기준 (v1.3)


def build(target="main", threshold=THRESHOLD, *, panel_path=None):
    if target == "twofac":
        target = "min2"
    D = _load(panel_path)
    D = D[~D.서울].rename(columns={"sgg25": "지역코드"}).sort_values(["지역코드", "연도"]).copy()
    g = D.groupby("지역코드")
    N = D[NCOL]
    D["종료수"] = D[["S1_폐업수", "S1_이전전출수", "S1_이전재개설수"]].sum(axis=1)   # 이전재개설 = 같은 시도 다른 자리로 옮겨 '빠져나감'

    X = pd.DataFrame(index=D.index)
    X["N_기관수"] = N
    X["N_로그기관수"] = np.log1p(N)
    X["N_인구만명당"] = N / D.총인구 * 1e4
    X["N_65세이상만명당"] = D["S6_65세이상만명당"]
    for c, n in [("기관수_의원", "의원수"), ("기관수_병원", "병원수"), ("기관수_종합병원", "종합병원수"),
                 ("기관수_한의원", "한의원수"), ("기관수_치과의원", "치과의원수"), ("기관수_보건소·의료원", "보건소수"),
                 ("기관수_보건지소", "보건지소수"), ("기관수_보건진료소", "보건진료소수"), ("기관수_요양병원", "요양병원수")]:
        X[n] = D[c]
    X["병원급비율"] = (D.기관수_병원 + D.기관수_종합병원) / N.replace(0, np.nan)
    for k in (1, 3):
        X[f"N_{k}년순증감률"] = N / g[NCOL].shift(k).replace(0, np.nan) - 1
        X[f"S1_{k}년신규진입"] = g["S1_신규진입수"].transform(lambda s: s.rolling(k, min_periods=k).sum())
        X[f"S1_{k}년종료"] = g["종료수"].transform(lambda s: s.rolling(k, min_periods=k).sum())
        base = g["기관수_S1_의원병원"].shift(k).replace(0, np.nan)
        X[f"S1_{k}년신규진입률"] = X[f"S1_{k}년신규진입"] / base
        X[f"S1_{k}년종료율"] = X[f"S1_{k}년종료"] / base
    X["로그인구"] = np.log(D.총인구)
    for k in (1, 3):
        X[f"인구_{k}년증감률"] = D.총인구 / g.총인구.shift(k) - 1
    for c in ["65세이상비율", "75세이상비율", "0_14세비율", "65세이상_3년증감률"]:
        X[c] = D[c]
    X["65세이상비율_3년변화"] = D["65세이상비율"] - g["65세이상비율"].shift(3)
    X["N_평균거리km"] = D["S6_N_평균거리km"]
    X["N_65세이상평균거리km"] = D["S6_N_65세이상_평균거리km"]
    X["N_75세이상평균거리km"] = D["S6_N_75세이상_평균거리km"]
    X["N_5km초과인구비율"] = D["S6_N_5km초과인구비율"]
    X["N_10km초과인구비율"] = D["S6_N_10km초과인구비율"]
    X["N_공급변화로인한거리변화km"] = D["S6_N_평균거리km"] - D["S6_N_3년전배치_올해인구_평균거리km"]   # 둘 다 올해 인구 → 미래 정보 없음
    X["S2_평균거리km"] = D["S2_S1+보건(의사있음)_평균거리km"]
    X["종합병원_평균거리km"] = D["S5_종합병원_평균거리km"]
    for c in ["이웃_N_3년증감률", "이웃_인구_3년증감률", "이웃_N_인구만명당", "의원_평균운영연수", "의원_20년이상비율", "의원_5년미만비율"]:
        X[c] = D[c]
    X["의원_1차진료비율"] = D["의원_1차진료수"] / D.기관수_의원.replace(0, np.nan)
    X["의원_피부성형비율"] = D["의원_피부·성형수"] / D.기관수_의원.replace(0, np.nan)
    X["군지역"] = D.군지역.astype(int)
    X["광역시_구"] = (D.지역코드.str[:2].isin(["21", "22", "23", "24", "25", "26"]) & ~D.군지역).astype(int)
    X["수도권"] = D.지역코드.str[:2].isin(["23", "31"]).astype(int)
    order = [c for grp in GROUPS.values() for c in grp]
    assert set(order) == set(X.columns), set(X.columns) ^ set(order)
    X = X[order]

    # ---- 정답 ----
    def decline(n, thr):
        fut = n.groupby(D.지역코드).shift(-H)
        rate = fut / n.replace(0, np.nan) - 1
        return rate, fut
    if target in ("main", "certain", "any", "p10", "p5", "min2"):
        rate, fut = decline(N, threshold)
        base_n = N
    elif target == "s1":
        base_n = D["기관수_S1_의원병원"]; rate, fut = decline(base_n, threshold)
    elif target == "nocos":
        base_n = N - D["의원_피부·성형수"]; rate, fut = decline(base_n, threshold)
    elif target == "primary":
        base_n = D["의원_1차진료수"] + D.기관수_병원 + D.기관수_종합병원 + D["기관수_보건소·의료원"]
        rate, fut = decline(base_n, threshold)
    elif target == "defB":
        base_n = N + D.기관수_보건지소; rate, fut = decline(base_n, threshold)
    elif target == "defC":
        base_n = N + D.기관수_보건지소 + D.기관수_보건진료소; rate, fut = decline(base_n, threshold)
    elif target == "percap":
        pc = N / D.총인구
        rate, fut = decline(pc, threshold)
        base_n = N
    else:
        raise ValueError(target)
    eps = 1e-9
    if target == "any":
        y = (fut < base_n).astype(float)
    elif target == "p10":
        y = (rate <= -0.10 + eps).astype(float)
    elif target == "p5":
        y = (rate <= -0.05 + eps).astype(float)
    elif target == "min2":
        y = ((rate <= -threshold + eps) & (fut - base_n <= -2)).astype(float)
    else:
        y = (rate <= -threshold + eps).astype(float)
    y = y.where(rate.notna())
    if target == "certain":
        y = y.where(~D.폐업일불확실_N영향.astype(bool))

    meta = D[["지역코드", "시도", "시군구명", "연도", "군지역"]].copy()
    meta["N_기관수"] = N
    meta["N_3년뒤"] = N.groupby(D.지역코드).shift(-H)
    meta["정답기준_기관수"] = base_n
    keep = (D.연도 >= FIRST_T) & (base_n > 0)
    return X[keep], y[keep], meta[keep]


if __name__ == "__main__":
    for t in ["main", "p5", "min2", "defB", "defC", "percap", "any", "p10", "s1", "nocos", "primary", "certain"]:
        X, y, m = build(t)
        lab = y.notna()
        gun = m.군지역[lab].astype(bool)
        print(f"{t:8s} 정답행 {lab.sum():5d} 위험 {int(y[lab].sum()):4d} ({y[lab].mean():.1%}) "
              f"군 {y[lab][gun].mean():.1%} 시·구 {y[lab][~gun].mean():.1%}")
    print("입력 변수", X.shape[1], "개")
