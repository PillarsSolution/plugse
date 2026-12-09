import math, os, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
OUT=sys.argv[1]
PJS=TTFont('/tmp/fonts/PJS800.ttf'); INT=TTFont('/tmp/fonts/Inter600.ttf')
def text_path(font,text,size,track_em,x,y):
    gs=font.getGlyphSet(); cmap=font.getBestCmap(); upm=font['head'].unitsPerEm; hmtx=font['hmtx']
    s=size/upm; pen=SVGPathPen(gs); cx=x
    for i,ch in enumerate(text):
        gn=cmap[ord(ch)]
        tp=TransformPen(pen,(s,0,0,-s,cx,y)); gs[gn].draw(tp)
        cx+=hmtx[gn][0]*s + (track_em*size if i<len(text)-1 else 0)
    return pen.getCommands(), cx-x
def pt(cx,cy,r,deg):
    a=math.radians(deg); return round(cx+r*math.cos(a),2), round(cy-r*math.sin(a),2)
def symbol(n,o,dx=0,dy=0,small=False):
    os_=o if isinstance(o,(list,tuple)) else (o,o,o)
    g=f'<g transform="translate({dx} {dy})"><circle cx="13.5" cy="9" r="6" fill="{n}"/><rect x="8" y="19" width="11" height="39" rx="5.5" fill="{n}"/><path d="M28 16 A12 12 0 0 0 28 40" fill="none" stroke="{n}" stroke-width="9"/>'
    for i,(r,sw) in enumerate([(13,9),(22,7)] if small else [(13,7),(20,5),(27,4)]):
        x1,y1=pt(28,28,r,60); x2,y2=pt(28,28,r,-60)
        g+=f'<path d="M{x1} {y1} A{r} {r} 0 0 1 {x2} {y2}" fill="none" stroke="{os_[i]}" stroke-width="{sw}" stroke-linecap="round"/>'
    return g+'</g>'
COLORS={
 'cor':('#0B1F3A',('#EA580C','#F08A55','#F6B492'),'#0B1F3A','#C2410C'),
 'negativo':('#FFFFFF',('#FB923C','#FDBA74','#FED7AA'),'#FFFFFF','#FDBA74'),
 'mono-azul':('#0B1F3A','#0B1F3A','#0B1F3A','#0B1F3A'),
 'mono-branco':('#FFFFFF','#FFFFFF','#FFFFFF','#FFFFFF'),
}
DESC={'sem-descritor':None,'conectando-talentos':'CONECTANDO TALENTOS','gente-certa-vaga-certa':'GENTE CERTA, VAGA CERTA'}
def svg(w,h,body,title):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {round(w,1)} {round(h,1)}" role="img" aria-label="{title}"><title>{title}</title>{body}</svg>\n'
os.makedirs(OUT,exist_ok=True)
WM=47
for cname,(n,o,t,d) in COLORS.items():
    # symbol only
    open(f'{OUT}/plugse-simbolo-{cname}.svg','w').write(svg(52,58,symbol(n,o,-6,-3),'Plugse'))
    open(f'{OUT}/plugse-favicon-{cname}.svg','w').write(svg(52,58,symbol(n,o,-6,-3,True),'Plugse'))
    for dname,desc in DESC.items():
        # horizontal
        wp,ww=text_path(PJS,'plugse',WM,-0.045,57,40)
        body=symbol(n,o,0,0)+f'<path d="{wp}" fill="{t}"/>'
        width=57+ww+4; height=64
        if desc:
            dp,dw=text_path(INT,desc,8.6,0.08,59,61)
            body+=f'<path d="{dp}" fill="{d}"/>'; width=max(width,59+dw+4); height=66
        open(f'{OUT}/plugse-horizontal-{dname}-{cname}.svg','w').write(svg(width,height,f'<g transform="translate(-6 0)">{body}</g>',f'Plugse{" — "+desc.capitalize() if desc else ""}'))
        # vertical
        wp,ww=text_path(PJS,'plugse',WM,-0.045,0,0)
        W=max(ww, 0)
        dw=0
        if desc:
            dp0,dw=text_path(INT,desc,8.6,0.08,0,0)
        W=max(ww,dw)+8
        body=symbol(n,o,W/2-26-0,0)
        wp,_=text_path(PJS,'plugse',WM,-0.045,(W-ww)/2,100)
        body+=f'<path d="{wp}" fill="{t}"/>'; height=114
        if desc:
            dp,_=text_path(INT,desc,8.6,0.08,(W-dw)/2,126); body+=f'<path d="{dp}" fill="{d}"/>'; height=132
        open(f'{OUT}/plugse-vertical-{dname}-{cname}.svg','w').write(svg(W,height,body,f'Plugse{" — "+desc.capitalize() if desc else ""}'))
# app icon
for cname,bg,(n,o) in [('azul','#0B1F3A',('#FFFFFF',('#FB923C','#FDBA74','#FED7AA'))),('laranja','#EA580C',('#FFFFFF',('#0B1F3A','#0B1F3A','#0B1F3A')))]:
    body=f'<rect width="64" height="64" rx="15" fill="{bg}"/>'+f'<g transform="translate(14.5 10.5) scale(0.7)">{symbol(n,o,0,0)}</g>'
    open(f'{OUT}/plugse-app-icon-{cname}.svg','w').write(svg(64,64,body,'Plugse'))
print(len(os.listdir(OUT)))
