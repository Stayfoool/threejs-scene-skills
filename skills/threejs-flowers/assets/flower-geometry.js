import {random} from './blooming.js'

// Vertex layout in floats: open xyz, folded xyz, attachment xyz,
// organ (stem, leaf, petal, sepal, pollen), light, delay, surface uv.
export function flowerGeometry(type,level){
  return type==='rose'?roseGeometry(level):trailGeometry(type,level)
}

// Share the surface profiles between static plants and animated borders.
// The caller packs vertices for its own shader. All dimensions are in flower radii.
const tau=2*Math.PI
function frame([x,y,z],az,tilt){
  const c=Math.cos(az),s=Math.sin(az),u=Math.sin(tilt),v=Math.cos(tilt)
  return (a,d,w,h)=>{
    const t=Math.cos(a)*d-Math.sin(a)*w,k=Math.sin(a)*d+Math.cos(a)*w
    return [x+t*c+(v*k+u*h)*s,y+v*h-u*k,z-t*s+(v*k+u*h)*c]
  }
}

function corolla(type,axis,r,spin,level,vertex,tri){
  const cup=type==='tulip',count=cup?6:8
  const rows=level===2?[.18,.39,.61,.8,.94,1]:level?[.31,.64,.88,1]:[.54,1]
  const steps=level===2?6:level?4:2
  const at=(a,d,w,y)=>axis(a,d*r,w*r,y*r)
  const phase=Math.sin(spin*8.61)
  let perch
  for(let j=0;j<count;j++){
    const a=spin+j*tau/count+.035*Math.sin(j*19.3),inner=cup&&j%2
    const bend=Math.sin(3.7*j+spin*4),reach=1+.076*Math.sin(8.23*j+spin)
    const tone=(inner?.89:1)*(.98+.065*Math.cos(2*j+spin))
    function petal(t,v){
      const e=v*v,tip=t*t*t
      let p,lit
      if(cup){
        // Two interlocking sets of three petals wrap around the pistil.
        const width=(.76+.39*Math.sin(2.95*t)-.19*tip)*(inner?.94:1)
        const u=t-e*tip*.104
        const d=(.63*Math.sin(2.93*u)+(.52+.08*phase)*u)*(inner?.78:1)
        const rim=.076*tip*(1+phase+.67*bend)
        const h=(1.83+.09*bend+(inner?.09:0))*u+.033*tip*Math.sin(v*6+a)
        const angle=a+v*width+.13*t
        p=at(angle,d+rim+.024*Math.sin(5*v)*t,0,h)
        lit=(.54+.6*Math.sin(t*1.66)+.11*tip-.32*e+.175*Math.sin(angle+.7))*tone
        if(!j&&t===1&&!v)perch=p
      }else{
        // Curled margins, a shallow groove and a scalloped, slightly split lip.
        const notch=.033*(1+Math.cos(v*9))+.087*e
        const u=t-tip*notch,w=v*(.49*Math.sin(2*t)+.053*t-.115*tip)
        const h=.14*t+.23*Math.sin(2.66*t)*(.53+.34*phase)+(.12+.19*bend)*tip+
          .124*e*t+.046*Math.sin(v*9+a)*tip+.084*v*bend*t
        p=at(a+.075*t,u*reach,w,h)
        lit=tone*(.77+.32*t+.09*Math.sin(3.14*t)+.09*bend*v-.14*e+.05*Math.sin(9*v)*t)
      }
      const folded=at(a,.33*Math.sin(2.85*t),v*.18*Math.sin(t*2.7),t*(cup?1.43:.82))
      return vertex(p,2,lit,v,t,folded,j*.013)
    }
    let prev
    const root=petal(0,0)
    for(const t of rows){
      const row=[]
      for(let k=0;k<=steps;k++){
        const p=petal(t,k*2/steps-1)
        row.push(p)
        if(!k)continue
        if(prev)tri(prev[k-1],prev[k],p)
        tri(prev?prev[k-1]:root,row[k-1],p)
      }
      prev=row
    }
  }
  function pollen(a,d,w,h,l){
    return vertex(at(a,d,w,h),4,l,0,0,at(a,d*.19,w*.19,h*.66),0)
  }
  const n=level?14:7
  const center=pollen(0,0,0,cup?.92:.26,1.06)
  const edge=a=>pollen(a,cup?.081:.242,0,cup?.08:.055,.63+.13*Math.cos(a))
  for(let i=0;i<n;i++)tri(center,edge(i*tau/n),edge((i+1)*tau/n))
  if(level){
    const florets=cup?6:level===2?28:11
    for(let i=0;i<florets;i++){
      const a=i*2.4+spin,d=cup?.185:.218*Math.sqrt((i+.5)/florets)
      const h=cup?.75:.294-.81*d*d-.49*d+.027*Math.sin(4*i)
      const foot=pollen(a,d,0,cup?.08:h-.108,.53)
      const left=pollen(a,d,-.046,h,.88),right=pollen(a,d,.046,h,1.22)
      const peak=pollen(a,d+.042,0,h+.048,1.45)
      tri(foot,left,right);tri(left,right,peak);tri(foot,right,peak)
    }
  }
  return perch||at(0,0,0,.31)
}

