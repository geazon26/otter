# Modèles : champ de distance -> maillage -> poids de squelette -> src/48_otterdata.js
# Quatre variantes partagent le même squelette (donc les mêmes animations) :
#   otter  : la loutre cendrée      tripod : Pip, sans patte arrière gauche      cat : Mister Cat
#   beaver : Mère Castor, trapue, queue plate
import numpy as np, base64, json, pathlib
from skimage.measure import marching_cubes
import fast_simplification as fs

F = np.float32
BONES = {  # nom: (parent, position en pose de repos ; y=0 au sol, avant = +z)
 'hips':(None,(0,.45,-.55)), 'spine':('hips',(0,.47,-.18)), 'chest':('spine',(0,.49,.2)), 'neck':('chest',(0,.56,.52)), 'head':('neck',(0,.72,.82)),
 'tail1':('hips',(0,.43,-.86)), 'tail2':('tail1',(0,.32,-1.2)), 'tail3':('tail2',(0,.23,-1.54)), 'tail4':('tail3',(0,.165,-1.86)),
 'armL':('chest',(-.19,.45,.32)), 'foreL':('armL',(-.235,.23,.29)), 'handL':('foreL',(-.235,.075,.40)),
 'armR':('chest',(.19,.45,.32)), 'foreR':('armR',(.235,.23,.29)), 'handR':('foreR',(.235,.075,.40)),
 'thighL':('hips',(-.2,.43,-.55)), 'shinL':('thighL',(-.29,.24,-.38)), 'footL':('shinL',(-.28,.085,-.57)),
 'thighR':('hips',(.2,.43,-.55)), 'shinR':('thighR',(.29,.24,-.38)), 'footR':('shinR',(.28,.085,-.57)),
}
names = list(BONES)

def cone(a, b, ra, rb, ba, bb=None, k=.07): prims.append(('cone', (np.array(a,F), np.array(b,F), ra, rb), ba, bb or ba, k))
def ell(c, r, b, k=.07, rx=0., ry=0., rz=0.): prims.append(('ell', (np.array(c,F), np.array(r,F), (rx,ry,rz)), b, b, k))

HC, HS = np.array((0,.76,.95)), 1.09     # tête un peu plus grosse : plus mignonne
def hell(c, r, k=.07, rx=0., ry=0., rz=0.): ell(tuple(HC+(np.array(c)-HC)*HS), tuple(np.array(r)*HS), 'head', k*HS, rx, ry, rz)

