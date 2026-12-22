"""Three of the sixty drawings were abandoned halfway. Each gives way to the next one in the same order of chance; judged by eye, not by what the network says."""
import json
from net import HERE, WORDS
from export_net import CODE
BROKEN = {'cat': 0, 'sword': 0, 'star': 0}
f = CODE / 'drawings.json'; d = json.loads(f.read_text('utf8'))
for w, k in BROKEN.items(): d[w][k] = json.loads((HERE / 'data' / f'spare-{WORDS.index(w)}.json').read_text())[0]
f.write_text('{\n' + ',\n'.join(f'{json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in d.items()) + '\n}\n', 'utf8', newline='\n')
