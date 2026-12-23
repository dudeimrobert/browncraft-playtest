"""Full quality build for Last Wick Refuge. Open Blender, Scripting tab, run this file.
Everything it writes stays in the LastWick folder. Your Cycles device setting is put back afterwards."""
import bpy, os, sys, time, traceback
HOME = os.path.join(os.path.expanduser('~'), '3D Objects', 'LastWick'); OUT = os.path.join(HOME, 'out'); os.makedirs(OUT, exist_ok=True)
os.environ.update(LASTWICK_AO='96', LASTWICK_OUT=OUT); os.environ.pop('LASTWICK_MAPS', None); sys.dont_write_bytecode = True
prefs = bpy.context.preferences.addons['cycles'].preferences; before = prefs.compute_device_type; used = {(d.name, d.type): d.use for d in prefs.devices}
class Tee:
    def __init__(s, f): s.f = f
    def write(s, t): sys.__stdout__ and sys.__stdout__.write(t); s.f.write(t); s.f.flush()
    def flush(s): pass
with open(os.path.join(OUT, 'build.log'), 'w', encoding='utf-8') as f:
    old = sys.stdout; sys.stdout = Tee(f)
    try:
        exec(compile(open(os.path.join(HOME, 'build.py'), encoding='utf-8').read(), 'build.py', 'exec'), {'LASTWICK_HOME': HOME, '__name__': '__main__'})
        exec(compile(open(os.path.join(HOME, 'present.py'), encoding='utf-8').read(), 'present.py', 'exec'), {'OUT': OUT, 'LASTWICK_RES': (1920, 1140), 'LASTWICK_SAMPLES': 192})
        print('ALL DONE')
    except Exception: traceback.print_exc(file=sys.stdout)
    finally:
        prefs.compute_device_type = before
        for d in prefs.devices:
            if (d.name, d.type) in used: d.use = used[(d.name, d.type)]
        sys.stdout = old