def otter_prims(tripod=False):
    # tronc : long, cylindrique, dos un peu rond
    ell((0,.475,-.56),(.29,.29,.38),'hips',.1)
    ell((0,.475,-.18),(.272,.268,.46),'spine',.14)
    ell((0,.49,.22),(.265,.265,.4),'chest',.14)
    cone((0,.52,.4),(0,.70,.80),.228,.19,'neck','neck',.13)
    # tête large et plate
    hell((0,.775,.93),(.232,.178,.225),.08)
    hell((0,.715,.99),(.215,.125,.17),.055)          # bas des joues
    for s in (-1,1):
        hell((s*.14,.71,.98),(.118,.102,.13),.045)     # joues
        hell((s*.062,.712,1.135),(.08,.064,.072),.022) # coussinets à moustaches
        hell((s*.105,.842,1.045),(.07,.034,.062),.028)  # arcades
        hell((s*.2,.888,.86),(.07,.08,.036),.018, -.15, s*.55, -s*.45) # oreilles
    hell((0,.742,1.09),(.098,.08,.12),.035)          # museau court
    hell((0,.652,1.065),(.082,.044,.095),.022)        # menton
    # queue épaisse à la base, effilée
    for a,b,ra,rb,ba,bb in [((0,.47,-.72),(0,.40,-.98),.225,.175,'hips','tail1'),((0,.40,-.98),(0,.295,-1.27),.175,.125,'tail1','tail2'),
                            ((0,.295,-1.27),(0,.215,-1.57),.125,.088,'tail2','tail3'),((0,.215,-1.57),(0,.15,-1.88),.088,.055,'tail3','tail4'),((0,.15,-1.88),(0,.125,-2.14),.055,.018,'tail4','tail4')]:
        cone(a,b,ra,rb,ba,bb,.06)
    for s,L in ((-1,'L'),(1,'R')):
        # avant : bras courts, mains à doigts
        cone((s*.17,.45,.33),(s*.235,.23,.29),.14,.08,'arm'+L,None,.085)
        cone((s*.235,.23,.29),(s*.235,.08,.39),.082,.057,'fore'+L,None,.04)
        ell((s*.237,.047,.435),(.075,.04,.082),'hand'+L,.032)
        for i,t in enumerate((-1.5,-.5,.5,1.5)):
            an = t*.34 + s*.08; ln = .098 - abs(t)*.01
            base=(s*.237+np.sin(an)*.042,.038,.455+np.cos(an)*.02); tip=(base[0]+np.sin(an)*ln,.024,base[2]+np.cos(an)*ln)
            cone(base,tip,.026,.019,'hand'+L,None,.012)
        if tripod and s < 0:
            cone((s*.17,.45,-.56),(s*.235,.375,-.54),.15,.085,'hips',None,.1)   # petit moignon tout rond
            continue
        # arrière : cuisse ronde, grand pied palmé
        cone((s*.19,.45,-.56),(s*.285,.25,-.40),.19,.102,'thigh'+L,None,.09)
        cone((s*.29,.24,-.38),(s*.28,.085,-.56),.098,.058,'shin'+L,None,.045)
        ell((s*.285,.043,-.49),(.078,.038,.11),'foot'+L,.03)
        for t in (-1.5,-.5,.5,1.5):
            an = t*.3 + s*.1; ln=.125-abs(t)*.012
            base=(s*.285+np.sin(an)*.04,.034,-.44); tip=(base[0]+np.sin(an)*ln,.022,base[2]+np.cos(an)*ln)
            cone(base,tip,.027,.02,'foot'+L,None,.012)
        ell((s*.288,.022,-.39),(.082,.011,.075),'foot'+L,.012)   # palmure

def cat_prims():
    ell((0,.48,-.54),(.262,.272,.36),'hips',.1)
    ell((0,.475,-.18),(.232,.238,.44),'spine',.14)
    ell((0,.50,.2),(.25,.27,.38),'chest',.14)
    ell((0,.48,.38),(.19,.21,.19),'chest',.1)            # jabot
    cone((0,.53,.4),(0,.72,.80),.2,.165,'neck','neck',.12)
    ell((0,.805,.93),(.25,.212,.215),'head',.07)          # tête ronde
    for s in (-1,1):
        ell((s*.145,.735,.965),(.125,.092,.12),'head',.05)    # bajoues
        ell((s*.215,.722,.93),(.07,.04,.06),'head',.03, 0, 0, s*.45)  # touffes
        ell((s*.05,.74,1.13),(.064,.05,.055),'head',.022)     # museau
        cone((s*.15,.93,.91),(s*.232,1.13,.885),.092,.006,'head',None,.022)  # oreilles pointues
    ell((0,.785,1.105),(.05,.052,.062),'head',.035)
    ell((0,.685,1.085),(.058,.036,.052),'head',.022)
    for a,b,ra,rb,ba,bb in [((0,.48,-.78),(0,.42,-.98),.13,.082,'hips','tail1'),((0,.42,-.98),(0,.31,-1.27),.082,.072,'tail1','tail2'),
                            ((0,.31,-1.27),(0,.23,-1.56),.072,.068,'tail2','tail3'),((0,.23,-1.56),(0,.17,-1.86),.068,.066,'tail3','tail4'),((0,.17,-1.86),(0,.15,-2.02),.066,.052,'tail4','tail4')]:
        cone(a,b,ra,rb,ba,bb,.05)
    for s,L in ((-1,'L'),(1,'R')):
        cone((s*.15,.45,.33),(s*.215,.23,.29),.115,.07,'arm'+L,None,.08)
        cone((s*.215,.23,.29),(s*.22,.085,.39),.07,.056,'fore'+L,None,.04)
        ell((s*.222,.058,.43),(.074,.054,.088),'hand'+L,.032)
        for t in (-1,0,1): ell((s*.222+t*.04,.038,.502-abs(t)*.012),(.028,.03,.03),'hand'+L,.012)
        cone((s*.17,.45,-.56),(s*.26,.26,-.40),.165,.082,'thigh'+L,None,.085)
        cone((s*.265,.25,-.38),(s*.255,.095,-.56),.08,.052,'shin'+L,None,.04)
        ell((s*.258,.056,-.49),(.07,.05,.105),'foot'+L,.03)
        for t in (-1,0,1): ell((s*.258+t*.038,.036,-.4-abs(t)*.012),(.027,.028,.032),'foot'+L,.012)
