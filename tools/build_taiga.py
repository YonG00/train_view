"""Bake winter boughs, bare birches and larches into a material atlas.
R: diffuse, G: exposed snow, B: light from the right, A: coverage.
The depth buffer is shared by branches, needles, and their caps of snow.
Python + NumPy, SciPy, Pillow and Numba. No source photos.
"""
from math import sin, cos, pi, sqrt
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter, maximum_filter
from numba import njit
from PIL import Image

SIZE=384
S=SIZE*2


@njit
def dash(p, a, b, w, frost):
    x,y,z=a
    dx,dy,dz=b[0]-x,b[1]-y,b[2]-z
    n=int(max(abs(dx),abs(dy))*1.28)+1
    for i in range(n+1):
        t=i/n
        u,v=x+dx*t,y+dy*t
        lo=max(5,int(v-w))
        hi=min(S-5,int(v+w)+1)
        for j in range(lo,hi):
            for k in range(max(5,int(u-w)),min(S-5,int(u+w)+1)):
                r=w*w-(u-k)**2-(v-j)**2
                if r<0:continue
                depth=z+dz*t+.55*sqrt(r)
                if depth>p[j,k,0]:
                    p[j,k,0]=depth
                    p[j,k,1]=max(.0,min(1.,frost+.24*(v-j)/w))


@njit
def fir(seed):
    np.random.seed(seed+17)
    u=np.random.random
    p=np.full((S,S,2),-999.,np.float32)
    lean=55*u()-27
    bare=seed>=8
    cx=S*.5
    for j in range(115):
        y=S-6-j*6.45
        trunk=cx+lean*(1-y/S)+sin(y*.021+seed)*2
        dash(p,(trunk,y,0.),(trunk+.44,y-7,0.),7-j*.053,.14)
    # Scattered whorls and gaps below an irregular crown. Some old trees
    # shed their lower boughs. Heavy outer limbs bow lower under the snow.
    tiers=20+seed*11%12
    length_of_crown=472+seed*71%173
    weighted=seed%3==0
    spread=.88+.15*u()
    snow_load=.58+.4*u()
    for j in range(tiers):
        t=(j+.72*u())/tiers
        y=22+t*length_of_crown
        x=cx+lean*(1-y/S)+sin(y*.021+seed)*2
        crown=(.047+.91*t**(.65+.12*(seed%4)))*(1.-.26*t**4)
        reach=crown*(.714+.48*u())*(368 if not bare else 321)*spread
        for arm in range(6+seed%3):
            if j>3 and u()<.13:continue
            a=arm*2.4+1.47*j+.55*u()
            span=reach*(.57+.51*u())
            droop=(.029+.185*u()+.138*t+(.061 if weighted else 0.)) if not bare else -.25*u()
            load=snow_load*(.47+.58*u())
            sag=.061+.119*u()
            last=(x,y,0.)
            for k in range(1,26):
                s=k/25.
                length=span*s
                end=(x+cos(a)*length,y+span*(droop*s+sag*s*(1-s)*2.7)+u()*3,sin(a)*length*.47)
                dash(p,last,end,1.27+1.47*(1-s),.17)
                last=end
                if s<.16:continue
                for side in (-1,1):
                    l=(9+u()*22)*(1.27-s*.7)*(.48+min(1.,t*2)*.58)
                    b=a+side*(.71+u()*.79)
                    bx=end[0]+cos(b)*l
                    by=end[1]+l*(u()-.68 if bare else u()*.74-.12)
                    bz=end[2]+sin(b)*l*.57
                    tip=(bx,by,bz)
                    dash(p,end,tip,1.07 if bare else 2.3,.35)
                    for lobe in range(3 if bare else 8):
                        dx,dy,dz=(u()-.5)*19,u()*(20 if weighted else 13),(u()-.5)*9
                        pt=(bx+dx,by+dy,bz+dz)
                        dash(p,tip,pt,.87 if bare else 1.23,.12)
                    if bare:continue
                    # Heavy shelves of snow overhanging darker sprays.
                    r=(3.3+4.1*u()+2.4*(1.-s))*load
                    cap=(end[0],end[1]-r*.7,end[2])
                    dash(p,cap,(bx,by-r*.47,bz),r,.73+.26*u())
    return p


