"""Add Morph transitions (fade fallback) and automatic fade-in builds to every slide."""
import re, sys, zipfile, shutil

SRC, DST = sys.argv[1], sys.argv[2]
TRANS = ('<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">'
         '<mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159">'
         '<p:transition spd="slow"><p159:morph option="byObject"/></p:transition></mc:Choice>'
         '<mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>')

def effect(cid, spid, delay, first):
    node = 'afterEffect' if first else 'withEffect'
    return (f'<p:par><p:cTn id="{cid}" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" grpId="0" nodeType="{node}">'
            f'<p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst>'
            f'<p:set><p:cBhvr><p:cTn id="{cid+1}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>'
            f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr>'
            f'<p:to><p:strVal val="visible"/></p:to></p:set>'
            f'<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="{cid+2}" dur="450"/>'
            f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl></p:cBhvr></p:animEffect></p:childTnLst></p:cTn></p:par>')

def timing(targets):
    effs, cid = [], 5
    # a left-to-right sweep, like the harvester passing: delay follows each shape's x
    order = sorted(targets, key=lambda t: (t[2], t[3]))
    for i, (spid, _, xe, ye) in enumerate(order):
        delay = round(xe / 12192000 * 2400)
        effs.append(effect(cid, spid, delay, i == 0)); cid += 3
    bld = ''.join(f'<p:bldP spid="{s}" grpId="0" animBg="1"/>' for s, kind, *_ in targets if kind == 'sp')
    return ('<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
            '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
            '<p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>'
            '<p:par><p:cTn id="4" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
            + ''.join(effs) +
            '</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>'
            '</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
            '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
            '</p:childTnLst></p:cTn></p:par></p:tnLst>'
            + (f'<p:bldLst>{bld}</p:bldLst>' if bld else '') + '</p:timing>')

zin = zipfile.ZipFile(SRC)
zout = zipfile.ZipFile(DST, 'w', zipfile.ZIP_DEFLATED)
for item in zin.infolist():
    data = zin.read(item.filename)
    if re.fullmatch(r'ppt/slides/slide\d+\.xml', item.filename):
        x = data.decode('utf8')
        assert '<p:transition' not in x and '<p:timing' not in x
        targets = []
        for m in re.finditer(r'<p:(sp|pic|graphicFrame)>(.*?)</p:\1>', x, re.S):
            kind, body = m.group(1), m.group(2)
            nm = re.search(r'<p:cNvPr id="(\d+)" name="([^"]*)"', body)
            if not nm or '<p:ph' in body: continue
            name = nm.group(2)
            if name.startswith('static-') or name == '!!harvester': continue
            off = re.search(r'<a:off x="(\d+)" y="(\d+)"', body)
            targets.append((nm.group(1), kind, int(off.group(1)) if off else 0, int(off.group(2)) if off else 0))
        x = x.replace('</p:sld>', TRANS + (timing(targets) if targets else '') + '</p:sld>')
        print(item.filename, len(targets), 'builds')
        data = x.encode('utf8')
    zout.writestr(item, data)
zout.close()
