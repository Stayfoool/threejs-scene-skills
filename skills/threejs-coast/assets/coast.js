// MIT · Copyright (c) 2026 Stayfoool
import * as T from 'three';

export const chapter={
  number:'05',title:'海岸与海浪',background:0xbddfeb,fog:[17,48],
  labels:{swell:'近岸长涌',foam:'礁石泡沫',shallows:'浅海色差',boat:'帆船随浪'},
  defaults:{swell:true,foam:true,shallows:true,boat:true},
  views:{
    all:[[5,3.2,9],[.4,.52,-2],42,'从右前方看涌浪经过礁石，帆船按同一波面起伏。'],
    swell:[[4.8,1.35,5],[1,.44,-4],34,'看波峰遮挡和亮暗，靠岸加密的网格承担实际位移。'],
    foam:[[-2.2,2.5,4.3],[-2.5,0,.3],40,'泡沫从礁石边缘展开再消退。'],
    shallows:[[4.8,6.2,10],[1.3,0,3],50,'近岸偏浅绿，越往外越蓝，斜看时浅色减弱。'],
    boat:[[5.9,1.45,1],[2,1,-4],31,'跟踪桅杆倾角和船身吃水。关掉随浪可见静止的船。']
  },
  pairs:[['swell',25,.14,1.45],['foam',25,.14,.7],['shallows',20,.17,1],['boat',28,.135,1.42]]
};
function release(root){
  const resources=new Set();
  root.traverse(m=>{
    if(m.isInstancedMesh) resources.add(m);
    if(m.geometry) resources.add(m.geometry);
    if(m.material) resources.add(m.material);
  });
  root.removeFromParent();
  for(const resource of resources) resource.dispose();
}

// Direction, frequency in time, amplitude. The hull and GPU read the same waves.
const waves=[[.93,.47,1.79,.135],[-.58,1.42,2.41,.069],[.24,.72,1.18,.101]];
export function waveAt(x,z,t){
  let height=0,slopeX=0,slopeZ=0;
  for(const [a,b,w,h] of waves){
    const phase=a*x+b*z-w*t;
    height+=h*Math.sin(phase);
    slopeX+=a*h*Math.cos(phase);
    slopeZ+=b*h*Math.cos(phase);
  }
  const mask=1-T.MathUtils.smoothstep(Math.hypot(x,z),12,29);
  return {height:height*mask,slopeX:slopeX*mask,slopeZ:slopeZ*mask};
}

