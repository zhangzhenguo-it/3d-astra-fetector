"""Prepare SPICE camera geometry for Juno's seventh perijove. No pixel processing.
Inputs are the RDR labels and NAIF kernels in .work/raw. One row per spin step.
"""
from pathlib import Path
import re
import spiceypy as sp

raw = Path('.work/raw')
kernels = ['naif0012.tls', 'pck00010.tpc', 'JNO_SCLKSCET.00213.tsc',
           'juno_v12.tf', 'juno_junocam_v03.ti', 'spk_rec_170608_170728_170803.bsp',
           'juno_sc_rec_170710_170711_v01.bc']
for kernel in kernels:
    sp.furnsh(str(raw / kernel))


def parameter(name, band=1):
    return sp.gdpool(f'INS-6150{band}_{name}', 0, 1)[0]


# Residual start bias (seconds) from the two limbs of the scan.
for number, offset in [(59, -.0022), (60, -.0112), (61, .0102), (62, -.0223)]:
    stem = f'JNCR_2017192_07C{number:05d}_V01'
    label = (raw / (stem + '.LBL')).read_text()
    fields = dict(re.findall(r'^\s*(\w+)\s*=\s*(\S+)', label, re.MULTILINE))
    assert fields['LINE_SAMPLES'] == '1648' and fields['SAMPLE_BITS'] == '16'
    assert fields['SAMPLE_TYPE'] == 'UNSIGNED_INTEGER'
    assert "('BLUE', 'GREEN', 'RED')" in label
    n = int(fields['LINES']) // 384
    start = sp.str2et(fields['START_TIME']) + parameter('START_TIME_BIAS') + offset
    dt = float(fields['INTERFRAME_DELAY']) + parameter('INTERFRAME_DELTA')
    with Path(f'.work/pj{number}.txt').open('w') as out:
        print(stem, n, file=out)
        print(parameter('FOCAL_LENGTH') / parameter('PIXEL_SIZE'), parameter('DISTORTION_K1'),
              parameter('DISTORTION_K2'), parameter('DISTORTION_X'),
              *(parameter('DISTORTION_Y', k) for k in (1, 2, 3)), file=out)
        for k in range(n):
            et = start + k * dt
            viewpoint = sp.spkpos('JUNO', et, 'IAU_JUPITER', 'NONE', 'JUPITER')[0]
            sunlight = sp.spkpos('SUN', et, 'IAU_JUPITER', 'NONE', 'JUPITER')[0]
            rotation = sp.pxform('IAU_JUPITER', 'JUNO_JUNOCAM', et)
            print(*viewpoint, *sp.vhat(sunlight), *rotation.flatten(), file=out)