def beaver_prims():
    ell((0,.47,-.54),(.355,.335,.42),'hips',.1)          # bien ronde
    ell((0,.47,-.18),(.335,.315,.46),'spine',.14)
    ell((0,.49,.2),(.305,.3,.39),'chest',.14)
    cone((0,.52,.4),(0,.72,.80),.265,.215,'neck','neck',.13)
    ell((0,.80,.93),(.262,.218,.228),'head',.08)
    for s in (-1,1):
        ell((s*.15,.73,.98),(.13,.11,.13),'head',.05)       # bajoues
        ell((s*.07,.73,1.135),(.088,.07,.075),'head',.022)  # babines
        ell((s*.19,.985,.86),(.062,.07,.038),'head',.018, -.1, s*.4, -s*.35)  # petites oreilles rondes
    ell((0,.765,1.1),(.11,.085,.115),'head',.035)
    ell((0,.665,1.07),(.085,.048,.09),'head',.022)
    # queue : attache ronde puis large palette plate
    cone((0,.45,-.82),(0,.27,-1.1),.165,.07,'hips','tail1',.07)
    ell((0,.22,-1.27),(.21,.044,.22),'tail2',.07)
    ell((0,.19,-1.54),(.34,.038,.32),'tail3',.09)
    ell((0,.165,-1.82),(.28,.034,.26),'tail4',.09)
    for s,L in ((-1,'L'),(1,'R')):
        cone((s*.19,.45,.33),(s*.24,.23,.29),.14,.084,'arm'+L,None,.085)
        cone((s*.24,.23,.29),(s*.238,.085,.39),.084,.062,'fore'+L,None,.04)
        ell((s*.24,.052,.43),(.082,.048,.09),'hand'+L,.032)
        for t in (-1,0,1): ell((s*.24+t*.044,.036,.505-abs(t)*.012),(.028,.028,.034),'hand'+L,.012)
        cone((s*.22,.45,-.56),(s*.31,.26,-.40),.215,.11,'thigh'+L,None,.09)
        cone((s*.315,.25,-.38),(s*.295,.09,-.56),.1,.064,'shin'+L,None,.045)
        ell((s*.3,.048,-.47),(.1,.044,.14),'foot'+L,.03)
        for t in (-1,0,1): ell((s*.3+t*.056,.03,-.35-abs(t)*.018),(.033,.026,.046),'foot'+L,.016)

def rot(p, rx, ry, rz):
    x,y,z = p[...,0],p[...,1],p[...,2]
    c,s_=np.cos(-ry),np.sin(-ry); x,z = c*x+s_*z, -s_*x+c*z
    c,s_=np.cos(-rx),np.sin(-rx); y,z = c*y-s_*z, s_*y+c*z
    c,s_=np.cos(-rz),np.sin(-rz); x,y = c*x-s_*y, s_*x+c*y
    return np.stack([x,y,z],-1)
def dist(pr, p):
    typ, q = pr[0], pr[1]
    if typ=='cone':
        a,b,ra,rb = q; ab=b-a; t=np.clip(((p-a)@ab)/(ab@ab),0,1).astype(F)
        return np.linalg.norm(p-a-t[...,None]*ab,axis=-1) - (ra+(rb-ra)*t), t
    c,r,ang = q; d=p-c
    if any(ang): d=rot(d,*ang)
    k0=np.linalg.norm(d/r,axis=-1); k1=np.linalg.norm(d/(r*r),axis=-1)
    return (k0*(k0-1)/np.maximum(k1,1e-6)).astype(F), np.zeros(k0.shape,F)
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def sdf(p):
    d=np.full(p.shape[:-1],9.,F)
    for pr in prims: d=smin(d,dist(pr,p)[0],pr[4]).astype(F)
    return d


