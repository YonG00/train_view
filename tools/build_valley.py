"""Build two metric terrain grids, not images. Rebuild with Python, NumPy and SciPy.
Local x runs along the track, d is distance across the river, y is height above water.
Output records are little-endian (height in decimetres: i16, sun, sky access: u8).
"""
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.special import expit

root=Path(__file__).resolve().parents[1]/'assets'/'gorge'
root.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(41483)
seed=rng.standard_normal((512,512),dtype=np.float32)
def noise(x,d,w,phase=0):
    return map_coordinates(seed, np.broadcast_arrays(x/w+phase,d/w-phase*.314),order=1,mode='grid-wrap')
def fade(x):
    a=np.clip(x,0,1)
    return a*a*(3-2*a)
def fb(x,d,scale,levels,offset=0,falloff=.51):
    n=0
    for j in range(levels):
        n=n+noise(x,d,scale,13.4*j+offset)*falloff**j
        x,d=.8*x-.6*d,.6*x+.8*d
        scale*=.492
    return n

def peaks(distant):
    # Broad feet, sheer towers and fractured secondary summits. Coordinates in metres.
    if distant:
        return [(x+rng.uniform(-140,140),d+rng.uniform(-320,320),
                 rng.uniform(350,1020)*(d/3400)**.63,rng.uniform(265,680)*(d/3500)**.56)
                 for d in (2140,3100,4100,5450,7350) for x in range(-8900,17900,540)]
    chain=[(-1130,1110,361,313),(-748,895,225,154),(-480,1160,305,237),
           (-314,808,252,149),(-130,1140,165,143),(55,1590,291,175),
           (375,1220,304,185),(526,1058,342,175),(648,1196,229,124),
           (842,980,194,148),(1200,830,372,232),(1485,738,195,178),
           (1650,570,200,144),(2235,1020,266,321),(2510,1240,471,345)]
    for x in list(range(-3500,-1200,330))+list(range(2630,12300,345)):
        d=rng.uniform(675,1550)
        chain.append((x+rng.uniform(-140,140),d,rng.uniform(.145,.435)*d,rng.uniform(114,337)))
    return chain

def relief(x,d,step):
    far=step>6
    shape=np.broadcast_shapes(x.shape,d.shape)
    # Nested distortion breaks ellipses into buttresses, saddles and gullies.
    scale=2.1 if far else 1
    u=x+scale*fb(x,d,168*scale,6,93,.49)*46
    v=d+scale*fb(x,d,155*scale,6,28,.50)*44
    out=np.zeros(shape,dtype=np.float32)
    for cx,cd,height,width in peaks(far):
        k=rng.uniform(.67,1.36)
        i=np.searchsorted(x[0],[cx-width*2.45-180,cx+width*2.45+180])
        j=np.searchsorted(d[:,0],[cd-width*2.95-180,cd+width*2.95+180])
        section=np.s_[j[0]:j[1],i[0]:i[1]]
        if out[section].size==0: continue
        xx=(u[section]-cx)/width
        dd=(v[section]-cd)/(width*k)
        # Offset lobes avoid bilateral symmetry of table-top mountains.
        r2=xx*xx+dd*dd
        main=np.exp(-r2**rng.uniform(1.03,2.0)*1.43)
        lobe=np.exp(-((xx+.68)**2+(dd-.22)**2)*3.75)*.61
        shoulder=np.exp(-((xx-.46)**2+(dd+.29)**2)*4.6)*.42
        p=height*(.79*np.maximum(main,np.maximum(lobe,shoulder))+.21*np.exp(-r2*.61))
        out[section]=np.maximum(out[section],p)
    rough=fb(x,d,180*scale,7,47,.54)
    folds=np.abs(fb(u,v,80*scale,5,99,.48))
    out=out*(1+np.clip(rough*.102-.052*folds,-.32,.23))
    foot=(92 if far else 31)*np.maximum(.05,1+.41*fb(x,d,300*scale,6,17,.53))
    out+=foot+np.maximum(0,noise(x,d,55*scale))*(6 if far else 3)
    if far:
        out=out*fade((d-1510)/410)+3
        return out
    # A continuous river, with wider floodplains, gravel tongues and two wooded islands.
    center=151+61*np.sin(x*.0036+.64)+32*np.sin(x*.0094+.42)+noise(x,0,92)*6
    width=72+36*np.cos(x*.0037+.56)+21*np.sin(x*.007+1.34)+8*noise(x,0,169)
    width+=77*np.exp(-((x-3380)/365)**2)+57*np.exp(-((x-6660)/415)**2)
    bank=np.abs(d-center)-np.clip(width,26,163)+fb(x,d,65,5,5)*6.7
    valley=(3.5+.5*fb(x,d,93,4,5))*fade((bank+4)/25)-3.5*(1-fade((bank+14)/21))
    valley+=.22*noise(x,d,9)
    for a,b,r in [(352,208,110),(3260,180,186),(6610,132,178)]:
        valley+=np.maximum(0,1-((x-a)/r)**2-((d-b-.14*(x-a))/(r*.24))**2)*12
    foothill=fade((d-367+60*np.sin(.006*x)+noise(x,d,173)*38)/267)
    valley=valley*(1-foothill)+out*foothill
    # Bank rises towards the viaduct at irregular intervals.
    bluff=fade((86-d)/76)*np.maximum(0,17+12*fb(x,d,105,5,33))
    bluff*=1-.84*np.exp(-((x-125)/344)**2)
    return np.maximum(valley,bluff-3.6)
def bake(name,x0,d0,step,nx,nd,surface=relief,folder=root):
    x=(np.arange(nx,dtype='f')*step+x0)[None,:]
    d=(np.arange(nd,dtype='f')*step+d0)[:,None]
    h=surface(x,d,step).astype('f')
    # Trace the fixed low-angle key light towards +x,+d with a soft penumbra.
    horizon=np.full(h.shape,-.55,dtype='f')
    for r in np.unique(np.geomspace(1,2000/step,49).astype(int)):
        a,b=round(r*.80),round(r*.60)
        section=np.s_[:nd-b,:nx-a]
        horizon[section]=np.maximum(horizon[section],(h[b:,a:]-h[section])/(step*r))
    light=fade((.385-horizon)/.183)
    occlusion=np.zeros(h.shape,dtype='f')
    for radius in [1,4,12]:
        occ=gaussian_filter(h,radius,mode='nearest')-h
        occlusion+=np.clip(occ/(radius*step),-.3,.7)
    data=np.empty(h.shape,dtype=[('height','<i2'),('sun','u1'),('ao','u1')])
    data['height']=np.rint(h*10)
    data['sun']=np.uint8(np.rint(light*255))
    data['ao']=np.uint8(255*np.clip(.77-.30*occlusion,.24,1))
    data.tofile(folder/(name+'.bin'))
    print(name,h.shape,h.min(),h.max(),data.nbytes,flush=True)
if __name__=='__main__':
    bake('valley',-3000,-60,5,3001,381)
    bake('horizon',-9000,1480,20,1351,341)
