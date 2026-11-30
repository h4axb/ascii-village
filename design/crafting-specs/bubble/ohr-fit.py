# fit the ear as two smooth cubic Béziers (notch -> tip, tip -> arc) to the outline scanned from the reference
import json,math
s=json.load(open('scan.json'))
loc=lambda p:(p[0]-35,p[1]-11)
cx,cy,r=30,40.7,26
L=[loc(p) for p in s['L'] if 18.5<=p[1]<=35.5]
T=[loc(p) for p in s['T'][1:4]]
R=[loc(p) for p in s['R'] if p[1]>=18.5 and p[0]<50]
V=[loc(p) for p in s['V']]
left=L; right=R+V
notch=(9.75,24.5)
ex=25.5; ey=cy-math.sqrt(r*r-(ex-cx)**2); end=(ex,ey)
th=math.atan2(ey-cy,ex-cx); tdir=(-math.sin(th),math.cos(th))
def bez(a,b,c,d,t):
    m=1-t; return (m**3*a[0]+3*m*m*t*b[0]+3*m*t*t*c[0]+t**3*d[0], m**3*a[1]+3*m*m*t*b[1]+3*m*t*t*c[1]+t**3*d[1])
def curve(p):
    tx,ty,ta,ln,l1,l2,r1,r2=p
    tip=(tx,ty); td=(math.cos(ta),math.sin(ta))
    nd=(math.cos(ln),math.sin(ln))
    A=(notch,(notch[0]+nd[0]*l1,notch[1]+nd[1]*l1),(tip[0]-td[0]*l2,tip[1]-td[1]*l2),tip)
    B=(tip,(tip[0]+td[0]*r1,tip[1]+td[1]*r1),(end[0]-tdir[0]*r2,end[1]-tdir[1]*r2),end)
    return A,B
def err(p):
    A,B=curve(p)
    sa=[bez(*A,t/60) for t in range(61)]; sb=[bez(*B,t/60) for t in range(61)]
    e=[min(math.dist(q,z) for z in sa) for q in left]+[min(math.dist(q,z) for z in sa+sb) for q in T]+[min(math.dist(q,z) for z in sb) for q in right]
    return sum(x*x for x in e)/len(e)+0.3*max(e)**2, max(e), sum(e)/len(e)
p=[8.5,4.5,0.0,math.radians(-110),6,2,2,6]
steps=[.2,.2,.1,.05,.8,.5,.5,.8]
best=err(p)[0]
for it in range(60):
    improved=False
    for i in range(len(p)):
        for sgn in (1,-1):
            q=p[:]; q[i]+=sgn*steps[i]
            if q[4]<0 or q[5]<0 or q[6]<0 or q[7]<0: continue
            e=err(q)[0]
            if e<best: best=e;p=q;improved=True
    if not improved: steps=[x*.6 for x in steps]
    if max(steps)<1e-3: break
A,B=curve(p); _,mx,mean=err(p)
f=lambda v:('%.2f'%v).rstrip('0').rstrip('.')
P=lambda pt:f(pt[0])+' '+f(pt[1])
ear='M%s C%s %s %s C%s %s %s'%(P(A[0]),P(A[1]),P(A[2]),P(A[3]),P(B[1]),P(B[2]),P(B[3]))
path=ear+' A26 26 0 0 1 30 14.7 L226 14.7 A26 26 0 0 1 252 40.7 L252 47 A26 26 0 0 1 226 73 L30 73 A26 26 0 0 1 4 47 L4 40.7 A26 26 0 0 1 '+P(notch)+' Z'
open('path.txt','w').write(path)
print('max err %.2f  mean %.2f ref px'%(mx,mean)); print(path)