// Long folded, twisting blades on tulips and finely divided cosmos foliage.
function stemLeaves(cup,at,az,h,level,vertex,tri){
  const n=cup?3:4+level
  for(let j=0;j<n;j++){
    const a=az+2.4*j,t=cup?.026+.073*j:.14+.51*j/n
    const base=at(t),phase=Math.sin(3*a+.4)
    const length=cup?.215+.051*phase:(.158+.035*phase)*Math.min(1,h*1.85)
    const leaf=(u,v,branch=0)=>{
      const angle=a+(cup?.54*u*phase:0),s=Math.sin(angle),c=Math.cos(angle)
      const l=cup?length*u*u:length*u
      const side=cup?v*(.045+.012*phase)*Math.sin(u*Math.PI)**.77:branch+v*.006
      const rise=cup?h*((.88-.084*j)*u-.19*u**4)+(.024*v*v+.03*phase*v)*Math.sin(Math.PI*u):
        .073*u+.04*Math.sin(u*3)+Math.abs(branch)*.42
      const p=[base[0]+l*s+side*c,base[1]+rise,base[2]+l*c-side*s]
      return vertex(p,base,.69+.49*u+.17*t+.16*phase+.17*v-.12*v*v,t,v,u)
    }
    if(cup){
      let prev
      const steps=[3,5,8][level]
      for(let k=0;k<=steps;k++){
        const row=[-1,0,1].map(v=>leaf(k/steps,v))
        if(prev)for(let i=0;i<2;i++){
          tri(prev[i],prev[i+1],row[i]);tri(row[i],prev[i+1],row[i+1])
        }
        prev=row
      }
    }else{
      const m=leaf(.55,1),l=leaf(.55,-1)
      tri(leaf(0,0),l,m);tri(l,m,leaf(1,0))
      for(let k=0;k<=level;k++)for(const side of [-1,1]){
        const u=.15+k*.2
        tri(leaf(u,-1),leaf(u+.14,1),leaf(u+.34,0,side*length*(.4-.31*u)))
      }
    }
  }
}