def sm(a,b,t): u=np.clip((t-a)/(b-a),0,1); return u*u*(3-2*u)
def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
SCALE=2.5

def build(species, tris):
    prims.clear()
    cat = species=='cat'
    beaver = species=='beaver'
    if cat: cat_prims()
    elif beaver: beaver_prims()
    else: otter_prims(species=='tripod')
    vox=.0115
    lo=np.array((-.52,-.03,-2.24),F); hi=np.array((.52,1.19,1.3),F)
    ax=[np.arange(lo[i],hi[i],vox,dtype=F) for i in range(3)]
    vol=np.full([len(a) for a in ax],9.,F)
    gx,gy = np.meshgrid(ax[0],ax[1],indexing='ij')
    for i0 in range(0,len(ax[2]),32):   # par tranches, pour la mémoire
        z=ax[2][i0:i0+32]
        p=np.empty((len(ax[0]),len(ax[1]),len(z),3),F); p[...,0]=gx[...,None]; p[...,1]=gy[...,None]; p[...,2]=z
        vol[:,:,i0:i0+len(z)]=sdf(p)
    v,f,_,_=marching_cubes(vol,0.,spacing=(vox,vox,vox)); v=(v+lo).astype(F); f=f[:,::-1]
    v2,f2=fs.simplify(v.astype(np.float64),f.astype(np.int64),target_count=tris,agg=4)
    v=v2.astype(F); f=f2
    used=np.unique(f); remap=-np.ones(len(v),int); remap[used]=np.arange(len(used)); v=v[used]; f=remap[f]
    def normal(p,e=.006):
        n=np.stack([sdf(p+np.array(o,F)*e)-sdf(p-np.array(o,F)*e) for o in np.eye(3)],-1); return n/np.linalg.norm(n,axis=-1,keepdims=True)
    for _ in range(2): v = v - normal(v)*sdf(v)[:,None]     # recollage sur la surface exacte
    n=normal(v)
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    if np.mean(np.sum(fn*n[f].mean(1),1))<0: f=f[:,::-1]
    ao=np.zeros(len(v),F)     # occlusion douce dans les plis
    for d,w in ((.03,.5),(.07,.3),(.14,.2)): ao+=w*np.clip(sdf(v+n*d)/d,0,1)
    D=[dist(pr,v) for pr in prims]; dm=np.min([d for d,_ in D],0)
    W=np.zeros((len(v),len(names)),F)
    for pr,(d,t) in zip(prims,D):
        sig=.022 if pr[2].startswith(('hand','foot','head')) else .045
        w=np.exp(-np.clip(d-dm,0,1)/sig); w[d-dm>.2]=0
        if pr[2]==pr[3]: W[:,names.index(pr[2])]=np.maximum(W[:,names.index(pr[2])],w)
        else:
            s=np.clip((t-.25)/.75,0,1); ia,ib=names.index(pr[2]),names.index(pr[3])
            W[:,ia]=np.maximum(W[:,ia],w*(1-s)); W[:,ib]=np.maximum(W[:,ib],w*s)
    adj=[set() for _ in v]
    for a,b,c in f:
        adj[a]|={b,c}; adj[b]|={a,c}; adj[c]|={a,b}
    for _ in range(4):
        W=np.array([(W[i]+W[list(a)].mean(0))*.5 if a else W[i] for i,a in enumerate(adj)],F)
    idx=np.argsort(-W,axis=1)[:,:4]; wt=np.take_along_axis(W,idx,1); wt/=wt.sum(1,keepdims=True)
    w8=np.round(wt*255).astype(np.uint8); w8[:,0]+=(255-w8.sum(1)).astype(np.uint8)

    # couleurs : masque clair, masque des pattes, ombre, longueur de poil, rose
    x,y,z=v[:,0],v[:,1],v[:,2]; ax_=np.abs(x)
    jit=(np.sin(x*61)+np.sin(y*47+z*23)+np.sin(z*71+x*31))*.006
    def surf(o,d):
        o=np.array(o,F); d=np.array(d,F); d/=np.linalg.norm(d); t=np.linspace(0,.6,1200,dtype=F)
        s=sdf(o+d*t[:,None]); i=np.argmax(s>0); return o+d*t[i], d
    if cat:
        eyes=[surf((0,.81,.93),(s*.43,.12,.88))[0] for s in (-1,1)]
        nose=surf((0,.772,1.0),(0,0,1))[0]
        # smoking : bavette, ventre, museau et liste blanche, chaussettes, bout de la queue
        muzzle=sm(.135,.095,np.sqrt(x*x*1.0+(y-.71+jit)**2*1.5+((z-1.14)*.8)**2))
        blaze=sm(.034,.016,ax_+np.maximum(y-.80,0)*.45)*sm(1.04,1.09,z)*sm(.89,.85,y)
        bib=sm(.04,-.04,ax_-np.interp(y,[.2,.42,.55,.68,.8],[.1,.15,.17,.09,.02])+jit*2)*sm(.2,.35,z)*sm(.95,.85,z)*sm(.02,.2,n[:,2]-n[:,1]*.9)
        belly=sm(.0,-.06,y+jit-np.interp(z,[-.8,-.4,.2,.5],[.2,.31,.34,.4]))*sm(-.75,-.55,z)*sm(.6,.45,z)*sm(.2,.14,ax_)
        tip=sm(-1.84,-1.9,z)
        paw=np.clip(sm(.19,.13,y+jit)*(sm(-1.0,-.9,z)),0,1)
        pale=np.clip(np.maximum.reduce([muzzle,blaze,bib,belly,tip]),0,1)
    elif beaver:
        eyes=[surf((0,.815,.93),(s*.45,.19,.86))[0] for s in (-1,1)]
        nose=surf((0,.792,1.0),(0,0,1))[0]
        muzzle=sm(.175,.12,np.sqrt(x*x*.8+((y-.70+jit)*1.5)**2+((z-1.15)*.8)**2))
        belly=sm(.05,-.06,y+jit-np.interp(z,[-.8,-.4,.2,.5,.8],[.24,.33,.4,.52,.68]))*sm(-.75,-.55,z)*sm(1.0,.8,z)*sm(.26,.16,ax_)
        pale=np.clip(np.maximum(muzzle,belly*.75),0,1)
        paw=np.clip(np.maximum(sm(.2,.1,y+jit)*sm(-.95,-.85,z), sm(-.98,-1.1,z)),0,1).astype(F)
    else:
        eyes=[surf((0,.78,.93),(s*.45,.19,.86))[0] for s in (-1,1)]
        nose=surf((0,.748,1.0),(0,0,1))[0]
        line=np.interp(z,[-.7,-.1,.3,.55,.8,.9,1.0,1.1,1.2,1.3],[.2,.3,.40,.55,.70,.768,.778,.76,.742,.737])
        line=line + sm(.12,.22,ax_)*sm(.85,.95,z)*(-.018)
        pale=sm(.035,-.03,y+jit-line)*sm(-.6,-.05,z)*(1-.45*sm(.1,-.4,-(.3-z)))
        pale=pale*np.where((ax_>.15)&(y<.4)&(z<.6),sm(.36,.46,y),1.)
        paw=np.clip(sm(.24,.05,y)*((ax_>.12)|(y<.06)).astype(F),0,1)
    back=sm(.35,.9,n[:,1])*(1-sm(.75,.9,z)*.6)
    shade=np.clip((.64+.36*ao)*(1-.16*back),0,1)
    fur=np.ones(len(v),F)
    fur=np.where(z>.86,.45,fur)
    for e in eyes: fur*=sm(.055,.11,np.linalg.norm(v-e,axis=1))
    fur*=sm(.05,.11,np.linalg.norm(v-nose,axis=1))
    fur=np.where((z>1.08)&(y<.82),fur*.6,fur)
    fur*=1-.85*paw
    fur=np.where(z<-1.2,1. if cat else .75,fur)
    if beaver: fur=np.where(z<-.98,0.,fur)      # la queue est nue et écailleuse
    pink=np.zeros(len(v),F)
    if cat:
        ear=(y>.955)&(z>.7)&(ax_>.12+np.maximum(1.04-y,0))
        fur[ear]=np.minimum(fur[ear],.3)
        pink=np.where(ear, sm(.45,.75,n[:,2])*sm(1.11,1.06,y), 0).astype(F)
    elif beaver:
        ear=(y>.93)&(z>.7)&(z<.98)&(ax_>.13)
        fur[ear]=np.minimum(fur[ear],.3)
        pink=np.where(ear, sm(.5,.8,n[:,2])*.5, 0).astype(F)
    else:
        ec=[np.array((s*.214,.9,.852),F) for s in (-1,1)]
        dear=np.min([np.linalg.norm(v-e,axis=1) for e in ec],0)
        ear=(dear<.11)&(ax_>.14)&(y>.84)
        fur[ear]=np.minimum(fur[ear],.28)
        pink=np.where(ear, sm(.35,.75,n[:,2])*sm(.085,.04,dear), 0).astype(F)
        # joues roses, à peine
        for s in (-1,1): pink=np.maximum(pink, .34*sm(.085,.01,np.linalg.norm(v-np.array((s*.175,.73,1.08),F),axis=1)))
    for e in eyes:
        de=np.linalg.norm(v-e,axis=1); shade*=(.68+.32*sm(.04,.08,de))
    def poly(pts, o, lift=.004):
        out=[]
        for p in pts:
            q,d=surf(o,np.array(p)-np.array(o)); out.append((q+d*lift).round(4).tolist())
        return out
    whisk=[]
    if cat:
        o=(0,.74,.98)
        mouth=[poly([(0,.752,1.22),(0,.735,1.215),(0,.718,1.205)],o), poly([(-.06,.708,1.18),(-.03,.701,1.2),(0,.718,1.205),(.03,.701,1.2),(.06,.708,1.18)],o)]
        for s in (-1,1):
            for row in range(2):
                for i in range(5):
                    q,_=surf((s*.04,.74,1.08),(s*(.35+i*.2),-.02-row*.2+i*.03,.95-i*.1)); whisk.append(q.round(4).tolist())
    else:
        o=(0,.73,.98)
        mouth=[poly([(0,.735,1.22),(0,.715,1.215),(0,.697,1.205)],o), poly([(-.09,.678,1.16),(-.05,.68,1.19),(0,.697,1.205),(.05,.68,1.19),(.09,.678,1.16)],o)]
        for s in (-1,1):
            for row in range(3):
                for i in range(5):
                    q,_=surf((s*.05,.712,1.08),(s*(.25+i*.2),-.05-row*.22+i*.03,.95-i*.1)); whisk.append(q.round(4).tolist())
    data=dict(n=len(v), scale=SCALE,
        pos=b64(np.round(v/SCALE*32767).astype('<i2')), nor=b64(np.round(n*127).astype(np.int8)),
        col=b64(np.round(np.stack([pale,paw,shade,fur],1)*255).astype(np.uint8)), pink=b64(np.round(pink*255).astype(np.uint8)),
        si=b64(idx.astype(np.uint8)), sw=b64(w8), idx=b64(f.astype('<u2')),
        eyes=[e.round(4).tolist() for e in eyes], nose=nose.round(4).tolist(), mouth=mouth, whisk=whisk)
    print(species,'sommets',len(v),'triangles',len(f),'yeux',data['eyes'],'nez',data['nose'])
    return data

prims = []
base = build('otter', 15000)
base['bones'] = [[nm,BONES[nm][0],list(BONES[nm][1])] for nm in names]
variants = {'tripod': build('tripod', 10000), 'cat': build('cat', 11000), 'beaver': build('beaver', 11000)}
out=pathlib.Path(__file__).resolve().parent.parent/'src/48_otterdata.js'
out.write_text('/* généré par tools/model.py : ne pas modifier à la main */\nconst OTTER_DATA = '+json.dumps(base,separators=(',',':'))+';\nconst OTTER_VARIANTS = '+json.dumps(variants,separators=(',',':'))+';\n')
print('octets',out.stat().st_size)
