// MIT · Copyright (c) 2026 Stayfoool
import * as T from 'three';

// Two staggered shelterbelts in the XZ plane. Static stand-ins for distant views.
export function createGrove({seed=17, groups=12, spacing=6, height=6}={}) {
  const object=new T.Group();
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const trunk=new T.InstancedMesh(new T.CylinderGeometry(.025,.05,1,5,1,true),
    new T.MeshLambertMaterial({color:0x594638}),groups*8);
  const crown=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
    new T.MeshLambertMaterial({flatShading:true}),groups*40);
  const item=new T.Object3D();
  const place=(mesh,i,x,y,z,w,h,r)=>{
    item.position.set(x,y,z);
    item.rotation.set(.06,rand()*6.28,.18*(rand()-.5));
    item.scale.set(w,h,r);
    item.updateMatrix();
    mesh.setMatrixAt(i,item.matrix);
  };
  let i=0;
  for (let row=0;row<2;row++) {
    for (let g=0;g<groups;g++) {
      const x0=(g-(groups-1)/2+.45*row+rand()*.32)*spacing;
      const z0=-row*spacing*1.4;
      for(let j=0;j<4;j++,i++){
        const x=x0+(rand()-.5)*spacing*.89, z=z0+rand()*spacing*.5;
        const h=height*(.59+rand()*.53+row*.26);
        const slender=rand()<.42;
        const tint=new T.Color(row ? 0x648779 : 0x507842).multiplyScalar(.7+.48*rand());
        place(trunk,i,x,.32*h,z,h,.64*h,h);
        for(let k=0;k<5;k++){
          const theta=k*2.4;
          const size=slender ? .19-.019*k : .22;
          const reach=h*(slender ? .04 : k===4 ? 0 : .133);
          place(crown,i*5+k,x+reach*Math.sin(theta),h*(slender?.42+.126*k:.55+.062*k),
            z+reach*Math.cos(theta),h*size,h*(slender?.25:.23),h*size);
          crown.setColorAt(i*5+k,tint.clone().multiplyScalar(.8+k*.12));
        }
      }
    }
  }
  object.add(trunk,crown);
  return {object,dispose(){
    object.removeFromParent();
    for(const part of [trunk,crown]){part.dispose();part.material.dispose();part.geometry.dispose();}
  }};
}
