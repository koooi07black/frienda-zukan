"""写真でゲットの見分けデータ pick-vision.bin を作りなおす道具（新しい弾を picks.json に足したあとに使う）

    pip install numpy scipy pillow
    python tools/build_vision.py 作業フォルダ [出力ファイル]

公式画像を作業フォルダに一時保存して（約60MB。終わったら消してよい）、特ちょうの数字だけを書き出す。
作業フォルダは、このリポジトリの外にすること（画像を公開しないため）。
"""
import os;os.environ.setdefault("OPENBLAS_NUM_THREADS","1")
import sys,time,json,hashlib,http.client,numpy as np,scipy.linalg as sl
from concurrent.futures import ProcessPoolExecutor,ThreadPoolExecutor
from urllib.parse import urlsplit
from PIL import Image,ImageFilter
def fname(sp,u):return sp+'/th/'+hashlib.md5(u.encode()).hexdigest()[:12]
def fetch(sp,pj):
    os.makedirs(sp+'/th',exist_ok=True);U=sorted({p['imageUrl'] for p in json.load(open(pj,encoding='utf-8'))});todo=[u for u in U if not os.path.exists(fname(sp,u))]
    def work(ch):
        bad=[]
        for u in ch:
            for _ in range(2):
                try:
                    s=urlsplit(u);c=http.client.HTTPSConnection(s.netloc,timeout=20);c.request('GET',s.path,headers={'User-Agent':'Mozilla/5.0'});r=c.getresponse();b=r.read();c.close()
                    if r.status==200:open(fname(sp,u),'wb').write(b);break
                except OSError:pass
            else:bad.append(u)
        return bad
    bad=sum(ThreadPoolExecutor(5).map(work,[todo[i::5] for i in range(5)]),[])
    if bad:sys.exit('読みこめない画像があります:\n'+'\n'.join(bad))
W,H=192,120;PR=629/389
def load(sp,pj):
    P=json.load(open(pj,encoding='utf-8'));out=[]
    for p in P:
        im=Image.open(fname(sp,p['imageUrl'])).convert('RGBA')
        bg=Image.new('RGBA',im.size,(235,235,235,255));bg.alpha_composite(im);im=bg.convert('RGB');w,h=im.size
        if p.get('crop'):
            cx,cy,cw=p['crop'][:3];a=p['crop'][3] if len(p['crop'])>3 else 0
            cx*=w;cy*=h;cw*=w
            if a:im=im.rotate(a,center=(cx,cy),resample=3)
            b=(cx-cw/2,cy-cw/PR/2,cx+cw/2,cy+cw/PR/2)
        elif min(w,h)>310:
            b=(.144*w,.192*h,.856*w,.806*h) if w>h else (.192*w,.144*h,.806*w,.856*h)
        else:b=(0,0,w,h)
        t=im.crop(tuple(int(round(v)) for v in b))
        if t.height>t.width:t=t.transpose(Image.ROTATE_270)
        out.append(np.asarray(t.resize((W,H),Image.LANCZOS)))
    return P,np.stack(out)
def coeffs(dst,src):
    A=[];
    for (x,y),(u,v) in zip(dst,src):A+= [[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]]
    return np.linalg.solve(np.array(A,float),np.array(src,float).reshape(8))
def light(im,r,hard=1.):
    a=np.asarray(im).astype(np.float32)/255
    a=a**r.uniform(.7,1.5);a=a*(r.uniform(.6,1.25)*r.uniform(.85,1.15,3))
    h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype(np.float32);g=r.uniform(-.35,.35,2);a*=(1+g[0]*(xx/w-.5)+g[1]*(yy/h-.5))[...,None]
    for _ in range(r.integers(0,3)):  # てかり
        cx,cy=r.uniform(0,w),r.uniform(0,h);t=r.uniform(0,3.14);sx=r.uniform(.05,.5)*w*hard;sy=r.uniform(.02,.1)*w*hard
        u=(xx-cx)*np.cos(t)+(yy-cy)*np.sin(t);v=-(xx-cx)*np.sin(t)+(yy-cy)*np.cos(t)
        m=np.exp(-(u/sx)**2-(v/sy)**2)*r.uniform(.3,1);a=a+(1-a)*m[...,None]
    m=a.mean(2,keepdims=True);a=m+(a-m)*r.uniform(.6,1.3)
    a+=r.normal(0,r.uniform(0,.03),a.shape)
    return (np.clip(a,0,1)*255).astype(np.uint8)
