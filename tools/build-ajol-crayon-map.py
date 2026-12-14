"""Regenerate the hand-inked A'jol map: python3 tools/build-ajol-crayon-map.py."""
from pathlib import Path
from random import Random
from math import sin, hypot
from PIL import Image, ImageDraw, ImageFont, ImageOps

W, H = 1230, 848
rng = Random(1192384)
out = Path(__file__).resolve().parents[1] / 'assets/ajol/wayfarer-map.webp'
fontpath = '/usr/share/fonts/truetype/artifacts/caveat/Caveat_700Bold.ttf'
img = Image.new('RGB', (W, H))
paper = (220, 178, 120)
brown = (79, 46, 33)
sage = (81, 110, 74)
teal = (56, 108, 111)
rust = (162, 69, 47)
indigo = (84, 78, 123)
ochre = (156, 99, 50)
ink = (64, 41, 32)
torn = [(7,9),(215,6),(456,11),(722,8),(986,11),(1218,6),
        (1225,91),(1220,346),(1227,567),(1217,731),(1224,838),
        (1037,842),(840,837),(605,841),(483,840),(378,846),(249,837),(13,840),
        (6,700),(11,603),(8,400),(4,315),(9,202)]
outline=Image.new('1',(W,H));ImageDraw.Draw(outline).polygon(torn,fill=1)
outline_px=outline.load()
paper_px=img.load()
for y in range(H):
    for x in range(W):
        if not outline_px[x,y]:
            continue
        v = rng.gauss(0, 4.5) + 3*sin((x+10*sin(y*.021))*.029) + 2*sin(y*.26) + 1.5*sin(y*.84)
        edge = max(0, 1-min(x,y,W-x,H-y)/33)
        paper_px[x,y] = tuple(round(c+v-edge*b) for (c,b) in zip(paper,(31,36,35)))
d = ImageDraw.Draw(img, 'RGBA')
for i in range(22000):
    x,y=rng.randrange(14,W-14),rng.randrange(14,H-14)
    if not outline_px[x,y]: continue
    d.line((x,y,x+rng.randint(0,6),y+rng.choice((-1,0,0,0,1))),fill=rng.choice(((108,74,48,28),(247,222,162,43))),width=1)

def wax(pts, color, width=5, mass=.84):
    """Drag an irregular, semi-opaque pastel core and leave broken crumbs at its edges."""
    for j,(a,b) in enumerate(zip(pts,pts[1:])):
        length=hypot(a[0]-b[0],a[1]-b[1])
        n=max(1,round(length/7.6))
        p=[(a[0]+(b[0]-a[0])*i/n+rng.uniform(-1.35,1.35),a[1]+(b[1]-a[1])*i/n+rng.uniform(-1.35,1.35)) for i in range(n+1)]
        for p1,p2 in zip(p,p[1:]):
            d.line((*p1,*p2),fill=(*color,round(255*mass*rng.uniform(.64,1))),width=max(1,round(width*rng.uniform(.78,1.14))))
        for _ in range(round(n*width*.76)):
            f=rng.random();jitter=width*.85
            x=a[0]+(b[0]-a[0])*f+rng.gauss(0,jitter*.36)
            y=a[1]+(b[1]-a[1])*f+rng.gauss(0,jitter*.36)
            d.line((x,y,x+rng.uniform(.9,4),y+rng.uniform(-1,1)),fill=(*color,rng.randint(38,116)),width=rng.choice((1,1,1,2)))

def fill_crayon(pts,color,spacing=9,angle=.22):
    # A clipped patch of long, overlapping hatching, just like turned crayon.
    mask=Image.new('1',(W,H)); ImageDraw.Draw(mask).polygon(pts,fill=1)
    old=img.copy()
    l,t,r,b=mask.getbbox()
    for y in range(t-round((r-l)*abs(angle))-13,b+14,spacing):
        wax([(l,y),(r,y+(r-l)*angle)],color,rng.randint(7,11),.22)
    img.paste(old,(0,0),ImageOps.invert(mask.convert('L')))

def land(pts,color):
    fill_crayon(pts,color)
    wax(pts+[pts[0]],color,4,.67)

