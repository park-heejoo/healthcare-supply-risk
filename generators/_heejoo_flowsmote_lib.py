"""[박희주] 공용 코드 — 최종 생성 모델 member_heejoo_flowsmote_ord가 쓰는 부품 (자동 실행 대상 아님: 이름이 _로 시작)

포함: FlowSMOTE(재고·흐름 일관 SMOTE, v0.2) + FlowSMOTEQF(후보 생성·근접복제 기준, 시도 1)
원본 실험 파일은 heejoo/experiments/ 에 보존
"""
import numpy as np
import pandas as pd
from sklearn.neighbors import NearestNeighbors

from common.base import Generator
from common.data import GROUPS

K = 5            # TODO 이웃 수
ALPHA = 0.5      # TODO 밀도 가중 세기 (0 = 일반 SMOTE처럼 균등)
EXCLUDE_SAME_REGION = True
TYPE_MIX = None  # TODO 지역 유형별 합성량 조절: None(조절 안 함) / "sqrt"(유형별 사례 수의 제곱근 비율) / "equal"(유형마다 같은 양)
#   v0 결과: 실제 위험 사례가 대부분 군이라 합성도 군 위주 → 시·구 AP가 떨어짐(0.300 → 0.238).
#   유형별 합성 비율을 바꾸면 시·구 구별력을 지킬 수 있는지 확인하는 옵션. 다만 시·구 위험 사례는 매우 적어
#   (학습 구간에 따라 10~20개) 같은 사례를 반복할 수 있으니 근접복제비율을 같이 볼 것.

COUNTS = ["의원수", "병원수", "종합병원수", "보건소수", "한의원수", "치과의원수", "요양병원수", "보건지소수", "보건진료소수",
          "S1_1년신규진입", "S1_1년종료", "S1_3년신규진입", "S1_3년종료"]
DERIVED = ["N_기관수", "N_로그기관수", "N_인구만명당", "N_65세이상만명당", "병원급비율",
           "S1_1년신규진입률", "S1_1년종료율", "S1_3년신규진입률", "S1_3년종료율"]
SHARES = ["65세이상비율", "75세이상비율", "0_14세비율", "N_5km초과인구비율", "N_10km초과인구비율",
          "의원_1차진료비율", "의원_피부성형비율", "의원_20년이상비율", "의원_5년미만비율"]
BINARY = ["군지역", "광역시_구", "수도권"]


def region_type(X):
    return np.where(X.군지역 > 0.5, "군", np.where(X.광역시_구 > 0.5, "광역시구", "시"))