@njit
def birch(seed):
    np.random.seed(387+seed)
    p=np.full((S,S,2),-999.,np.float32)
    u=np.random.random
    for i in range(1+seed%2):
        base=S*(.49+.19*(i-.32))
        slope=(u()-.5)*135
        length=685-i*106
        last=(base,762.,0.)
        for j in range(142):
            t=j/141.
            x=base+slope*t+8*sin(t*10+seed)+2*sin(18*t+i)
            y=761-length*t
            point=(x,y,0.)
            w=9.2*(1-t)**.76+1
            dash(p,last,point,w,.16 if u()<.144 else .72+.26*u())
            last=point
            if t<.28 or u()<.63+.031*(seed%4):continue
            a=j*2.4
            reach=(.55+.54*u())*(246*(1.-t)**.52+19)
            lift=min(y-29,reach*(.31+.61*u()))
            prev=point
            for step in range(1,18):
                k=step/17.
                px=x+reach*k*cos(a)+9*sin(k*4+j)
                py=y-lift*(k*(1.91-.91*k))+3*sin(k*14)
                pz=reach*k*sin(a)*.53
                q=(px,py,pz)
                dash(p,prev,q,1.2+3.7*(1-k)*(1-t),.19+.33*u())
                dash(p,(prev[0],prev[1]-2,prev[2]),(px,py-2,pz),1.2,.97)
                prev=q
                if step<4:continue
                side=a+(u()-.5)*2.7
                l=14+u()*64*(1.-k*.44)
                dx=cos(side)*l
                dy=l*(u()-.67)
                start=q
                for m in range(1,7):
                    h=m/6.
                    r=(px+dx*h,py+dy*h-10*h*(1.-h),pz+sin(side)*l*h*.5)
                    dash(p,start,r,1.16,.28+.54*u())
                    start=r
                    for twig in range(2):
                        end=(r[0]+u()*33-16,r[1]+u()*34-21,r[2]+u()*11-5)
                        dash(p,r,end,.69+u()*.68,.68+.32*u())
    return p


def bake(i):
    data=birch(i) if i>=10 else fir(i)
    z,snow=data[:,:,0],data[:,:,1]
    mask=(z>-998).astype('f')
    shade=np.full_like(z,.69)
    for radius,weight in [(4,.14),(13,.22),(55,.19)]:
        cov=gaussian_filter(mask,radius)
        avg=gaussian_filter(z*mask,radius)/np.maximum(.0001,cov)
        shade+=weight*np.clip((z-avg)/radius*.63+.43-cov,-1,1)
    y,x=np.indices(z.shape)
    shadow=np.full((S*2,S*2),-999.,'f')
    sx=(.62*(x-S*.5)+.78*z+S).astype(int).clip(0,S*2-1)
    sy=(.89*y+.36*x-.286*z+.23*S).astype(int).clip(0,S*2-1)
    depth=.69*x-.47*y-.55*z
    np.maximum.at(shadow,(sy,sx),np.where(mask,depth,-999.))
    lit=np.exp(-np.maximum(0,maximum_filter(shadow,4)[sy,sx]-depth-5)*.048)
    a=np.stack([shade,snow,lit,mask],axis=2)
    a=(np.clip(a,0,1)*mask[:,:,None]).reshape(SIZE,2,SIZE,2,4).mean((1,3))
    return np.rint(a*255).astype('uint8')


if __name__=='__main__':
    atlas=np.empty((SIZE*4,SIZE*4,4),'uint8')
    for i in range(16):
        x,y=(i%4)*SIZE,(3-i//4)*SIZE
        atlas[y:y+SIZE,x:x+SIZE]=bake(i)
    dest=Path(__file__).resolve().parents[1]/'assets/ranges/taiga.webp'
    Image.fromarray(atlas).save(dest,quality=93,method=5,exact=True)