def label(x,y,word,size=40,color=ink):
    f=ImageFont.truetype(fontpath,size)
    mask=Image.new('L',(W,H)); a=ImageDraw.Draw(mask)
    xx=x
    for letter in word:
        a.text((xx,y+rng.randint(-2,2)),letter,font=f,fill=255,stroke_width=0)
        xx+=f.getlength(letter)*rng.uniform(.98,1.02)
    # Speckled pigment with some clean paper showing through the bold hand.
    bb=mask.getbbox()
    px=mask.load()
    for yy in range(bb[1],bb[3]):
        for x2 in range(bb[0],bb[2]):
            if px[x2,yy]:
                px[x2,yy]=round(px[x2,yy]*rng.uniform(.65,.99)*(rng.uniform(.19,.52) if rng.random()<.105 else 1))
    img.paste((*color,255),(0,0),mask)

def tree(x,y,k=1,c=sage):
    def S(coords,w=4):
        wax([(x+a*k,y+b*k) for a,b in coords],c,w)
    S([(-15,12),(-4,-5),(1,-20),(15,9),(8,8),(18,22),(-20,22),(-10,10),(-15,12)])
    S([(0,23),(-2,33)],5)

def willow(x,y,k=1):
    def S(coords,w=5): wax([(x+a*k,y+b*k) for a,b in coords],sage,w)
    S([(-29,14),(-18,-12),(-4,-19),(9,-20),(24,-8),(28,4),(26,23)])
    S([(1,-16),(-8,-5),(-13,6),(-16,19)]);S([(9,-16),(14,1),(15,12),(13,23)])
    wax([(x+4*k,y-15*k),(x+2*k,y+9*k),(x+6*k,y+33*k),(x+13*k,y+35*k)],brown,5)

def wave(x,y,k=1,c=teal):
    wax([(x+(i*8)*k,y+sin(i*1.27)*4*k) for i in range(8)],c,3,.67)

def mountain(x,y,k=1,c=indigo):
    wax([(x-39*k,y+22*k),(x-12*k,y-29*k),(x+4*k,y-14*k),
         (x+18*k,y-41*k),(x+45*k,y+25*k),(x-39*k,y+22*k)],c,5)
    wax([(x-22*k,y-8*k),(x-13*k,y-2*k),(x-6*k,y-11*k)],c,3)
    wax([(x+7*k,y-25*k),(x+18*k,y-19*k),(x+25*k,y-26*k)],c,3)

def ember(x,y):
    wax([(x-37,y+24),(x-17,y-21),(x-4,y-14),(x+10,y-18),(x+34,y+23),(x-37,y+24)],rust,7)
    wax([(x-6,y-14),(x-12,y-1),(x+1,y+11),(x-5,y+25)],rust,5)
    wax([(x-8,y-28),(x-15,y-38),(x-7,y-49)],rust,3)
    wax([(x+13,y-27),(x+22,y-37),(x+14,y-49)],rust,3)
    wax([(x-24,y-32),(x-30,y-37)],rust,4)

def dash(points,color=ochre):
    for a,b in zip(points,points[1:]):
        n=max(1,round(hypot(b[0]-a[0],b[1]-a[1])/22))
        for i in range(n):
            f=i/n; g=(i+.56)/n
            wax([(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f),
                 (a[0]+(b[0]-a[0])*g,a[1]+(b[1]-a[1])*g)],color,5,.78)

# Add eroded, slightly offset creases before laying down inhabited bits.
for x in (397,814):
    wax([(x,16),(x-3,199),(x+4,452),(x-6,709),(x-1,833)],(122,84,53),2,.26)
    wax([(x+5,14),(x+3,204),(x+9,451),(x-2,718),(x+4,830)],(252,211,150),2,.39)
wax([(23,418),(102,415),(396,419),(809,414),(1195,418)],(129,93,59),2,.24)
# Broken frame and childlike hand lettered title.
wax([(44,717),(32,211),(39,32),(213,30),(350,34)],brown,5,.55)
wax([(657,35),(931,40),(1169,30),(1196,50),(1198,242)],brown,5,.55)
wax([(1192,376),(1197,708),(1177,794),(919,810),(779,805)],brown,5,.55)
wax([(451,815),(52,801),(47,774)],brown,5,.55)
label(71,39,'My Brown Map',95,ink)
wax([(86,143),(229,146),(377,138),(544,141)],rust,7)
label(87,150,'sketch only / not to scale',40,brown)
# Compass doodle.
cx,cy=1090,133
wax([(cx,cy-46),(cx+14,cy-11),(cx+45,cy+1),(cx+14,cy+9),(cx,cy+40),(cx-10,cy+12),
     (cx-44,cy+1),(cx-10,cy-9),(cx,cy-46)],brown,4)
wax([(cx,cy),(cx,cy-45),(cx-10,cy-10),(cx,cy)],rust,4)
label(cx-14,43,'N',43,rust)

