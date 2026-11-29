"""Sort the Fry Instant Words by phonics stage, matching the Learning Folk reading path.

Each word is aligned letter-by-letter against its CMU Pronouncing Dictionary pronunciation
using a grapheme inventory. Every grapheme has the stage at which it is taught:

  2  single consonants, short vowels, floss (ff ll ss zz), x, qu          (Mini-Book Tier 2)
  3  digraphs (sh ch th wh ck ng nk), welded -all, and consonant blends  (Tier 3)
  4  silent-e, vowel teams, r-controlled, long vowels, soft c/g, tch,
     dge, ph, kn, wr, s=/z/                                              (Tier 4)
  5  more than one syllable, suffixes, contractions                      (Tier 5)

A word's stage is the highest stage among its graphemes. A word that cannot be aligned with
regular graphemes is a heart word; its irregular part is marked. Heart words are placed in the
stage where children usually need them, by Fry rank.
"""
import json, re, sys
from functools import lru_cache
import cmudict

CMU = cmudict.dict()
VOWELS = {'AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW'}
LONG = {'EY', 'IY', 'AY', 'OW', 'UW'}

# grapheme -> list of (phones, stage, tag)
G = {}
def add(g, phones, stage, tag=''):
    G.setdefault(g, []).append((tuple(phones.split()) if phones else (), stage, tag))

# Stage 2
for g, p in dict(b='B', d='D', f='F', h='HH', j='JH', k='K', l='L', m='M', n='N', p='P', r='R',
                 s='S', t='T', v='V', w='W', y='Y', z='Z').items():
    add(g, p, 2)
add('c', 'K', 2); add('g', 'G', 2); add('x', 'K S', 2); add('qu', 'K W', 2)
for g, p in dict(ff='F', ll='L', ss='S', zz='Z', dd='D', gg='G', nn='N', tt='T', bb='B', pp='P', rr='R', mm='M').items():
    add(g, p, 2)
add('a', 'AE', 2, 'short'); add('e', 'EH', 2, 'short'); add('i', 'IH', 2, 'short')
add('o', 'AA', 2, 'short'); add('o', 'AO', 2, 'short'); add('u', 'AH', 2, 'short')
# Stage 3
add('sh', 'SH', 3); add('ch', 'CH', 3); add('th', 'TH', 3); add('th', 'DH', 3)
add('wh', 'W', 3); add('wh', 'HH W', 3); add('ck', 'K', 3); add('ng', 'NG', 3)
add('n', 'NG', 3, 'nk')  # n before k/g: think, bank
add('all', 'AO L', 3); add('al', 'AO L', 3)
# Stage 4
for v, p in dict(a='EY', e='IY', i='AY', o='OW', u='UW').items():
    add(v, p, 4, 'long')
add('u', 'Y UW', 4, 'long'); add('y', 'AY', 4, 'long')
for g, p in [('ai', 'EY'), ('ay', 'EY'), ('ee', 'IY'), ('ea', 'IY'), ('ea', 'EH'), ('oa', 'OW'),
             ('oe', 'OW'), ('igh', 'AY'), ('ie', 'IY'), ('ie', 'AY'), ('ue', 'UW'), ('ew', 'UW'),
             ('ew', 'Y UW'), ('oo', 'UW'), ('oo', 'UH'), ('ou', 'AW'), ('ow', 'AW'), ('ow', 'OW'),
             ('oi', 'OY'), ('oy', 'OY'), ('au', 'AO'), ('aw', 'AO'), ('ey', 'EY'), ('ei', 'EY')]:
    add(g, p, 4, 'team')
for g, p in [('ar', 'AA R'), ('er', 'ER'), ('ir', 'ER'), ('ur', 'ER'), ('or', 'AO R'),
             ('or', 'ER'), ('ear', 'ER'), ('ear', 'IH R'), ('eer', 'IH R'), ('air', 'EH R'),
             ('are', 'EH R'), ('ore', 'AO R'), ('oor', 'AO R'), ('our', 'AO R'), ('our', 'AW ER'),
             ('our', 'AW R'), ('ar', 'AO R')]:
    add(g, p, 4, 'r')
