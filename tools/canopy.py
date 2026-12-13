"""Procedural material baker for subtropical broadleaf stands.
Stores sky visibility, sun transmission, leaf variation and coverage, *not* an
RGB photograph. Each group is grown in metres and rasterised under two lights.
"""
from pathlib import Path
from math import cos, sin, sqrt, pi
import numpy as np
from scipy.ndimage import gaussian_filter
from numba import njit

SZ=256
@njit(cache=False)
def grow(seed):
    np.random.seed(3849+seed)
    u=np.random.random
    n=SZ*2
    depth=np.full((n,n),-200.,dtype=np.float32)
    shadow=np.full((n*2,n*2),-200.,dtype=np.float32)
    leaf=np.zeros((n,n),dtype=np.float32)
    pigment=leaf.copy()
    # A stand of trees rather than a regular oval crown. Stems, boughs,
    # shoots and leaf sprays all have different scales and growth directions.
    trees=9+seed%5
    for i in range(trees):
        cx=.18+.64*((i*.61803+u()*.12)%1.)
        cy=.20+.39*u()+.14*sin(i*1.3+seed)
        cz=.14*(2*u()-1)
        width=.058+.072*u()
        if i<4:
            cx=.16+i*.21
            cy=.24+u()*.09
            width=.12
        col=.18+.64*u()
        tilt=u()*.7-.35
        for b in range(32):
            a=b*2.3999+seed
            r=(.34+.67*sqrt(u()))*width
            bx=cx+cos(a)*r
            by=cy+(u()-.5)*.31+tilt*(bx-cx)
            bz=cz+sin(a)*r
            rad=(.31+.32*u())*width
            hue=col+.22*u()-.11
            for k in range(21):
                ang=2*pi*u()
                m=rad*sqrt(u())
                dx=cos(ang)*m
                x=bx+dx
                y=by+(u()-.43)*rad*1.24+.38*dx
                z=bz+sin(ang)*m
                twig=.011+.026*u()
                # Hundreds of separate small leaves form a spray, with light
                # leaking through holes between branches and near the fringes.
                for l in range(64):
                    a=2*pi*u()
                    sz=twig*sqrt(u())
                    q=sz*cos(a)
                    X=(x+q)*n
                    Y=(y+twig*(u()-.39)*.86+q*.32)*n
                    Z=(z+sz*sin(a))*n
                    if X<2 or X>=n-3 or Y<2 or Y>=n-3:continue
                    tone=.23+.77*u()
                    # Rasterize in the direction of sunlight as well.
                    sx=int(n+.60*(X-n*.5)+.8*Z)
                    sy=int(n+.96*(Y-n*.5)-.224*(X-n*.5)+.168*Z)
                    sz=.768*(X-n*.5)+.28*(Y-n*.5)-.576*Z
                    for j in range(sy,sy+2):
                        for kx in range(sx,sx+2):
                            shadow[j,kx]=max(shadow[j,kx],sz)
                    for j in range(int(Y),int(Y)+2):
                        for kx in range(int(X),int(X)+2):
                            if Z>depth[j,kx]:
                                depth[j,kx]=Z
                                pigment[j,kx]=hue
                                leaf[j,kx]=tone
    for y in range(n):
        for x in range(n):
            z=depth[y,x]
            if z< -190:continue
            sx=int(n+.60*(x-n*.5)+.8*z)
            sy=int(n+.96*(y-n*.5)-.224*(x-n*.5)+.168*z)
            sz=.768*(x-n*.5)+.28*(y-n*.5)-.576*z
            s=0.
            for j in range(-1,2):
                for i in range(-1,2):
                    s+=np.exp(-max(0.,shadow[sy+j,sx+i]-sz-2.)*.067)
            leaf[y,x]*=s/9
    return depth,leaf,pigment

def bake():
    atlas=np.zeros((SZ*4,SZ*4,4),dtype=np.uint8)
    for k in range(16):
        z,direct,v=grow(k)
        mask=(z>-190).astype('f')
        # Ambient occlusion in the visible canopy. Use multiple scales so
        # broad gaps stay blue, with sunlit foliage standing proud of them.
        ambient=.38*mask
        for scale,weight in [(3,.22),(10,.28),(29,.39)]:
            coverage=gaussian_filter(mask,scale)
            dz=gaussian_filter(z*mask,scale)/np.maximum(coverage,.001)-z
            ambient+=weight*np.clip((.53-dz/scale*.26)+(.72-coverage)*.6,-.32,1.)
        fade=np.clip(np.minimum.reduce([np.arange(2*SZ),np.arange(2*SZ)[::-1]])/23.,0.,1.)
        mask*=fade[:,None]*fade[None,:]
        a=np.stack((ambient,direct,v,np.ones_like(mask)),axis=-1)
        a=(np.clip(a,0,1)*mask[:,:,None]).reshape(SZ,2,SZ,2,4).mean(axis=(1,3))
        u=(k%4)*SZ;y=(k//4)*SZ
        atlas[y:y+SZ,u:u+SZ]=np.rint(a*255).astype('u1')
    out=Path(__file__).resolve().parents[1]/'assets'/'wood'
    out.mkdir(exist_ok=True,parents=True)
    atlas.tofile(out/'canopy.bin')
    print(atlas.shape,atlas.mean((0,1)))
if __name__=='__main__':bake()
