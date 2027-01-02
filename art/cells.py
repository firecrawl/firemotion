# /// script
# dependencies = ["fonttools==4.69.1"]
# ///
"""uv run art/cells.py fonts/FiremotionCells.ttf

Makes fonts/FiremotionCells.ttf: 256 letters, every way to fill a block four cells wide and two high."""
import sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
C=250
names=['.notdef']+[f'b{i:02X}' for i in range(256)]
fb=FontBuilder(1000,isTTF=True); fb.setupGlyphOrder(names)
fb.setupCharacterMap({0x2800+i:f'b{i:02X}' for i in range(256)})
g={}
for n,bits in zip(names,[0,*range(256)]):
    pen=TTGlyphPen(None)
    for row in range(2):
        x=0
        while x<4:
            e=x
            while e<4 and bits>>(row*4+e)&1: e+=1
            if e>x:
                y=500-row*C
                for i,p in enumerate([(x*C,y-C),(x*C,y),(e*C,y),(e*C,y-C)]): (pen.lineTo if i else pen.moveTo)(p)
                pen.closePath()
            x=max(e,x+1)
    g[n]=pen.glyph()
fb.setupGlyf(g); T=fb.font['glyf']; fb.setupHorizontalMetrics({n:(1000,getattr(T[n],'xMin',0) or 0) for n in names}); fb.setupHorizontalHeader(ascent=500,descent=-731)
fb.setupNameTable(dict(familyName='Firemotion Cells',styleName='Regular',copyright='Firemotion, MIT'))
fb.setupOS2(sTypoAscender=500,sTypoDescender=-731,usWinAscent=500,usWinDescent=731); fb.setupPost(); fb.save(sys.argv[1])