add('c', 'S', 4, 'soft'); add('g', 'JH', 4, 'soft'); add('s', 'Z', 4)
add('tch', 'CH', 4); add('dge', 'JH', 4); add('ph', 'F', 4); add('kn', 'N', 4)
add('wr', 'R', 4); add('mb', 'M', 4); add('wh', 'HH', 4); add('ck', 'K', 4)
add('e', '', 4, 'silent-e')
# Stage 5 (only in words of 2+ syllables)
for g, p in [('tion', 'SH AH N'), ('sion', 'ZH AH N'), ('sion', 'SH AH N'), ('ture', 'CH ER'),
             ('le', 'AH L'), ('ous', 'AH S'), ('y', 'IY'), ('ey', 'IY'), ('s', 'ZH'), ('x', 'G Z'), ('cc', 'K'), ('ci', 'SH'), ('ti', 'SH')]:
    add(g, p, 5, 'multi')
for v in ['a', 'e', 'i', 'o', 'u', 'y', 'ai', 'ou', 'io', 'ia', 'ea']:
    for p in ['AH', 'IH', 'IY', 'ER', 'UH']:
        add(v, p, 5, 'unstressed')
for v in ['er', 'ar', 'or', 'ur', 'ir', 're']:
    add(v, 'ER', 5, 'unstressed')
add('o', 'OW', 5, 'multi')
# Suffixes and ch=/k/ are stage 5 in any word
for g, p in [('ed', 'D'), ('ed', 'T'), ('ed', 'IH D'), ('ed', 'AH D'), ('es', 'IH Z'), ('es', 'AH Z'), ('ch', 'K')]:
    add(g, p, 5, 'suffix')

MAXG = max(len(g) for g in G)
IRREG_COST = 100

def key(c):
    return (sum(1 for u in c[2] if u[3]), c[1], c[0])

def strip(ph):
    return re.sub(r'\d', '', ph)

def align(word, pron):
    """Return (cost, stage, units) for the cheapest alignment. units: [(graph, phones, stage, irregular)]."""
    letters = word
    phones = [strip(p) for p in pron]
    stress = [p[-1] if p[-1].isdigit() else '' for p in pron]
    syll = sum(1 for p in phones if p in VOWELS)
    n, m = len(letters), len(phones)

    @lru_cache(maxsize=None)
    def go(i, j, long_vowel, soft_prev):
        if i == n and j == m:
            return (0, 0, ())
        best = None
        for L in range(1, MAXG + 1):
            g = letters[i:i + L]
            if len(g) < L:
                break
            for (ph, stage, tag) in G.get(g, []):
                k = len(ph)
                if tuple(phones[j:j + k]) != ph:
                    continue
                if tag in ('unstressed', 'multi') and syll < 2:
                    continue
                if tag == 'unstressed' and not any(s == '0' for s in stress[j:j + k]):
                    continue
                if tag == 'nk' and not (i + 1 < n and letters[i + 1] in 'kg'):
                    continue
                if tag == 'soft' and not (i + 1 < n and letters[i + 1] in 'eiy'):
                    continue
                if tag == 'short' and i + 1 < n and letters[i + 1] == 'r' and (i + 2 >= n or letters[i + 2] not in 'aeiouy'):
                    continue  # vowel + r closing the syllable is r-controlled, not short
                if tag == 'silent-e':
                    # final e (or before a final s/d) after a long vowel (VCe), soft c/g, or s/z (house, horse)
                    tail = letters[i + 1:]
                    if tail not in ('', 's', 'd'):
                        continue
                    prev = letters[i - 1] if i else ''
                    ok = long_vowel or soft_prev or prev in 'sz'
                    if prev == 'v' and not long_vowel and i >= 2 and letters[i - 2] not in 'aeiou':
                        ok = True  # serve, solve: e keeps v off the end of the word
                    if not ok:
                        continue
                if tag == 'long' and k and ph[-1] in LONG and g in 'aeiou' and syll == 1:
                    pass
                lv = (k > 0 and ph[-1] in LONG) or (long_vowel and not any(p in VOWELS for p in ph))
                sp = tag == 'soft' or g == 'dge'
                rest = go(i + L, j + k, lv, sp)
                if rest is None:
                    continue
                cost = rest[0] + stage
                cand = (cost, max(stage, rest[1]), ((g, ph, stage, False),) + rest[2])
                if best is None or key(cand) < key(best):
                    best = cand
        # irregular fallback: 1-3 letters for 0-2 phones
        for L in range(1, 4):
            g = letters[i:i + L]
            if len(g) < L:
                break
            for k in range(0, 3):
                if j + k > m or (k == 0 and L > 2):
                    continue
                rest = go(i + L, j + k, False, False)
                if rest is None:
                    continue
                cand = (rest[0] + IRREG_COST, max(9, rest[1]), ((g, tuple(phones[j:j + k]), 9, True),) + rest[2])
                if best is None or key(cand) < key(best):
                    best = cand
        return best

    return go(0, 0, False, False), syll

