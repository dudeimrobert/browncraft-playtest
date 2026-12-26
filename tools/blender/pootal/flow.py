# One RGB texture for the opening: R broad cloud, G and B two sets of bright threads.
import numpy as np,cv2,sys
def perlin(x,y,seed):
    r=np.random.default_rng(seed);p=r.permutation(256);p=np.concatenate([p,p]);g=r.random(256)*2*np.pi
    xi=np.floor(x).astype(int);yi=np.floor(y).astype(int);xf=x-xi;yf=y-yi;f=lambda t:t*t*t*(t*(t*6-15)+10)
    def d(ix,iy,dx,dy):h=g[p[p[(xi+ix)&255]+((yi+iy)&255)]];return np.cos(h)*dx+np.sin(h)*dy
    u,v=f(xf),f(yf);return (d(0,0,xf,yf)*(1-u)+d(1,0,xf-1,yf)*u)*(1-v)+(d(0,1,xf,yf-1)*(1-u)+d(1,1,xf-1,yf-1)*u)*v
def fbm(x,y,s,o=8,r=.62):
    t=0;a=1;n=0
    for i in range(o):t=t+a*perlin(x*2**i,y*2**i,s+i);n+=a;a*=r
    return t/n
N=512;c=np.linspace(-1.2,1.2,N);X,Y=np.meshgrid(c,-c)
def field(sc,seed,dist):
    x,y=X*sc+40,Y*sc+40;dx=perlin(x*1.,y*1.,seed+50)*dist;dy=perlin(x+9,y+9,seed+60)*dist
    n=fbm(x+dx,y+dy,seed);return n/n.std()
a=.5+field(2.2,3,1.1)*.12
rid=lambda s:np.clip(1-np.abs(field(5.5,s,2.0)*.085)*7,0,1)**3
out=np.dstack([rid(41),rid(21),np.clip(a,0,1)])  # BGR
cv2.imwrite(sys.argv[1],(out*255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,92]);cv2.imwrite('flow.jpg',(out*255).astype('u1'))
