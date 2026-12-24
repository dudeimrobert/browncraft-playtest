import cv2,numpy as np
def fix(src,dst,W,H):
    m=cv2.imread(src,0);U=m.shape[1];k=U/2048;s=lambda a,b:slice(int(a*k),int(b*k));o=m.copy()
    def put(a,b,c,d):   # copy glyphs c..d centred into the gap a..b
        g=m[:,s(c,d)];o[:,s(a,b)]=0;x=int(((a+b)/2)*k-g.shape[1]/2);o[:,x:x+g.shape[1]]=g
    put(30,172,522,664);put(730,866,1024+520,1024+622);put(1024+793,1024+985,340,500)
    n,l,st,_=cv2.connectedComponentsWithStats((o>60).astype('u1'))
    for i in range(1,n):
        if st[i,4]<60*k*k*(m.shape[0]/128/k)*.5 : o[l==i]=0
    h=int(m.shape[0]*.04);o[:h]=0;o[-h:]=0
    cv2.imwrite(dst,cv2.resize(o,(W,H),interpolation=cv2.INTER_AREA));return o
o=fix('runes.png','runes-film.png',8192,512);g=cv2.resize(o,(2048,128),interpolation=cv2.INTER_AREA);cv2.imwrite('runes-game.png',cv2.merge([g,g,g]));cv2.imwrite('r.jpg',np.vstack([g[:,:1024],g[:,1024:]]))