# Three expedition sites, plus the Stillwater port; scale and relative positions are intentionally sketches.
land([(57,537),(117,495),(189,511),(241,478),(331,483),(375,506),(433,489),(477,543),
      (467,630),(416,655),(413,710),(349,736),(307,717),(222,763),(140,751),(67,708),(83,646),(52,618)],sage)
land([(391,261),(465,235),(527,255),(603,225),(668,246),(684,304),(634,333),
      (648,389),(599,429),(506,411),(463,426),(412,394),(411,342),(369,318)],teal)
land([(746,247),(815,220),(874,235),(906,274),(971,302),(954,352),(911,359),(853,350),
      (825,375),(757,344),(707,329),(707,289)],sage)
land([(749,450),(838,414),(929,434),(969,458),(980,523),(938,559),(855,564),
      (807,541),(745,569),(698,547),(716,489)],indigo)
land([(882,647),(916,590),(990,585),(1029,608),(1085,597),(1156,641),
      (1173,714),(1116,770),(1031,766),(978,747),(918,762),(862,729)],rust)
# Separate fanned travel direction sketch from the sky arrows; not a promise of unmapped links.
dash([(356,552),(493,497),(612,472),(690,380),(783,347)],ochre)
dash([(330,545),(364,493),(390,414),(479,347)],teal)
dash([(828,348),(853,399),(857,464)],ochre)
dash([(906,518),(968,563),(1007,631)],ochre)

# A’jol: big hut and the Brownwell seen from camp.
wax([(163,612),(208,569),(247,608),(237,610),(237,651),(175,652),(175,610),(163,612)],brown,8)
wax([(196,650),(196,627),(217,626),(217,649)],brown,6)
wax([(185,598),(202,583),(229,599)],rust,5)
wax([(249,622),(282,630),(292,651)],teal,4)
wax([(295,613),(313,607),(333,610),(339,621),(332,632),(313,635),(296,629),(295,613),(296,639),(312,646),
     (331,645),(339,636),(339,621)],teal,5)
wax([(313,616),(311,602),(317,596),(321,606),(317,616)],teal,4)
for x,y,k in ((107,636,1.07),(129,665,.73),(382,607,1),(402,598,.71),(367,560,.90),(145,580,.71)):
    tree(x,y,k)
for x,y,k in ((80,698,.60),(368,693,.7),(244,700,.78)): wave(x,y,k)
label(157,659,'A’jol',66)
label(284,648,'Brownwell',37)
wax([(121,594),(126,602),(139,603),(131,611),(132,622),(121,616),(110,621),(112,609),(104,603),(116,602),(121,594)],rust,5)
label(75,732,'home',43,rust)

# Bazaar boat on Stillwater.
wax([(466,325),(503,337),(543,338),(579,328),(561,351),(500,353),(466,325)],brown,7)
wax([(501,335),(501,303),(520,300),(521,334),(521,301),(548,292),(545,318),(523,319)],ochre,5)
for x,y,k in ((431,366,.8),(569,365,.9),(498,378,1.22),(604,310,.61),(417,286,.70)):wave(x,y,k)
label(420,237,'Stillwater Basin',44)
label(477,391,'Bayou Bazaar',43)
# Weeping Fjarts: willow and streams.
for x,y,k in ((775,274,.73),(834,255,.92),(887,271,.84)): willow(x,y,k)
for x,y,k in ((761,311,.7),(853,297,.8),(891,305,.65)):wave(x,y,k)
label(761,315,'Weeping Fjarts',44)
# Steppes.
for x,y,k in ((800,475,.77),(858,455,1.01),(923,474,.72)):mountain(x,y,k)
wax([(755,501),(779,506),(794,504),(803,509),(813,508)],indigo,3)
label(741,512,'Assfall Steppes',44)
# Emberpood.
ember(1001,669)
ember(1084,677)
wax([(928,695),(968,700),(996,695),(1057,705),(1102,698),(1136,702)],rust,4,.63)
label(929,702,'Emberpood',48)
# Scrawled key.
wax([(527,739),(530,747),(540,749),(533,755),(535,764),(526,760),
     (517,763),(520,755),(514,750),(523,748),(527,739)],rust,4)
label(563,726,'camp marker',36,brown)
dash([(510,788),(552,788)])
label(561,763,'through the Brown',36,brown)

# RGB edge color is important in the game mipmaps: lay onto cardboard instead
# of leaving a dark sentinel outside the pencilled outline.
base=Image.new('RGB',(W,H),(144,104,66));base.paste(img,(0,0),outline)
base.save(out,'WEBP',quality=89,method=6)
print(out)
