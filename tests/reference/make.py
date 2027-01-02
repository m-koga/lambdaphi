# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Masanobu Koga
"""Reference values for the comparison of LambdaPhi's computing layer with python-control and slycot (SLICOT).

Run with `npm run reference` (needs `pip install control slycot`): scripts/reference.ts writes the cases of
tests/reference/cases.ts into systems.json, and this script writes values.json. Both are committed: the tests and
`npm run accuracy` need no Python.

For each system: the eigenvalues of A, e^A, the frequency response and the gain at s = 0 of each input-output
pair, the ranks of the controllability and observability matrices, the LQR (Q = I, R = I), the zero-order hold;
with poles placed for one input: Ackermann's gain, and of that loop the measures of the step response (of the closed
loop from its input to its first output, on 2 000 001 points) and the stability margins of the loop broken at the
input L(s) = K (sI - A)^-1 B; with several inputs and a stable A, the measures of the step response of A itself."""
import json, os
import numpy as np
import scipy
import scipy.linalg
import control as ct

HERE = os.path.dirname(os.path.abspath(__file__))


def mat(M):
    return np.atleast_2d(np.asarray(M, dtype=float)).tolist()


def cplx(zs):
    zs = sorted(np.asarray(zs, dtype=complex), key=lambda z: (round(z.real, 9), round(z.imag, 9)))
    return [[float(z.real), float(z.imag)] for z in zs]


def step_measures(A, B, C, D):
    sys = ct.ss(A, B, C, D)
    slowest = max(np.real(np.linalg.eigvals(A)))
    T = np.linspace(0, min(1e5, 12 / -slowest), 2_000_001)
    y = ct.step_response(sys, T).outputs
    final = float(ct.dcgain(sys))
    info = ct.step_info(y, T, yfinal=final, SettlingTimeThreshold=0.02, RiseTimeLimits=(0.1, 0.9))
    return {"final": final, "overshoot": float(info["Overshoot"]), "peakTime": float(info["PeakTime"]),
            "rise": float(info["RiseTime"]), "settling": float(info["SettlingTime"]), "dt": float(T[1] - T[0])}


def case(k):
    A, B, C, D = (np.array(k["sys"][x], dtype=float) for x in "ABCD")
    n, m, p = A.shape[0], B.shape[1], C.shape[0]
    G = ct.ss(A, B, C, D)
    out = {"name": k["name"], "eig": cplx(np.linalg.eigvals(A)), "expm": mat(scipy.linalg.expm(A)),
           "ctrb": int(np.linalg.matrix_rank(ct.ctrb(A, B))), "obsv": int(np.linalg.matrix_rank(ct.obsv(A, C)))}
    out["freq"] = []
    for w in [0.1, 1.0, 10.0]:
        F = np.atleast_2d(G(1j * w))
        out["freq"].append({"w": w, "re": mat(F.real), "im": mat(F.imag)})
    # the gain at s = 0 of each input-output pair (when A is invertible)
    invertible = abs(np.linalg.det(A)) > 1e-12 * max(1.0, np.abs(A).max()) ** n
    out["dcgain"] = mat(np.atleast_2d(ct.dcgain(G)).reshape(p, m)) if invertible else None
    K, S, E = ct.lqr(A, B, np.eye(n), np.eye(m))
    # the poles of the loop from the gain itself (the eigenvalues E that lqr returns are less accurate)
    out["lqr"] = {"K": mat(K), "P": mat(S), "poles": cplx(np.linalg.eigvals(A - B @ K))}
    Gd = ct.c2d(G, k["T"], "zoh")
    out["c2d"] = {"T": k["T"], "Ad": mat(Gd.A), "Bd": mat(Gd.B)}
    if k["poles"] is not None:
        poles = [complex(a, b) for a, b in k["poles"]]
        Kp = np.atleast_2d(np.real(np.asarray(ct.acker(A, B, poles))))
        out["place"] = {"K": mat(Kp)}
        Acl = A - B @ Kp
        out["step"] = step_measures(Acl, B, C[[0], :], D[[0], :])
        gm, pm, sm, wpc, wgc, wms = ct.stability_margins(ct.ss(A, B, Kp, [[0]]))
        out["margins"] = {"gm": float(20 * np.log10(gm)) if np.isfinite(gm) else None,
                          "wpc": float(wpc) if np.isfinite(wpc) else None,
                          "pm": float(pm) if np.isfinite(pm) else None,
                          "wgc": float(wgc) if np.isfinite(wgc) else None}
    elif max(np.real(np.linalg.eigvals(A))) < 0:
        out["step"] = step_measures(A, B[:, [0]], C[[0], :], D[[0]][:, [0]])
    return out


cases = json.load(open(os.path.join(HERE, "systems.json")))
values = {"versions": {"control": ct.__version__, "slycot": __import__("slycot").__version__,
                       "numpy": np.__version__, "scipy": scipy.__version__},
          "cases": [case(k) for k in cases]}
with open(os.path.join(HERE, "values.json"), "w") as f:
    json.dump(values, f, indent=1)
    f.write("\n")
print("wrote tests/reference/values.json:", ", ".join(k["name"] for k in cases))
