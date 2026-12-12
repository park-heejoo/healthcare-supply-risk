"""[박희주] 공용 코드 — FlowGAM / FlowAdd 본체 (자동 실행 대상 아님: 이름이 _로 시작)

출처: GPT v0.6 member_heejoo_flowgam.py를 그대로 옮김(상수만 sel10에서 복사해 독립). 원문 docstring:
Restricted additive spline logistic + two size/flow interactions (not EBM)."""
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from common.base import Predictor
VARS = ["인구_3년증감률", "이웃_N_3년증감률", "이웃_인구_3년증감률", "N_3년순증감률", "S1_3년종료율", "S1_3년신규진입률",
        "65세이상비율", "0_14세비율", "N_평균거리km", "N_인구만명당"]   # sel10과 같은 10개
C = 0.05        # L2 규제 (sel10과 같음)
W_SYN = 0.5     # 합성 행 가중치

COLS = VARS + ['N_로그기관수']
IDS = [10, COLS.index('S1_3년신규진입률'), COLS.index('S1_3년종료율')]

class FlowGAM(Predictor):
    def __init__(self, seed=0, interactions=True, syn_weight=W_SYN):
        super().__init__(seed)
        self.interactions = interactions
        self.syn_weight = syn_weight

    def _additive(self, Z, fit=False, real=None):
        blocks=[Z]
        if fit: self.hinge_=[]
        for j,idx in enumerate(IDS):
            z=Z[:,idx]; linear=np.c_[np.ones(len(Z)),z]
            if fit:
                knots=np.quantile(z[real],[.25,.5,.75])
                H=np.maximum(z[:,None]-knots,0)
                coef=np.linalg.lstsq(linear[real],H[real],rcond=None)[0]
                residual=H-linear@coef
                scale=np.sqrt(np.mean(residual[real]**2,axis=0)); scale[scale<1e-8]=1
                self.hinge_.append((knots,coef,scale))
            knots,coef,scale=self.hinge_[j]
            blocks.append((np.maximum(z[:,None]-knots,0)-linear@coef)/scale*.5/np.sqrt(3))
        return np.column_stack(blocks)

    def _features(self,X,fit=False,real=None):
        Z=self.sc.transform(X[COLS]); A=self._additive(Z,fit,real)
        if not self.interactions: return A
        limited=np.clip(Z,-4,4)
        I=limited[:,[IDS[0]]]*limited[:,IDS[1:]]
        base=np.c_[np.ones(len(A)),A]
        if fit:
            self.projection_=np.linalg.lstsq(base[real],I[real],rcond=1e-8)[0]
            R=I-base@self.projection_
            self.iscale_=np.sqrt(np.mean(R[real]**2,axis=0));self.iscale_[self.iscale_<1e-8]=1
        return np.c_[A,(I-base@self.projection_)/self.iscale_*.25]

    def fit(self,X,y,is_real):
        real=np.asarray(is_real)==1
        if len(real)!=len(X) or not real.any(): raise ValueError('Real training rows required')
        self.sc=StandardScaler().fit(X.loc[real,COLS])
        F=self._features(X,True,real)
        if not np.isfinite(F).all(): raise ValueError('Nonfinite design')
        self.m=LogisticRegression(C=C,max_iter=5000).fit(F,y,sample_weight=np.where(real,1.,self.syn_weight))
        self.fit_diagnostics_={'features':F.shape[1],'iterations':int(self.m.n_iter_[0])}
        return self

    def predict_proba(self,X):
        return self.m.predict_proba(self._features(X))[:,1]

def build(seed=0): return FlowGAM(seed)