def blend_stage(units):
    """Two consonant sounds side by side from separate letters = a blend (stage 3)."""
    cons = []
    for g, ph, st, irr in units:
        if not ph:
            continue
        cons.append(all(p not in VOWELS for p in ph) and g not in ('x', 'qu'))
    for a, b in zip(cons, cons[1:]):
        if a and b:
            return 3
    return 2

HEART_ALWAYS = {'is', 'as', 'has', 'his', 'a', 'the', 'i', 'your'}

def classify(word):
    raw = word.replace('’', "'")
    key = raw.lower()
    letters = re.sub(r"[^a-z]", '', key)
    prons = CMU.get(key) or CMU.get(letters) or []
    contraction = "'" in key
    best = None
    for pron in prons:
        res, syll = align(letters, pron)
        if res is None:
            continue
        cost, stage, units = res
        irregular = any(u[3] for u in units)
        if not irregular:
            stage = max(stage, blend_stage(units))
            if syll >= 2 or contraction:
                stage = 5
        cand = (sum(1 for u in units if u[3]), stage, cost, units, syll)
        if best is None or cand[:3] < best[:3]:
            best = cand
    if best is None:
        return {'word': raw, 'stage': None, 'heart': True, 'units': [], 'note': 'no pronunciation'}
    nirr, stage, cost, units, syll = best
    heart = nirr > 0 or key in HEART_ALWAYS
    return {'word': raw, 'stage': None if heart else stage, 'heart': heart, 'syll': syll,
            'units': [{'g': g, 'p': ' '.join(ph), 'irregular': irr} for g, ph, st, irr in units]}

if __name__ == '__main__':
    data = json.load(open(sys.argv[1]))
    words = [x['word'] for x in data['first']] + data['rest']
    seen, out = set(), []
    for rank, w in enumerate(words, 1):
        k = w.lower().replace('’', "'")
        if k in seen:
            continue
        seen.add(k)
        r = classify(w)
        r['rank'] = rank
        # Heart words go where children meet them: by Fry rank band
        r['pathStage'] = r['stage'] if not r['heart'] else (2 if rank <= 100 else 3 if rank <= 300 else 4 if rank <= 600 else 5)
        out.append(r)
    json.dump(out, open(sys.argv[2], 'w'), indent=1)
    from collections import Counter
    print('words', len(out))
    print('decodable by stage', sorted(Counter(r['stage'] for r in out if not r['heart']).items()))
    print('heart words', sum(r['heart'] for r in out))
    print('path stage', sorted(Counter(r['pathStage'] for r in out).items()))
