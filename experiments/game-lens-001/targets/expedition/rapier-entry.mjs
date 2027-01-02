/* Fixed-step physics for a decorative approach to a source portal. */
import RAPIER from '@dimforge/rapier2d-compat';
export async function init(){await RAPIER.init()}
export function flight(){
 const world=new RAPIER.World({x:0,y:0});world.timestep=1/60;
 const body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0,0));
 const ship=world.createCollider(RAPIER.ColliderDesc.ball(.3),body);
 const gate=world.createCollider(RAPIER.ColliderDesc.ball(.5).setTranslation(6,0).setSensor(true));
 body.setLinvel({x:12,y:0},true);
 let steps=0,finished=false;
 return {tick(){if(finished)throw Error('Physics flight already released');world.step();steps++;let x=body.translation().x,hit=world.intersectionPair(ship,gate),done=hit||steps>=90;if(done){world.free();finished=true}return {steps,x,hit,done}},free(){if(!finished){world.free();finished=true}}};
}