// A shared branch skeleton, with a folded and an open position for every
// petal. The shader unfurls each whorl around its own tilted calyx.
function roseGeometry(detail){
  const data=[],sites=[]
  const tri=(a,b,c)=>data.push(...a,...b,...c)
  const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)}
  const stems=[3,5,7][detail],sides=detail===2?5:3
  for(let i=0;i<stems;i++){
    const rand=random(527+i*2389)
    const phi=i*2.4+.3,spread=i?.34+.13*Math.cos(i*4):.048
    const h=i?1.1+.17*Math.sin(i*3.91):1.37
    const lag=i?.13+i*.083:0
    const root=t=>[Math.sin(phi)*spread*t*(1.65-.65*t),h*t,Math.cos(phi)*spread*t*(1.65-.65*t)]
    const tip=root(1)
    sites.push(tip)
    const stem=(t,j)=>{
      const a=j*tau/sides,w=.014-.008*t,[x,y,z]=root(t)
      const p=[x+w*Math.cos(a),y,z+w*Math.sin(a)]
      return [...p,...p,...p,0,.62+.18*Math.cos(a)+t*.17,lag,0,0]
    }
    for(let j=0;j<sides;j++)for(let k=0;k<3;k++){
      const t=k/3,u=(k+1)/3
      quad(stem(t,j),stem(t,j+1),stem(u,j+1),stem(u,j))
    }
    const leaves=[5,8,11][detail]
    for(let j=0;j<leaves;j++){
      const t=.105+j*.78/leaves,base=root(t),a=phi+j*2.4
      const len=(.18+.136*rand())*(1.18-.45*t),rise=.04+.37*rand()
      const c=Math.cos(a),s=Math.sin(a)
      function leaf(u,v){
        const d=u*len,w=v*len*.302
        const p=[base[0]+c*d-s*w,base[1]+rise*d+.067*Math.sin(u*3.14)-.031*Math.abs(v),base[2]+s*d+c*w]
        const tone=(.73+.32*t)*(.92+.19*Math.cos(a)+.2*u-.28*Math.abs(v)+.12*v)
        return [...p,...base,...base,1,tone,lag*.31+.7*t-.16,v,u]
      }
      for(const side of [-1,1]){
        const mid=leaf(.48,0),edge=leaf(.47,side)
        if(detail===2){
          const lower=leaf(.23,.76*side),upper=leaf(.73,.65*side)
          tri(leaf(0,0),mid,lower);tri(mid,lower,edge);tri(mid,edge,upper);tri(mid,upper,leaf(1,0))
        }else{tri(leaf(0,0),edge,mid);tri(mid,edge,leaf(1,0))}
      }
    }
    const tilt=i?.42+.51*Math.sin(i*3.57)**2:.41
    const ca=Math.cos(phi),sa=Math.sin(phi),ct=Math.cos(tilt),st=Math.sin(tilt)
    const r=i?.124+.017*Math.cos(i*1.9):.153
    function axis(a,d,w,y){
      const x=d*Math.cos(a)-w*Math.sin(a),z=d*Math.sin(a)+w*Math.cos(a)
      return [tip[0]+r*(ca*x+sa*(ct*z+st*y)),tip[1]+r*(ct*y-st*z),tip[2]+r*(ca*(ct*z+st*y)-sa*x)]
    }
    sites[i]=axis(0,0,0,.71)
    const layers=[2,3,5][detail]
    for(let j=0;j<layers;j++){
      const k=j/(layers-1),n=(detail?8:6)-Math.round(4*k)
      for(let m=0;m<n;m++){
        const a=phi+m*tau/n+j*2.31+.09*rand(),reach=(1-.77*k)*(.91+.15*rand())
        const width=reach*Math.min(.98,4.7/n),tone=.91+.16*rand()
        function petal(t,w){
          const edge=w*w,lip=t*t*t,turn=a+.38*t+.17*k
          const d=reach*(t+.12*Math.sin(t*3)-.19*edge)
          const height=.04+t*(.73+.23*k)-(.51-.22*k)*lip+.18*edge+.06*Math.sin(5*w+a)*lip+.04*w
          const open=axis(turn,d,width*w,height)
          const folded=axis(a,.315*Math.sin(2.83*t)*(1-.5*k),.19*w,1.03*t-.08*edge)
          return [...open,...folded,...tip,2,tone*(.53+.61*t-.19*k+.14*w+.1*edge),lag+k*.21,w,t]
        }
        const base=petal(0,0)
        let previous
        const rows=detail===2?[[.42,.66],[.74,.97],[.935,.83],[1,.45]]:[[.66,.76],[1,.53]]
        for(const [t,width] of rows){
          const row=[]
          for(let u=-1;u<=1;u+=detail===2?.5:1)row.push(petal(t-.08*u*u*t*t,width*u))
          for(let u=1;u<row.length;u++){
            if(previous)quad(previous[u-1],previous[u],row[u],row[u-1])
            else tri(base,row[u-1],row[u])
          }
          previous=row
        }
      }
    }
    for(let j=0;j<5;j++){
      const pt=(d,w,t)=>[...axis(j*tau/5,d,w,t),...axis(j*tau/5,d*.51,w,t+d*.86),...tip,3,.79+d*.53,lag,0,0]
      tri(pt(0,0,-.17),pt(.23,-.16,.03),pt(.61,0,.06))
      tri(pt(0,0,-.17),pt(.23,.16,.03),pt(.61,0,.06))
    }
  }
  return {data:new Float32Array(data),sites}
}