def aug(c,r,bgs,jit=.03,rot=5,sh=.03,sc=.05,out=(W,H)):
    # 正準画像を少しずらして貼り、もう一度同じ枠で切りぬく
    th=np.deg2rad(r.uniform(-rot,rot));s=1+r.uniform(-sc,sc);o=np.array([W/2,H/2]);q=[]
    for p in((0,0),(W,0),(W,H),(0,H)):
        v=(np.array(p)-o)*s;v=np.array([v[0]*np.cos(th)-v[1]*np.sin(th),v[0]*np.sin(th)+v[1]*np.cos(th)])
        q.append(v+o+r.uniform(-sh,sh)*W*0+r.uniform(-jit,jit,2)*W)
    d=r.uniform(-sh,sh,2)*W;q=[v+d for v in q]
    k=coeffs(q,[(0,0),(W,0),(W,H),(0,H)])
    im=Image.fromarray(c).transform((W,H),Image.PERSPECTIVE,k,Image.BILINEAR);m=Image.new('L',(W,H),255).transform((W,H),Image.PERSPECTIVE,k,Image.BILINEAR)
    b=Image.fromarray(bgs[r.integers(len(bgs))]) if r.random()<.3 else Image.new('RGB',(W,H),tuple(int(v) for v in r.integers(0,255,3)))
    b.paste(im,(0,0),m)
    if r.random()<.6:b=b.filter(ImageFilter.GaussianBlur(r.uniform(.3,2.5)))
    return light(b,r)
FW,FH=32,20
def feat(a):  # a: (...,H,W,3) uint8 -> cells
    n=a.shape[0];x=a.reshape(n,FH,H//FH,FW,W//FW,3).astype(np.float32).mean((2,4))
    return norm(x)
def norm(x):
    n=x.shape[0];Y=x@np.array([.299,.587,.114],np.float32);c1=x[...,0]-x[...,1];c2=x[...,2]-(x[...,0]+x[...,1])/2
    Y=Y-Y.mean((1,2),keepdims=True);s=np.sqrt((Y**2).mean((1,2),keepdims=True))+4
    c1=c1-c1.mean((1,2),keepdims=True);c2=c2-c2.mean((1,2),keepdims=True)
    return np.concatenate([(Y/s).reshape(n,-1),(c1/s).reshape(n,-1)*.7,(c2/s).reshape(n,-1)*.7],1).astype(np.float32)
def cells(a):n=a.shape[0];return a.reshape(n,FH,H//FH,FW,W//FW,3).astype(np.float32).mean((2,4))
def job(a):
    C,K,seed=a;r=np.random.default_rng(seed);return cells(np.stack([aug(c,r,C,jit=.025,sh=.035) for c in C for _ in range(K)])).astype(np.uint8)
def lda(X,y,n,K,d,reg):
    M=X.reshape(n,K,-1).mean(1);D=X-M[y];Sw=D.T@D/len(D);mu=M.mean(0);B=(M-mu).T@(M-mu)/n
    V=sl.eigh(B,Sw+np.eye(len(Sw))*np.trace(Sw)/len(Sw)*reg,subset_by_index=[len(Sw)-d,len(Sw)-1])[1][:,::-1]
    return mu,V,(M-mu)@V
def centers(A,k):  # 粗い探しでは、似たピックをまとめた代表だけと比べる
    c=A[np.random.default_rng(1).choice(len(A),k,replace=False)]
    for _ in range(25):
        g=(A@c.T).argmax(1);c=np.stack([A[g==i].mean(0) if (g==i).any() else c[i] for i in range(k)]);c/=np.linalg.norm(c,axis=1,keepdims=True)
    return c
if __name__=='__main__':
    if len(sys.argv)<2:sys.exit(__doc__)
    sp=sys.argv[1];root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));pj=root+'/picks.json';dst=sys.argv[2] if len(sys.argv)>2 else root+'/pick-vision.bin'
    t=time.time();fetch(sp,pj);P,C=load(sp,pj);n=len(C);K=10
    with ProcessPoolExecutor(4) as ex:X=np.concatenate(list(ex.map(job,[(C[s],K,i) for i,s in enumerate(np.array_split(np.arange(n),16))])))
    y=np.repeat(np.arange(n),K)
    X=X.astype(np.float32);co=X.reshape(-1,FH//2,2,FW//2,2,3).mean((2,4));out=b'';head={'ids':[p['id'] for p in P],'parts':[]}
    for nm,x,d in(('coarse',co,16),('fine',X,128)):
        mu,V,A=lda(norm(x),y,n,K,d,.05);A=A/np.linalg.norm(A,axis=1,keepdims=True)
        A=centers(A,320) if nm=='coarse' else A;off=mu@V;sc=np.abs(V).max(0)/127;q=np.round(V/sc).astype(np.int8);qa=np.round(A*127/np.abs(A).max()).astype(np.int8)
        part={'name':nm,'dim':d,'len':V.shape[0],'scale':[float('%.6g'%v) for v in sc],'off':[float('%.6g'%v) for v in off],'at':len(out),'n':len(A)};out+=q.T.tobytes()+qa.tobytes();head['parts'].append(part)
    j=json.dumps(head,separators=(',',':'),ensure_ascii=False).encode();open(dst,'wb').write(len(j).to_bytes(4,'little')+j+out);print('model KB',(len(j)+len(out))//1024,time.time()-t)
