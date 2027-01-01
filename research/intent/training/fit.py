"""Small, offline adaptation of the original V2 fitter with fixed hyperparameters.

Only the public examples are fitted. Report the dimensions without writing over
the archived model. This sample cannot reproduce the original coefficients.
"""
import json
import os
from pathlib import Path
import subprocess

for key in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ[key] = "1"

import numpy as np
from scipy.sparse import hstack
from sklearn.feature_extraction import DictVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import normalize

sample = Path(__file__).with_name("sample.mjs")
rows = json.loads(subprocess.check_output(["node", str(sample)]))
vocab = DictVectorizer()
matrix = vocab.fit_transform([row["x"] for row in rows])
names = vocab.get_feature_names_out()
keep = matrix.getnnz(axis=0) >= 2
semantic = np.array([key.startswith("!") for key in names])
lexical = keep & ~semantic
structure = keep & semantic
design = hstack([
    normalize(matrix[:, lexical]),
    normalize(matrix[:, structure]) * 0.7,
], format="csr")

model = LogisticRegression(C=10, solver="lbfgs", max_iter=650, tol=1e-7)
model.fit(design, [row["y"] for row in rows])
# Preserve the original export's feature order and thousandth precision.
keys = np.concatenate([names[lexical], names[structure]])
weights = np.rint(model.coef_.T * 1000).astype(int)
bias = np.rint(model.intercept_ * 1000).astype(int)
if weights.shape != (len(keys), 6) or bias.shape != (6,):
    raise ValueError("Expected six model outputs per feature")
print(f"Demo only: {len(rows)} rows, {len(keys)} features, {len(bias)} outputs. No files written.")
