"""[박희주] 재고·흐름 일관 SMOTE + 근접복제 제거 + 겹침 영역 회피 (Flow-SMOTE with Overlap Avoidance) — v1.0 최종 제출 (시도 2)

해결하려는 문제(가설)
    시도 1의 판별기 선별은 '실제 위험 사례처럼 보이는가'만 봤다. 그런데 위험 사례끼리 보간한 합성 행 중 일부는
    위험 아님 사례가 많은 영역(겹침 영역)에 떨어진다. 이런 행은 정답이 애매한 곳에 '위험' 표시를 더해 경계를 흐린다.
    → ORD(D'souza 외, AAAI 2025)는 두 집단이 겹치는 영역을 교차 적합 랜덤포레스트로 찾아 따로 다루면 합성 데이터가
      더 쓸모 있어진다고 보였다. 이 아이디어를 '합성 후보 선별'로 옮겨, 겹침 영역에 떨어진 후보를 버리면
      남은 합성 행이 위험 사례의 영역을 더 분명하게 채워 예측에 도움이 될 것이다.
    ※ ORD 원 방법(다수 집단의 겹침 사례를 제3 집단으로 다시 표시하고 분류기 학습에서 제외)은 키트 규격상
      생성 모델이 실제 학습 행을 바꿀 수 없어 그대로 쓰지 않음 — '겹침 영역 판정'만 가져옴

설계 (모든 값은 결과를 보기 전에 정함)
    1) flowsmote로 후보 OVER(3) × n개 생성
    2) 근접 복제 제거 (시도 1 qf와 같은 기준)
    3) 겹침 판정: 실제 학습 데이터(위험 vs 아님)로 랜덤포레스트를 학습(교차 적합 CV겹의 모형을 평균), 후보마다 위험 확률
       → 위험 확률 < TAU(0.3, ORD 권장값)이면 겹침·정상 영역으로 보고 제외
    4) 남은 후보에서 무작위로 n개 (다양성 유지). 모자라면 위험 확률이 높은 순으로 채우고 기록
"""
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import StratifiedKFold

from generators._heejoo_flowsmote_lib import FlowSMOTEQF

TAU = 0.3
CV = 5


class FlowSMOTEORD(FlowSMOTEQF):
    name = "member_heejoo_flowsmote_ord"

    def __init__(self, seed=0, tau=TAU):
        super().__init__(seed, use_disc=False)
        self.tau = tau

    def fit(self, X, y, meta=None):
        super().fit(X, y, meta)
        Xs = self.sc.transform(X); yy = y.values
        self.rfs = []
        for a, _ in StratifiedKFold(CV, shuffle=True, random_state=self.seed).split(Xs, yy):
            self.rfs.append(RandomForestClassifier(n_estimators=200, min_samples_leaf=3, class_weight="balanced",
                                                   random_state=self.seed, n_jobs=-1).fit(Xs[a], yy[a]))
        return self

    def sample(self, n):
        if n <= 0:
            return pd.DataFrame(columns=self.cols, dtype=float)
        m = int(self.over * n)
        C = super(FlowSMOTEQF, self).sample(m).reset_index(drop=True)     # flowsmote 후보 (qf 선별 건너뜀)
        Cs = self.sc.transform(C[self.cols])
        d = self.nn_all.kneighbors(Cs)[0][:, 0]
        dup = d < self.thr
        pr = np.mean([rf.predict_proba(Cs)[:, 1] for rf in self.rfs], axis=0)
        ok = np.where(~dup & (pr >= self.tau))[0]
        pick = list(self.rng.permutation(ok)[:n])
        filled = 0
        if len(pick) < n:
            rest = np.setdiff1d(np.arange(m), pick)
            rest = rest[np.lexsort((-pr[rest], dup[rest]))]                  # 근접복제 아닌 것 먼저, 그다음 위험 확률 높은 순
            filled = n - len(pick)
            pick += list(rest[:filled])
        self.log.append(dict(후보=m, 근접복제=int(dup.sum()), 겹침제외=int((~dup & (pr < self.tau)).sum()), 채움=filled))
        if filled:
            import warnings
            warnings.warn(f"flowsmote_ord: 조건을 만족하는 후보 부족 → {filled}개 채움")
        return C.iloc[pick].reset_index(drop=True)[self.cols]


def build(seed=0):
    return FlowSMOTEORD(seed)