class FlowSMOTE(Generator):
    name = "member_heejoo_flowsmote"

    def __init__(self, seed=0, type_mix=TYPE_MIX):
        super().__init__(seed)
        self.type_mix = type_mix

    # ---------------- 학습 ----------------
    def fit(self, X, y, meta=None):
        self.cols = list(X.columns)
        self.free = [c for c in self.cols if c not in DERIVED]           # 보간할 독립 변수
        pos = y.values == 1
        self.P = X[pos].reset_index(drop=True)
        self.reg = meta.지역코드[pos].to_numpy() if meta is not None else np.arange(len(self.P)).astype(str)
        self.typ = region_type(self.P)

        # 1) 묶음 가중 표준화 공간 (학습 구간 전체의 평균·표준편차)
        mu, sd = X[self.free].mean(), X[self.free].std().replace(0, 1)
        Z = (self.P[self.free] - mu) / sd
        w = pd.Series(1.0, index=self.free)
        for g, cols in GROUPS.items():
            c = [v for v in cols if v in self.free]
            w[c] = 1 / np.sqrt(len(c))
        self.Z = (Z * w).to_numpy()

        # 2) 이웃 후보: 같은 지역 유형 & 다른 지역
        nn = NearestNeighbors(n_neighbors=min(len(self.P), K * 4 + 1)).fit(self.Z)
        dist, ind = nn.kneighbors(self.Z)
        self.nbrs = []
        self.fallback = {"같은지역포함": 0, "유형무시": 0}               # 예외 발생 기록 (run 로그용)
        for i in range(len(self.P)):
            ok = [j for j in ind[i, 1:] if self.typ[j] == self.typ[i] and
                  (not EXCLUDE_SAME_REGION or self.reg[j] != self.reg[i])][:K]
            if not ok:                                                     # 예외 1: 다른 지역 이웃이 없으면 같은 지역도 허용
                ok = [j for j in ind[i, 1:] if self.typ[j] == self.typ[i]][:K]
                self.fallback["같은지역포함"] += 1
                if not ok:                                                 # 예외 2: 같은 유형 이웃도 없으면 유형 무시
                    ok = list(ind[i, 1:K + 1])
                    self.fallback["유형무시"] += 1
            self.nbrs.append(ok)
        if any(self.fallback.values()):
            import warnings
            warnings.warn(f"flowsmote 이웃 예외 발생: {self.fallback}")

        # 3) 씨앗 선택 확률: 국소 밀도(K번째 이웃까지 거리)의 역수^α → 밀집 사례에 덜 몰리게
        kd = dist[:, min(K, dist.shape[1] - 1)] + 1e-9
        p = kd ** ALPHA
        p = p / p.sum()

        # 4') 지역 유형별 합성량 조절: 유형 t에 돌아가는 합성 비율을 목표 비율로 맞춤 (유형 안에서는 밀도 가중 유지)
        if self.type_mix in ("sqrt", "equal"):
            types, cnt = np.unique(self.typ, return_counts=True)
            target = np.sqrt(cnt) if self.type_mix == "sqrt" else np.ones(len(cnt))
            target = target / target.sum()
            for t, tg in zip(types, target):
                m = self.typ == t
                p[m] = p[m] / p[m].sum() * tg
        self.seed_p = p / p.sum()
        self.type_share = pd.Series(self.seed_p).groupby(self.typ).sum().round(3).to_dict()   # 확인용
        return self

    # ---------------- 생성 ----------------
    def sample(self, n):
        if n <= 0:
            return pd.DataFrame(columns=self.cols, dtype=float)
        rng = self.rng
        i = rng.choice(len(self.P), n, p=self.seed_p)
        j = np.array([rng.choice(self.nbrs[a]) for a in i])
        lam = rng.random((n, 1))                                           # TODO 보간 방식
        A, B = self.P[self.free].to_numpy()[i], self.P[self.free].to_numpy()[j]
        S = pd.DataFrame(A + lam * (B - A), columns=self.free)
        for c in BINARY:                                                   # 범주형은 씨앗 값 그대로
            S[c] = self.P[c].to_numpy()[i]
        S = self._repair(S, rng)
        S = self._derive(S)
        return S[self.cols]

    # ---------------- 4)·5) 정수화와 제약 복구 ----------------
    @staticmethod
    def _repair(S, rng):
        for c in COUNTS:                                                   # 확률적 반올림 (평균 보존)
            v = S[c].clip(lower=0).to_numpy()
            S[c] = np.floor(v) + (rng.random(len(v)) < (v - np.floor(v)))
        for k in ("신규진입", "종료"):                                     # 1년 ≤ 3년
            S[f"S1_3년{k}"] = np.maximum(S[f"S1_3년{k}"], S[f"S1_1년{k}"])
        s1 = S.의원수 + S.병원수 + S.종합병원수
        for k in (1, 3):                                                   # 과거 S1 = S1 − 진입 + 종료 ≥ 0
            past = s1 - S[f"S1_{k}년신규진입"] + S[f"S1_{k}년종료"]
            S[f"S1_{k}년신규진입"] = S[f"S1_{k}년신규진입"] + np.minimum(past, 0)
        S["S1_3년신규진입"] = np.maximum(S.S1_3년신규진입, S.S1_1년신규진입)
        for c in SHARES:
            S[c] = S[c].clip(0, 1)
        S["75세이상비율"] = np.minimum(S["75세이상비율"], S["65세이상비율"])
        S["0_14세비율"] = np.minimum(S["0_14세비율"], 1 - S["65세이상비율"])
        S["N_10km초과인구비율"] = np.minimum(S.N_10km초과인구비율, S.N_5km초과인구비율)
        tot = S.의원_20년이상비율 + S.의원_5년미만비율
        over = tot > 1
        S.loc[over, ["의원_20년이상비율", "의원_5년미만비율"]] = S.loc[over, ["의원_20년이상비율", "의원_5년미만비율"]].div(tot[over], axis=0)
        for c in ["N_평균거리km", "N_65세이상평균거리km", "N_75세이상평균거리km", "S2_평균거리km", "종합병원_평균거리km",
                  "이웃_N_인구만명당", "의원_평균운영연수"]:
            S[c] = S[c].clip(lower=0)
        S["S2_평균거리km"] = np.minimum(S.S2_평균거리km, S.N_평균거리km)
        S["종합병원_평균거리km"] = np.maximum(S.종합병원_평균거리km, S.N_평균거리km)
        for c in ["N_1년순증감률", "N_3년순증감률", "인구_1년증감률", "인구_3년증감률", "65세이상_3년증감률",
                  "이웃_N_3년증감률", "이웃_인구_3년증감률"]:
            S[c] = S[c].clip(lower=-1)
        return S

    # ---------------- 6) 관계식으로 계산 ----------------
    @staticmethod
    def _derive(S):
        S["N_기관수"] = S.의원수 + S.병원수 + S.종합병원수 + S.보건소수
        S["N_로그기관수"] = np.log1p(S.N_기관수)
        S["N_인구만명당"] = S.N_기관수 / np.exp(S.로그인구) * 1e4
        S["N_65세이상만명당"] = S.N_인구만명당 / S["65세이상비율"].clip(lower=1e-6)
        S["병원급비율"] = (S.병원수 + S.종합병원수) / S.N_기관수.clip(lower=1)
        s1 = S.의원수 + S.병원수 + S.종합병원수
        for k in (1, 3):
            past = s1 - S[f"S1_{k}년신규진입"] + S[f"S1_{k}년종료"]
            S[f"S1_{k}년신규진입률"] = np.where(past > 0, S[f"S1_{k}년신규진입"] / past.clip(lower=1), 0)
            S[f"S1_{k}년종료율"] = np.where(past > 0, S[f"S1_{k}년종료"] / past.clip(lower=1), 0)
            # v1.1 수정: N 순증감률도 흐름에서 계산 (과거 N = 과거 S1 + 현재 보건소수; 실제 데이터에서 99% 이상 성립)
            #   v1.0은 이 값을 따로 보간해 '현재 N / (1 + 증감률)'로 역산한 과거 N이 정수가 아닌 행이 80~92% (GPT 감사, 11/9)
            pastN = past + S.보건소수
            S[f"N_{k}년순증감률"] = np.where(pastN > 0, S.N_기관수 / pastN.clip(lower=1) - 1, 0)
        return S




