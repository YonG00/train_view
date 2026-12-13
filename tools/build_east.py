"""Terrain study of eastern Guangdong. Run from the project directory.
DEM strips from the Mapzen Terrarium z12 tiles in tools/dem. Local coordinates
are a scenic composite, *not* a georeferenced alignment or recorded journey.
Requires Pillow, numpy and scipy. See EAST.md for attribution, scales and edits.
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
from build_valley import bake, fade, fb, noise

here=Path(__file__).resolve().parent
out=here.parent/'assets'/'east'
out.mkdir(parents=True,exist_ok=True)
def dem(left,top,width):
    def tile(col,row):
        data=np.asarray(Image.open(here/f'dem/{col}-{row}.png').convert('RGB'),dtype='f')
        return (data[:,:,0]-128)*256+data[:,:,1]+data[:,:,2]/256
    grid=np.block([[tile(x,y) for x in range(left,left+width)] for y in (top,top+1)])
    # Suppress isolated coastal errors and interpolate from ~35 m native samples.
    return gaussian_filter(np.maximum(grid,0),.56)
hui=dem(3353,1779,2)
shan=dem(3360,1780,1)
chao=dem(3374,1771,2)

def sample(grid,cx,cy,x,d):
    return map_coordinates(grid,np.broadcast_arrays(cy-d/35.15,cx+x/35.15),
                           order=3,mode='reflect')
def relief(x,d,step):
    # A cut through the foothills, an estuary at Shanwei, then a wider,
    # flatter plain. Compress the intervening rail mileage by blending strips.
    a=sample(hui,303,466,x,d*1.34)
    b=sample(shan,123,390,x-3700,d*1.16)
    c=sample(chao,99,498,x-6370,d)
    blend=fade((x-1250)/1800)
    low=fade((x-4660)/1940)
    z=(a*(1-blend)+b*blend)*(1-low)+c*low
    # Keep the distant skyline, add small-scale spurs below DEM resolution.
    n=fb(x,d,91,5,46,.54)
    z=np.maximum(z-7,0)
    high=z+fade(z/55)*(n*6.5+noise(x,d,12)*1.35)
    high*=.69+.31*fade((d-320)/1250)
    high+=np.maximum(0,fb(x,d,220,5,9)*14)*fade(z/58)
    # Foothills give way to fields. Keep the railway on its own low viaduct.
    back=380+183*low+76*np.sin(x*.0057)+41*noise(x,0,207)
    k=fade((d-back)/(460+160*low))
    baseline=3.4+fb(x,d,236,5,5)*.36+noise(x,d,19)*.045
    valley=baseline+k*high
    # Tributary winding across the corridor. Wide at both bridges, then
    # a floodplain with separated creeks and rectangular aquaculture pools.
    centre=167+64*np.sin(x*.0036+.64)+32*np.sin(x*.0094+.42)+noise(x,0,92)*5
    band=53+20*np.cos(x*.0037+.56)+19*np.sin(x*.007+1.34)
    band+=37*np.exp(-(x/320)**2)+88*np.exp(-((x-3610)/385)**2)
    band*=1-.94*fade((x-850)/360)*(1-fade((x-2280)/250))
    band*=1-.85*fade((x-4200)/260)
    # The stone bridge runs from (666,52) to (781,245). Span all nine
    # arches, leaving both approaches on the banks and easing out upstream.
    bend=fade((x-401)/240)*(1-fade((x-805)/235))
    centre+=(148.6+4*np.sin((x-720)/57)-centre)*bend
    band+=(90-band)*bend
    bank=np.abs(d-centre)-band+fb(x,d,70,5,5)*np.minimum(band*.14,6)
    river=baseline*fade((bank+4)/21)-3.5*(1-fade((bank+12)/17))
    valley=np.minimum(valley,river+np.maximum(0,k*high))
    # Raised dykes around fish ponds. The water plane is shared with the river.
    for cx,cd,cols,rows,angle in [(1520,134,5,2,-.14),(2900,344,5,3,.13),
              (4580,116,6,2,-.19),(5070,220,4,3,.08),(5690,124,5,2,.13),
              (6860,225,6,3,-.20),(7820,231,4,2,.08)]:
        q=(x-cx)*np.cos(angle)-(d-cd)*np.sin(angle)+cols*55
        r=(d-cd)*np.cos(angle)+(x-cx)*np.sin(angle)+rows*31
        inset=np.minimum.reduce([q,110*cols-q,r,62*rows-r,q%110,110-q%110,r%62,62-r%62])
        valley-=fade((inset-2)/8)*(baseline+1.5)
    bluff=fade((60-d)/58)*np.maximum(0,9+7*fb(x,d,105,5,33))
    return np.maximum(valley,bluff-3.6)

# Adjacent grids have a common line at 1840 m. Sample the fine edge at
# coarse vertex intervals, so there are no cracks between meshes at 4x.
def near(x,d,step):
    h=relief(x,d,step)
    h[-1,:]=np.interp(x[0],x[0,::4],h[-1,::4])
    return h

if __name__=='__main__':
    bake('valley',-3000,-60,5,3001,381,near,out)
    bake('horizon',-9000,1840,20,1351,341,relief,out)
