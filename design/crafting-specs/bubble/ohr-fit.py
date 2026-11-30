import json,math
s=json.load(open('scan.json'))
loc=lambda p:(p[0]-35,p[1]-11)
L=[loc(p) for p in s['L'] if p[1]>=18.5][::-1]   # bottom -> top
T=[loc(p) for p in s['T']]
R=[loc(p) for p in s["R"] if p[1]>=18.5 and p[0]<50]
V=[loc(p) for p in s['V']]
cx,cy,r=30,40.7,26
notch=(9.75,24.5)
# points along the ear, from the notch up the left side, over the tip, down the right side
pts=[notch]+[p for p in L if p[1]<24.2][::1]
pts=[notch]+[p for p in L if p[1]<24.0]
pts+= [T[1],T[2],T[3]] + R + V
# thin: every other point on the long straight runs
def thin(ps):
    out=[ps[0]]
    for i,p in enumerate(ps[1:-1],1):
        if i%2==0 or 4.0<p[1]<7.0: out.append(p)
    out.append(ps[-1]); return out
P=thin(pts)
# end on the circle, tangent to it
th=math.atan2(15.8-cy,22.5-cx); end=(cx+r*math.cos(th),cy+r*math.sin(th)); tdir=(-math.sin(th),math.cos(th))
P[-1]=end
f=lambda v:('%.2f'%v).rstrip('0').rstrip('.')
segs=[]
n=len(P)
for i in range(n-1):
    p0=P[i-1] if i>0 else (2*P[0][0]-P[1][0],2*P[0][1]-P[1][1])
    p1,p2=P[i],P[i+1]
    p3=P[i+2] if i+2<n else None
    c1=(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6)
    if p3 is None:
        k=math.dist(p1,p2)/3; c2=(p2[0]-tdir[0]*k,p2[1]-tdir[1]*k)
    else: c2=(p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6)
    if i==0:  # leave the notch straight toward the next point (a sharp corner)
        c1=(p1[0]+(p2[0]-p1[0])/3,p1[1]+(p2[1]-p1[1])/3)
    segs.append('C%s %s %s %s %s %s'%(f(c1[0]),f(c1[1]),f(c2[0]),f(c2[1]),f(p2[0]),f(p2[1])))
ear='M%s %s '%(f(notch[0]),f(notch[1]))+' '.join(segs)
body=' A26 26 0 0 1 30 14.7 L226 14.7 A26 26 0 0 1 252 40.7 L252 47 A26 26 0 0 1 226 73 L30 73 A26 26 0 0 1 4 47 L4 40.7 A26 26 0 0 1 %s %s Z'%(f(notch[0]),f(notch[1]))
path=ear+body
open('path.txt','w').write(path)
# error: sample the ear beziers, distance from each scanned point
def bez(a,b,c,d,t):
    m=1-t; return tuple(m**3*a[i]+3*m*m*t*b[i]+3*m*t*t*c[i]+t**3*d[i] for i in range(2))
import re
nums=[float(x) for x in re.findall(r'-?\d+\.?\d*',ear)]
cur=(nums[0],nums[1]); samp=[]
for k in range(2,len(nums),6):
    c1=(nums[k],nums[k+1]);c2=(nums[k+2],nums[k+3]);e=(nums[k+4],nums[k+5])
    samp+=[bez(cur,c1,c2,e,t/40) for t in range(41)]; cur=e
errs=[min(math.dist(p,q) for q in samp) for p in pts]
print('points',len(pts),'max err %.2f  mean %.2f (units = ref px)'%(max(errs),sum(errs)/len(errs)))
print(path)
