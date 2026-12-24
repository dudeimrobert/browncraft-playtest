# Unwraps the rune ring from assets/login-bg.png. Run first, from a work folder: python3 runes_extract.py <repo>
import cv2,numpy as np,sys
im=cv2.imread(sys.argv[1]+'/assets/login-bg.png').astype('f4')/255;k=1672/1400;cx,cy=700*k,398*k;U,V=8192,1024
a=np.linspace(0,2*np.pi,U,endpoint=False);r=np.linspace(195,330,V)[:,None]*k
o=cv2.remap(im,(cx+np.sin(a)[None]*r).astype('f4'),(cy-np.cos(a)[None]*r).astype('f4'),cv2.INTER_CUBIC)
b,g,R=[o[...,i] for i in range(3)];m=np.clip((cv2.GaussianBlur(g*.6+R*.4,(0,0),4)-.62)/.10,0,1)
v=np.arange(V)/V;m*=((v>.30)&(v<.555))[:,None];u=np.arange(U)/U;m*=(((u>.012)&(u<.355))|((u>.645)&(u<.986)))[None]
i0,i1=int(.355*U),int(.645*U);src=int(.03*U);m[:,i0:i1]=m[:,src:src+i1-i0]
band=cv2.resize(m[int(.30*V):int(.555*V)],(8192,512),interpolation=cv2.INTER_CUBIC);band=np.clip((cv2.GaussianBlur(band,(0,0),2.2)-.32)/.36,0,1);cv2.imwrite('runes.png',(band*255).astype('u1'))
