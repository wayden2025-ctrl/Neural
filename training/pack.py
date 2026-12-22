"""Pack tensors as int16 + per-tensor scale, base64. src/engine/tensors.ts unpacks this."""
import base64, json
import numpy as np

def pack(state):
    out, quant = {}, {}
    for k, v in state.items():
        a = v.detach().cpu().numpy().astype(np.float32)
        s = float(np.abs(a).max()) / 32767 or 1.0
        q = np.round(a / s).astype('<i2')
        out[k] = {"shape": list(a.shape), "scale": s, "data": base64.b64encode(q.tobytes()).decode()}
        quant[k] = q.astype(np.float32) * s
    return out, quant

def dump(path, obj):
    with open(path, 'w') as f: json.dump(obj, f, separators=(',', ':'))
