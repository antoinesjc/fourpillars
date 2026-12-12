import json, sys
from PIL import Image, ImageDraw, ImageFont
F='/tmp/fonts/'
A=json.load(open('/mnt/project-files/merch-mockups/zodiac/animals.json'))
ORDER=['rat','ox','tiger','rabbit','dragon','snake','horse','goat','monkey','rooster','dog','pig']
ZH='鼠牛虎兔龍蛇馬羊猴雞狗豬'
BR='子丑寅卯辰巳午未申酉戌亥'
def font(n,s): return ImageFont.truetype(F+n,int(s))
def bbox(g):
    xs=[x for r in g for x,c in enumerate(r) if c=='#']; ys=[y for y,r in enumerate(g) if '#' in r]
    return min(xs),min(ys),max(xs)+1,max(ys)+1
def animal(d,g,cx,cy,cell,ink):
    x0,y0,x1,y1=bbox(g); w=(x1-x0)*cell; h=(y1-y0)*cell
    ox=cx-w/2; oy=cy-h/2
    for y,r in enumerate(g):
        for x,c in enumerate(r):
            if c=='#':
                X=round(ox+(x-x0)*cell); Y=round(oy+(y-y0)*cell)
                d.rectangle([X,Y,round(ox+(x-x0+1)*cell)-1,round(oy+(y-y0+1)*cell)-1],fill=ink)
    return h
def text(d,s,cx,y,f,ink,track=0):
    # centered horizontally, top at y (using ink bbox)
    ws=[d.textbbox((0,0),ch,font=f) for ch in s]
    tot=sum(b[2]-b[0] for b in ws)+track*(len(s)-1)
    x=cx-tot/2
    for ch,b in zip(s,ws):
        d.text((x-b[0],y),ch,font=f,fill=ink,anchor='la'); x+=b[2]-b[0]+track
def vtext(d,s,cx,y,f,ink,pitch):
    for i,ch in enumerate(s):
        d.text((cx,y+i*pitch),ch,font=f,fill=ink,anchor='mt')

def twelve(W,H,width_frac,top_frac,ink,sub=None):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    gw=W*width_frac; pitch=gw/4; cell=pitch/16*0.62
    cy0=H*top_frac
    rowp=pitch*1.18
    f=font('serif400.ttf',cell*3.3)
    for i,a in enumerate(ORDER):
        c=i%4; r=i//4
        cx=W/2-gw/2+pitch*(c+.5); cy=cy0+r*rowp
        animal(d,A[a],cx,cy,cell,ink)
        text(d,ZH[i],cx,cy+cell*7.6,f,ink)
    return im

def goat(W,H,scale,top_frac,ink,red='#A33A2C'):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    cell=W*scale/16
    cy=H*top_frac
    h=animal(d,A['goat'],W/2,cy,cell,ink)
    y=cy+h/2+cell*3.2
    f=font('serif400.ttf',cell*2.9)
    text(d,'丁未',W/2,y,f,ink,track=cell*1.6)
    y2=y+cell*4.6
    fm=font('mont300.ttf',cell*0.95)
    text(d,'2027',W/2,y2,fm,ink,track=cell*0.9)
    # small seal 火
    s=cell*2.0; sx=W/2+cell*7.2; sy=cy+h/2-s
    d.rectangle([sx,sy,sx+s,sy+s],fill=red)
    fs=font('serif600.ttf',s*0.72)
    d.text((sx+s/2,sy+s/2),'火',font=fs,fill='#FAF8F3' if ink!='#FAF8F3' else '#1E1E1E',anchor='mm')
    return im

def mark(W,H,bar_h,cx,top,ink,label=True):
    # four pillars logo (bars 12 wide, gaps 10, heights 61,85,42,73 of 85)
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    u=bar_h/85; widths=12*u; xs=[0,22,44,66]; hs=[61,85,42,73]
    total=78*u; x0=cx-total/2; base=top+bar_h
    for x,h in zip(xs,hs):
        d.rectangle([x0+x*u,base-h*u,x0+x*u+widths,base],fill=ink)
    if label:
        f=font('serif400.ttf',bar_h*0.34)
        text(d,'四柱八字',cx,base+bar_h*0.42,f,ink,track=bar_h*0.22)
    return im

def elements(W,H,ink,red='#A33A2C'):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    s=W*0.085; f=font('serif400.ttf',s)
    chars='木火土金水'
    pitch=s*1.9; y0=H*0.46-pitch*2
    for i,ch in enumerate(chars):
        y=y0+i*pitch
        d.text((W/2,y),ch,font=f,fill=red if ch=='火' else ink,anchor='mm')
    # thin rules
    lw=max(2,int(W/1600))
    d.line([(W/2-s*1.6,y0-pitch*0.9),(W/2+s*1.6,y0-pitch*0.9)],fill=ink,width=lw)
    d.line([(W/2-s*1.6,y0+pitch*4.9),(W/2+s*1.6,y0+pitch*4.9)],fill=ink,width=lw)
    return im

if __name__=='__main__':
    INK='#1A1A18'; IVORY='#ECE7DC'
    T=(3745,4248); P=(4800,6000)
    out='/tmp/merch/out/'
    twelve(*T,0.62,0.12,INK).save(out+'twelve_tee_ink.png')
    twelve(*T,0.62,0.12,IVORY).save(out+'twelve_tee_ivory.png')
    twelve(*P,0.62,0.25,INK).save(out+'twelve_poster.png')
    goat(*T,0.25,0.14,INK).save(out+'goat_tee_ink.png')
    goat(*T,0.25,0.14,IVORY).save(out+'goat_tee_ivory.png')
    goat(*P,0.28,0.36,INK).save(out+'goat_poster.png')
    # left-chest mark: tee canvas, mark at left chest (wearer's left = viewer's right)
    mark(*T,330,T[0]*0.72,380,INK).save(out+'mark_tee_ink.png')
    mark(*T,330,T[0]*0.72,380,IVORY).save(out+'mark_tee_ivory.png')
    mark(3600,3600,1150,1800,1000,INK).save(out+'mark_tote.png')
    elements(*P,INK).save(out+'elements_poster.png')
