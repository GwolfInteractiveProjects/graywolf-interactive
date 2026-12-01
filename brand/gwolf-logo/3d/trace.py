import numpy as np, cv2, json, sys
from PIL import Image
im=np.array(Image.open('src.png').convert('RGBA'))
H,W=im.shape[:2]
a=im[...,3]
S=2; EPS=float(sys.argv[1]) if len(sys.argv)>1 else 0.5
a2=cv2.resize(a,(W*S,H*S),interpolation=cv2.INTER_CUBIC)
a2=cv2.GaussianBlur(a2,(0,0),1.2)
m=(a2>127).astype(np.uint8)
n,lab,stats,_=cv2.connectedComponentsWithStats(m,8)
x0,y0,x1,y1=192,159,1344,1399
cx=(x0+x1)/2; cy=(y0+y1)/2; sc=2.0/(y1-y0)
def norm(pts):
    return [[round((float(p[0])/S-cx)*sc,5), round(-(float(p[1])/S-cy)*sc,5)] for p in pts]
out=[]
for i in range(1,n):
    x,y,w,h,ar=[int(v) for v in stats[i]]
    if ar<400*S*S: continue
    cm=(lab==i).astype(np.uint8)
    cs,hier=cv2.findContours(cm,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    loops=[]
    for c in cs:
        if cv2.contourArea(c)<60*S*S: continue
        c=cv2.approxPolyDP(c,EPS*S,True)[:,0,:]
        if len(c)>=3: loops.append(norm(c))
    bx=((x/S+w/S/2)-cx)*sc; by=-((y/S+h/S/2)-cy)*sc
    out.append({'id':i,'bbox':[x//S,y//S,w//S,h//S],'center':[round(bx,4),round(by,4)],'loops':loops})
    print(i,[x//S,y//S,w//S,h//S],len(loops),sum(len(l) for l in loops))
r,g,b=[im[...,k].astype(int) for k in range(3)]
eye=((b-r>70)&(g-r>50)&(a>200)).astype(np.uint8)
eye[:580,:]=0; eye[680:,:]=0; eye[:,:880]=0; eye[:,1030:]=0
eye2=cv2.resize(eye*255,(W*S,H*S),interpolation=cv2.INTER_CUBIC)
eye2=cv2.GaussianBlur(eye2,(0,0),1.5)
cs,_=cv2.findContours((eye2>110).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
cs=sorted(cs,key=cv2.contourArea)[-1:]
eyeloops=[norm(cv2.approxPolyDP(c,0.4*S,True)[:,0,:]) for c in cs]
lum=(r*0.3+g*0.59+b*0.11)
sock=(((lum<70)|((b-r>70)&(g-r>50)))&(a>200)).astype(np.uint8)
z=np.zeros_like(sock); z[575:690,840:1070]=sock[575:690,840:1070]; sock=z
s2=cv2.resize(sock*255,(W*S,H*S),interpolation=cv2.INTER_CUBIC)
s2=cv2.GaussianBlur(s2,(0,0),1.2)
s2=cv2.dilate((s2>110).astype(np.uint8),np.ones((3,3),np.uint8))
cs,_=cv2.findContours(s2,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
cs=sorted(cs,key=cv2.contourArea)[-1:]
sockloops=[norm(cv2.approxPolyDP(c,0.4*S,True)[:,0,:]) for c in cs]
print('socket',[len(l) for l in sockloops])
json.dump({'parts':out,'eye':eyeloops,'socket':sockloops,'img':[W,H],'crop':[x0,y0,x1,y1],'scale':sc},open('trace.json','w'))
pv=np.zeros((H,W,3),np.uint8)
for p in out:
    for l in p['loops']:
        pts=np.array([[(q[0]/sc+cx),(-q[1]/sc+cy)] for q in l],np.int32)
        cv2.polylines(pv,[pts],True,(255,255,255),1)
        cv2.putText(pv,str(p['id']),(int(p['center'][0]/sc+cx),int(-p['center'][1]/sc+cy)),0,1.5,(0,0,255),3)
for l in eyeloops:
    pts=np.array([[(q[0]/sc+cx),(-q[1]/sc+cy)] for q in l],np.int32); cv2.polylines(pv,[pts],True,(255,255,0),2)
cv2.imwrite('trace.png',cv2.resize(pv[140:1420,170:1370],(600,640)))