const stems={
  hydrangea:[3,5,6],lavender:[7,12,18],cosmos:[4,7,10],tulip:[3,5,7]
}
function trailGeometry(type,level){
  const ball=type==='hydrangea',spike=type==='lavender',cup=type==='tulip'
  const data=[],sites=[],count=stems[type][level]
  const tri=(a,b,c)=>data.push(...a,...b,...c)
  const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)}
  const point=(p,base,kind,tone,lag,u=0,v=0,closed=p)=>[...p,...closed,...base,kind,tone,lag,u,v]
  for(let i=0;i<count;i++){
    const rng=random(48933+i*6571)
    const az=i*2.4+.27,dx=Math.sin(az),dz=Math.cos(az)
    const radius=i?(ball?.418:cup?.24:spike?.29:.32)*Math.sqrt(.24+.76*((i*7)%19)/18):.018
    const h=(ball?.99:spike?.87:cup?.568:.94)*(i?.66+.29*rng():1)
    // Sample the same two stem segments for leaf attachments and tube vertices.
    const spread=t=>radius*(spike?.58+.42*t:.24+.76*(t<=.5?.5*t:1.5*t-.5))
    const at=t=>[dx*spread(t),h*t,dz*spread(t)]
    const top=at(1),lag=i?.12+.54*rng():0
    const tube=(j,t)=>{
      const a=tau*j/3,[x,y,z]=at(t),w=ball?.012:cup?.009:spike?.0038:.0048
      const p=[x+w*Math.cos(a),y,z+w*Math.sin(a)]
      return point(p,p,0,.83+.23*Math.cos(a),lag)
    }
    for(let j=0;j<3;j++)for(let k=0;k<2;k++){
      const t=k*.5
      quad(tube(j,t),tube(j+1,t),tube(j+1,t+.5),tube(j,t+.5))
    }
    if(cup||type==='cosmos'){
      const blade=(p,base,l,t,v,u)=>point(p,base,1,l,lag*.22+t*.65,v,u,base)
      stemLeaves(cup,at,az,h,level,blade,tri)
    }
    const leaves=spike?7+level*2:ball?4+level*2:0
    for(let j=0;j<leaves;j++){
      const t=.11+(ball?.64:.53)*j/leaves
      const base=at(t),a=az+j*2.39,s=Math.sin(a),c=Math.cos(a)
      const length=(ball?.345:.145)*(.78+.36*rng())
      const width=length*(ball?.44:.15)
      const rise=(ball?.058:.128)*(.72+.4*rng())
      function leaf(u,v){
        const d=length*u,w=width*v
        const arch=(ball?.105:.042)*Math.sin(Math.PI*u)
        const p=[base[0]+d*s+w*c,base[1]+rise*u+arch-.021*Math.abs(v),base[2]+d*c-w*s]
        return point(p,base,1,.86+.27*t+.18*u-.19*Math.abs(v)+.13*v+.11*s,lag*.22+t*.65,v,u,base)
      }
      const rows=level&&ball?[[.22,.7],[.49,1],[.74,.68]]:[[.49,1]]
      for(const side of [-1,1]){
        let mid=leaf(0,0),edge
        for(const [u,v] of rows){
          const m=leaf(u,0),e=leaf(u,v*side)
          if(edge)quad(mid,edge,e,m)
          else tri(mid,m,e)
          mid=m;edge=e
        }
        tri(mid,edge,leaf(1,0))
      }
    }
    function disc(axis,r,y,light,delay){
      const p=(a,d,h,l)=>point(axis(a,d,0,h),top,4,l,delay,0,0,axis(a,d*.23,0,h*.54))
      const center=p(0,0,y+r*.5,light*1.21)
      for(let j=0;j<8;j++)tri(center,p(j*tau/8,r,y,light*.78),p((j+1)*tau/8,r,y,light))
    }
    if(ball){
      const florets=[13,29,54][level],size=i?.175+.026*Math.sin(az):.207
      sites.push([top[0],h+size*1.06,top[2]])
      for(let j=0;j<florets;j++){
        const t=j/florets,phi=j*2.4+az,tilt=Math.acos(1-t*1.36)
        const d=size*Math.sin(tilt),y=size*Math.cos(tilt)
        const origin=[top[0]+d*Math.sin(phi),h+y,top[2]+d*Math.cos(phi)]
        const axis=frame(origin,phi,tilt),r=size*[.615,.431,.322][level]
        const tone=(1.06-.31*t)*(.86+rng()*.26),delay=lag+.19*(1-t)
        const centre=point(origin,top,2,tone*.67,delay,0,0,at(1.032))
        for(let k=0;k<4;k++){
          const a=k*tau/4+phi
          const petal=(u,v,l)=>{
            const p=axis(a,u*r,v*r*.52,(.18*u+.23*v*v)*r)
            const closed=p.map((n,j)=>top[j]+(n-top[j])*.22)
            return point(p,top,2,l*tone,delay,v,u,closed)
          }
          const left=petal(.6,-1,.89),right=petal(.6,1,1),tip=petal(1,0,1.26)
          if(level===2){
            const m=petal(.57,0,1.16)
            tri(centre,left,m);tri(centre,m,right)
            for(const sign of [-1,1])quad(m,sign<0?left:right,petal(.88,sign*.79,1.12),tip)
          }else{tri(centre,left,tip);tri(centre,tip,right)}
        }
        if(level===2)disc(axis,r*.124,r*.08,1,delay)
      }
    }else if(spike){
      sites.push([top[0],h+.026,top[2]])
      const length=.155+rng()*.091
      for(let j=0;j<[5,8,11][level];j++){
        const t=j/[5,8,11][level],base=at(1-t*length/h)
        const delay=lag+.27*(1-t)
        for(let k=0;k<(level?4:3);k++){
          const phi=j*2.4+k*tau/(level?4:3)+rng()*.49
          const axis=frame(base,phi,.51+.57*rng())
          const r=(.021+.014*t)*(.79+.44*rng())*(level?1:1.28)
          const floret=(u,v,y,tone)=>point(axis(0,r*u,r*v,r*y),base,2,tone,delay,u,y,axis(0,r*u*.25,r*v*.25,r*y*.24))
          const foot=floret(0,0,0,.47),lip=floret(0,.12,1,1.14)
          const throat=floret(0,-.17,.67,.75)
          for(const sign of [-1,1]){
            const edge=floret(.42*sign,.05,.65,.69+.21*rng())
            tri(foot,edge,lip)
            if(level){
              const rim=floret(sign*.33,-.21,.96,1.04)
              tri(lip,edge,rim)
              tri(throat,edge,rim)
              if(level===2){
                const lobe=floret(sign*.21,-.37,1.13,1.23)
                tri(throat,rim,lobe);tri(lip,rim,lobe)
              }
            }
          }
        }
      }
    }else{
      const axis=frame(top,az,cup?.06+.24*rng():.23+.63*rng())
      const r=(cup?.079:.097)*(.86+rng()*.24)
      const vertex=(p,kind,l,v,t,closed,delay)=>point(p,top,kind,l,lag+delay,v,t,closed)
      sites.push(corolla(type,axis,r,az,level,vertex,tri))
    }
  }
  return {data:new Float32Array(data),sites}
}