# ===== 품질 선별(시도 1) =====
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.model_selection import StratifiedKFold
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import StandardScaler


OVER = 3          # TODO 후보 배수
Q_DUP = 0.05      # TODO 근접 복제 기준 분위수
CV = 3


class FlowSMOTEQF(FlowSMOTE):
    name = "member_heejoo_flowsmote_qf"

    def __init__(self, seed=0, over=OVER, q_dup=Q_DUP, use_dup=True, use_disc=True):
        super().__init__(seed)
        self.over, self.q_dup, self.use_dup, self.use_disc = over, q_dup, use_dup, use_disc
        self.log = []

    def fit(self, X, y, meta=None):
        super().fit(X, y, meta)
        self.sc = StandardScaler().fit(X)
        self.Xall_s = self.sc.transform(X)
        Ps = self.sc.transform(X[y.values == 1])
        self.Ps = Ps
        d_pp = NearestNeighbors(n_neighbors=2).fit(Ps).kneighbors(Ps)[0][:, 1]
        self.thr = np.quantile(d_pp, self.q_dup)
        self.nn_all = NearestNeighbors(n_neighbors=1).fit(self.Xall_s)
        return self

    def sample(self, n):
        if n <= 0:
            return pd.DataFrame(columns=self.cols, dtype=float)
        m = int(self.over * n)
        C = super().sample(m).reset_index(drop=True)
        Cs = self.sc.transform(C[self.cols])
        d = self.nn_all.kneighbors(Cs)[0][:, 0]
        dup = (d < self.thr) if self.use_dup else np.zeros(m, bool)

        if self.use_disc:
            Z = np.vstack([self.Ps, Cs]); lab = np.r_[np.ones(len(self.Ps)), np.zeros(m)]
            score = np.zeros(m)
            skf = StratifiedKFold(CV, shuffle=True, random_state=self.seed)
            for a, b in skf.split(Z, lab):
                clf = HistGradientBoostingClassifier(max_iter=200, learning_rate=0.05, max_leaf_nodes=15,
                                                     random_state=self.seed).fit(Z[a], lab[a])
                bb = b[b >= len(self.Ps)]
                score[bb - len(self.Ps)] = clf.predict_proba(Z[bb])[:, 1]
        else:
            score = self.rng.random(m)                    # 판별 선별을 끄면 무작위 선택

        ok = np.where(~dup)[0]
        ok = ok[np.argsort(-score[ok])]
        pick = list(ok[:n])
        filled = 0
        if len(pick) < n:                                  # 모자라면 근접 복제 중 거리가 먼 순으로
            rest = np.where(dup)[0]
            rest = rest[np.argsort(-d[rest])]
            filled = n - len(pick)
            pick += list(rest[:filled])
        self.log.append(dict(후보=m, 근접복제=int(dup.sum()), 채움=filled,
                             선택_현실성평균=float(score[pick].mean()), 버림_현실성평균=float(np.delete(score, pick).mean())))
        if filled:
            import warnings
            warnings.warn(f"flowsmote_qf: 근접 복제가 아닌 후보 부족 → {filled}개를 근접 복제에서 채움")
        return C.iloc[pick].reset_index(drop=True)[self.cols]


