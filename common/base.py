"""팀원이 만드는 모델의 공통 규격

[생성 모델]  generators/<이름>.py 안에 Generator 를 상속한 클래스를 만들고, 파일 맨 아래에
            build(seed) 함수가 그 객체를 돌려주게 한다.
    fit(X, y, meta=None) : 학습 구간의 실제 데이터(결측 없음, 원래 단위)로 생성 모델 학습
                  meta(선택): 같은 행 순서의 DataFrame[지역코드, 연도] — 입력 변수가 아니라 '같은 지역의 다른 연도끼리 섞지 않기' 같은 제약용.
                  fit에 meta 인자를 선언한 생성 모델에만 전달된다.
    sample(n)   : '감소 위험(y=1)' 합성 행 n개를 DataFrame(열 = X와 동일)으로 반환
    - 합성할 개수 n은 실험 틀이 정한다(기본: 합성 후 학습 데이터의 위험 비율 25%, run_all.py --pos_share). 생성 모델이 바꾸지 않는다.
    - 합성 정상(y=0) 행이 필요한 설계라면 sample_negative(n)을 추가로 구현해도 된다(선택).

[예측 모델]  predictors/<이름>.py 안에 Predictor 를 상속한 클래스, build(seed) 함수
    fit(X, y, is_real, rate=None) : 실제 + 합성 데이터로 학습. is_real은 '실제 행이면 1, 합성 행이면 0' 표시(쓰든 말든 자유)
                  rate(선택, v1.3.1): 같은 행 순서의 '주 공급량 N의 실제 3년 증감률'(N(t+3)/N(t) − 1). 합성 행은 NaN.
                  학습 행의 정답에서 나온 값이라 미래 정보 누출 없음. fit에 rate 인자를 선언한 예측 모델에만 전달된다.
                  입력 X로 쓰면 안 되고(시험 행에는 없음), 감소 정도를 함께 학습하는 등 '학습 목표'로만 쓴다.
    predict_proba(X)    : 각 행의 위험 확률(또는 점수) 1차원 배열

규칙
    - 시험 구간 데이터는 절대 보지 않는다(실험 틀이 학습 구간만 넘겨줌).
    - 무작위성은 seed로 고정한다(재현성).
"""
import numpy as np
import pandas as pd


class Generator:
    name = "generator"

    def __init__(self, seed=0):
        self.seed = seed
        self.rng = np.random.default_rng(seed)

    def fit(self, X: pd.DataFrame, y: pd.Series, meta: pd.DataFrame = None):
        raise NotImplementedError

    def sample(self, n: int) -> pd.DataFrame:
        raise NotImplementedError


class Predictor:
    name = "predictor"

    def __init__(self, seed=0):
        self.seed = seed

    def fit(self, X: pd.DataFrame, y: np.ndarray, is_real: np.ndarray):
        raise NotImplementedError

    def predict_proba(self, X: pd.DataFrame) -> np.ndarray:
        raise NotImplementedError
