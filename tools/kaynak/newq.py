import importlib.util, os
NEW = []
for f in ['newq_tur.py','newq_ilt.py','newq_ilk.py','newq_cog.py','newq_mix.py']:
    sp = importlib.util.spec_from_file_location(f[:-3], os.path.join(os.path.dirname(os.path.abspath(__file__)), f))
    m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
    for t, fo, ref, q, o, a, e in m.T:
        NEW.append((t, fo, ref, q, o, a, e))