export function createScene({segments=152}={}){
  const object=new T.Group();
  const rocks=[[-2.4,.32,1.09,.79],[-1.17,-.63,.56,.46],[-3.62,-.97,.91,.6],
    [3.42,2.5,.64,.47],[4.3,2.16,.41,.38],[-5.33,-5,1.7,.94]];
  const uniforms={time:{value:0},swell:{value:1},foam:{value:1},shallows:{value:1},
    waves:{value:waves.map(w=>new T.Vector4(...w))},reefs:{value:rocks.map(r=>new T.Vector4(...r))}};
  const water=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:`
      uniform vec4 waves[3];uniform float time,swell;
      varying vec3 p; varying vec2 slope;
      void main(){
        p=position;slope=vec2(0.);
        float mask=1.-smoothstep(12.,29.,length(p.xz));
        for(int j=0;j<3;j++){
          vec4 w=waves[j];
          float a=dot(p.xz,w.xy)-time*w.z;
          p.y+=sin(a)*w.w*mask*swell;
          slope+=w.xy*cos(a)*w.w*mask*swell;
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform vec4 reefs[6];uniform float time,foam,shallows;
      varying vec3 p; varying vec2 slope;
      float hash(vec2 v){return fract(sin(dot(v,vec2(85.17,51.71)))*3793.24);}
      float grain(vec2 v){
        vec2 i=floor(v),f=smoothstep(vec2(0.),vec2(1.),fract(v));
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec3 ray=normalize(cameraPosition-p);
        float n=grain(p.xz*vec2(3.,6.)-vec2(time*.69,time*1.21));
        float fine=grain(p.xz*vec2(9.,21.)+n*1.72-time);
        float shore=6.5-p.z+.65*sin(.73*p.x)+.28*sin(p.x*2.1);
        float shallow=(1.-smoothstep(1.,11.,shore))*smoothstep(.01,.34,ray.y)*shallows;
        vec3 deep=mix(vec3(.062,.35,.56),vec3(.079,.53,.67),smoothstep(-16.,1.,p.z));
        vec3 lagoon=mix(vec3(.57,.876,.74),vec3(.073,.73,.72),smoothstep(.5,6.8,shore));
        vec3 color=mix(deep,lagoon,shallow);
        color*=.93+.12*n+.09*fine+.55*slope.x-.84*slope.y;
        color+=vec3(.19,.26,.23)*smoothstep(.119,.29,p.y+.12*(n-.5));
        color+=.23*smoothstep(.72,.92,fine+.26*slope.x)*smoothstep(.41,.77,n);
        if(foam>.5)for(int i=0;i<6;i++){
          vec4 rock=reefs[i];
          float d=length((p.xz-rock.xy)/rock.zw);
          if(d<2.6){
            float run=.5+.5*sin(1.79*time-dot(rock.xy,vec2(.93,.47)));
            float edge=d-(1.05+.69*run+.43*(n-.5)+.32*(fine-.5));
            float strands=1.-smoothstep(.03,.20,abs(edge));
            float lace=smoothstep(.46,.84,n*.6+fine*.51+.14*run)*(1.-smoothstep(-.2,.17,edge));
            color=mix(color,vec3(.89,.99,.94),min(.95,.65*strands+lace));
          }
        }
        float wet=shore+p.y*1.9+.14*n;
        color=mix(vec3(.92,.787,.561)*(.95+.1*fine),color,smoothstep(-.13,.1,wet));
        color+=.27*(1.-smoothstep(.01,.23,abs(wet-.22)))*n;
        gl_FragColor=vec4(mix(color,vec3(.74,.877,.92),smoothstep(17.,48.,distance(p,cameraPosition))),1.);
      }`
  });
  const grid=new T.PlaneGeometry(2,2,segments,segments);
  grid.rotateX(-Math.PI/2);
  const attr=grid.attributes.position;
  const stretch=v=>v*13+Math.sign(v)*Math.abs(v)**6*46;
  for(let i=0;i<attr.count;i++)attr.setXYZ(i,stretch(attr.getX(i)),0,stretch(attr.getZ(i)));
  const flat=new T.PlaneGeometry(118,118).rotateX(-Math.PI/2);
  const sea=new T.Mesh(grid,water);
  object.add(sea);
  const cliffs=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),
    new T.MeshLambertMaterial({flatShading:true}),rocks.length*3);
  const dummy=new T.Object3D();
  rocks.forEach(([x,z,w,d],i)=>{
    for(let j=0;j<3;j++){
      dummy.position.set(x+w*.41*Math.sin(j*3.7),.055-j*.036,z+d*.33*Math.sin(5*j));
      dummy.scale.set(w*(j?.56:.94),w*(.74-j*.092),d*.96);
      dummy.rotation.set(.15+.07*i,.21*j,.21-.29*j);
      dummy.updateMatrix();
      cliffs.setMatrixAt(i*3+j,dummy.matrix);
      cliffs.setColorAt(i*3+j,new T.Color([0x5d554a,0x807261,0x4b4944][j]));
    }
  });
  object.add(cliffs);
  const boat=new T.Group();
  object.add(boat);
  const hullGeo=new T.CylinderGeometry(.57,.36,.244,12);
  hullGeo.scale(1.94,1,.63);
  const hull=new T.Mesh(hullGeo,new T.MeshLambertMaterial({color:0x853e28}));
  hull.position.y=.077;
  const mast=new T.Mesh(new T.CylinderGeometry(.014,.027,2.21,6),new T.MeshBasicMaterial({color:0x50352a}));
  mast.position.y=1.2;
  boat.add(hull,mast);
  for(const side of [-1,1]){
    const geo=new T.BufferGeometry(),v=[],idx=[];
    for(let j=0;j<=9;j++){
      const a=j/9;
      v.push(side*(.03+.86*a),.32-.029*Math.sin(a*3.14),.21*Math.sin(a*3.14));
    }
    v.push(.025*side,side<0?1.98:2.31,0);
    for(let j=0;j<9;j++)idx.push(10,j,j+1);
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geo.setIndex(idx);geo.computeVertexNormals();
    boat.add(new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,color:side<0?0xffe1a7:0xfffaf0})));
  }
  function update(time,flags={}){
    const f={...chapter.defaults,...flags};
    uniforms.time.value=time;
    sea.geometry=f.swell?grid:flat;
    for(const key of ['swell','foam','shallows'])uniforms[key].value=+f[key];
    const {height,slopeX,slopeZ}=waveAt(2,-4,time);
    const bob=+(f.boat && f.swell);
    boat.position.set(2,bob*height,-4);
    boat.rotation.set(-bob*Math.atan(slopeZ),-.23,bob*Math.atan(slopeX),'ZXY');
  }
  update(0);
  return {object,update,boat,dispose(){(sea.geometry===grid?flat:grid).dispose();release(object);}};
}
