// Applied after surveying V42 settlements and roads. The deformation is
// sampled by the same tile lattice for rendering, locomotion and vehicles.
export function fold(w,x,z,h){
  const n=(a,b,s)=>w.terrainNoise(a,b,s)-.5;
  const u=x+93*n(x/313,z/238,204)+27*n(x/92,z/106,210);
  const v=z+121*n(x/321,z/278,198)+14*n(x/69,z/79,282);
  const meadow=9*n(u/190,v/178,19)+3.6*n(u/62,v/66,72)+1.4*n(u/29,v/31,564);
  const north=w.smooth(-1880,-1330,v)*(1-w.smooth(780,1440,u))*
    w.smooth(-1640,-880,u)*(1-w.smooth(-905,-352,v));
  const high=w.smooth(29,151,h);
  if(north+high<.005)return meadow;
  const line=v+1150+.14*u+68*Math.sin(u*.006);
  const shelf=Math.exp(-((line/392)**2));
  const shoulder=Math.exp(-(((line-298)/221)**2));
  const flanks=w.smooth(6,44,h);
  // Fold the coordinate system across the range. Ridged octaves carry
  // less weight in valleys so the stream cuts stay broad and readable.
  let crag=0,amplitude=1,feedback=1;
  for(let j=0;j<4;j++){
    const f=2**j;
    const signal=1-2*Math.abs(n((u-.36*v)*f/255,(line+u*.18)*f/146,413+j));
    crag+=amplitude*(signal*signal*feedback-.42);
    feedback=Math.min(1,1.8*signal);
    amplitude*=.49;
  }
  const channel=1-w.smooth(.01,.22,Math.abs(n((u+.33*v)/139,v/286,116)));
  const ravines=crag*35-22*channel+15*n(u/48,v/78,217);
  const mass=110*shelf+35*shoulder+38*Math.exp(-(((u+236)/530)**2+((line+119)/260)**2));
  const summit=Math.exp(-(((x+435)/256)**2+((z+1585)/186)**2));
  const crest=138*summit+41*Math.exp(-(((u-410)/315)**2+((v+1113)/215)**2));
  const uplift=north*(mass*(.52+.48*flanks)+crest)+high*35;
  const foot=north*(1-high)*Math.max(0,29+48*n(u/234,v/143,952));
  const y=h+meadow+uplift+foot+ravines*Math.max(high,north*.72);
  // Roll off the tallest crests instead of clipping a flat summit.
  return (y>421?421+42*Math.tanh((y-421)/42):y)-h;
}
