// brow's profile icons melting into each other, translated from brow's icon_melt.mm by melt.py. Copyright 2026 The brow Authors. GPL-3.0.
function Melt(canvas){
const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false});if(!gl)return null;
const N=256,I=[],props={},shapes=[],data=[];
function Between(value){
  return Math.min(1,Math.max(0,value));
}
function Smooth(value){
  value = Between(value);
  return value * value * (3 - 2 * value);
}

function Spring(seconds, speed, damping){
  if (seconds <= 0) {
    return 0;
  }
  const swing = speed * Math.sqrt(1 - damping * damping);
  return 1 - Math.exp(-damping * speed * seconds) *
                 (Math.cos(swing * seconds) +
                  damping * speed / swing * Math.sin(swing * seconds));
}


function Landing(seconds, speed){
  return seconds <= 0 ? 0
                      : 1 - Math.exp(-speed * seconds) * (1 + speed * seconds);
}


function Held(t, t0, out, rise = 0.16){
  return Smooth((t - t0) / rise) * (1 - Smooth((t - out) / (rise * 1.25)));
}

function Swinging(t, t0, times, calm){
  t -= t0;
  return t <= 0 ? 0
                : Smooth(t * times * 3) * Math.exp(-calm * t) *
                      Math.sin(2 * Math.PI * times * t);
}

function Hops(t, t0, each, count){
  t = (t - t0) / each;
  if (t <= 0 || t >= count) {
    return 0;
  }
  const part = t - Math.floor(t);
  return 4 * part * (1 - part) * (1 - 0.28 * Math.floor(t));
}


function Beats(t, t0, each, count){
  t = (t - t0) / each;
  if (t <= 0 || t >= count) {
    return 0;
  }
  const wave = Math.sin(Math.PI * (t - Math.floor(t)));
  return wave * wave * (1 - 0.28 * Math.floor(t));
}


// The shapes
// Every shape is a few outlines, each made fatter by its radius r. The distances to them are exact, so edges stay sharp at any size
const TAU=Math.PI*2,steps=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const Oval=(x,y,rx,ry,g=0)=>{const c=Math.cos(g*Math.PI/180),s=Math.sin(g*Math.PI/180);return{shut:1,r:0,p:steps(96,t=>{const u=rx*Math.cos(t*TAU),v=ry*Math.sin(t*TAU);return[x+u*c-v*s,y+u*s+v*c]})}};
const Bar=(x,y,w,h,r)=>{r=Math.min(r,w/2,h/2);const a=x+r,b=x+w-r,c=y+r,d=y+h-r;return{shut:1,r,p:[[a,c],[b,c],[b,d],[a,d],[a,c]]}};
const Curve=(a,b,d,e,f,g,w)=>({shut:0,r:w/2,p:steps(40,t=>{const k=1-t;return[k*k*a+2*k*t*d+t*t*f,k*k*b+2*k*t*e+t*t*g]})});
const cubic=(a,b,c,d,e,f,g,h)=>steps(48,t=>{const k=1-t;return[k*k*k*a+3*k*k*t*c+3*k*t*t*e+t*t*t*g,k*k*k*b+3*k*k*t*d+3*k*t*t*f+t*t*t*h]});
const Ear=(t,o,i)=>({shut:1,r:.035,p:[[t,.25],[o,.5],[i,.36],[t,.25]]});
const GrinMouth=()=>({shut:1,r:.03,p:[[.29,.59],...cubic(.71,.59,.68,.86,.32,.86,.29,.59)]});
const GhostBody=()=>({shut:1,r:.02,p:[[.27,.74],...cubic(.27,.45,.27,.14,.73,.14,.73,.45),[.73,.74],[.653,.67],[.577,.75],[.5,.67],[.423,.75],[.347,.67],[.27,.74]]});
function soften(f){const R=Math.max(1,Math.round(N*.013));let out=Float32Array.from(f);for(let p=0;p<6;p++){const s=p%2?N:1,n=p%2?1:N,a=out.slice();for(let l=0;l<N;l++){const val=i=>a[l*n+Math.min(N-1,Math.max(0,i))*s];let sum=0;for(let i=-R;i<=R;i++)sum+=val(i);for(let i=0;i<N;i++){out[l*n+i*s]=sum/(2*R+1);sum+=val(i+R+1)-val(i-R)}}}return out}
function work(draws,N){const f=new Float32Array(N*N).fill(-9);
 for(const{p,r,shut}of draws){const n=p.length-1,g=new Float64Array(n*5);for(let i=0;i<n;i++){const dx=p[i+1][0]-p[i][0],dy=p[i+1][1]-p[i][1],q=dx*dx+dy*dy;g.set([p[i][0],p[i][1],dx,dy,q?1/q:0],i*5)}
  for(let y=0;y<N;y++){const Y=(y+.5)/N;for(let x=0;x<N;x++){const X=(x+.5)/N;let m=1e9,inn=false;
   for(let i=0;i<n*5;i+=5){const u=X-g[i],v=Y-g[i+1],dx=g[i+2],dy=g[i+3];let t=(u*dx+v*dy)*g[i+4];t=t<0?0:t>1?1:t;const a=u-t*dx,b=v-t*dy,d=a*a+b*b;if(d<m)m=d;if(shut&&(v>=0)!==(v-dy>=0)&&u<v*dx/dy)inn=!inn}
   const s=(inn?1:-1)*Math.sqrt(m)+r,k=y*N+x;if(s>f[k])f[k]=s}}}
 let l=N,t=N,r=-1,b=-1;for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(f[y*N+x]>0){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
 const o=soften(f),d=new Float32Array(N*N*2);for(let i=0;i<N*N;i++){d[i*2]=f[i];d[i*2+1]=o[i]}return{d,box:{x:(l+r+1)/N/2,y:(t+b+1)/N/2,w:(r-l+1)/N,h:(b-t+1)/N}}}
const todo=[];
function F(draws){const sh={i:shapes.length,x:.5,y:.5,w:0,h:0};shapes.push(sh);todo.push(draws);return sh}
const P=(x,y,d)=>({x,y,f:F(d)}),eye=x=>P(x,.395,[Bar(x-.045,.31,.09,.17,.045)]);
  const left = eye(0.36);
  const right = eye(0.64);
  const smile =
      P(0.5, 0.66, [Curve(0.29, 0.6, 0.5, 0.86, 0.71, 0.6, 0.085)]);
  const none=null;
  
  I[0] = [left, right, smile];
  I[1] = [left, right, P(0.5, 0.66, [GrinMouth()])];
  I[2] = [left,
                 P(0.645, 0.385,
                          [Curve(0.56, 0.42, 0.645, 0.33, 0.73, 0.42, 0.08)]),
                 smile];
  I[3] = [
      P(0.36, 0.47, [Bar(0.315, 0.4, 0.09, 0.14, 0.045)]),
      P(0.64, 0.47, [Bar(0.595, 0.4, 0.09, 0.14, 0.045)]),
      P(0.51, 0.71, [Curve(0.36, 0.7, 0.52, 0.76, 0.66, 0.66, 0.085)]),
      P(0.355, 0.32, [Curve(0.27, 0.33, 0.36, 0.31, 0.44, 0.33, 0.075)]),
      P(0.65, 0.215,
               [Curve(0.54, 0.27, 0.65, 0.16, 0.76, 0.25, 0.075)])];
  I[4] = [
      P(0.335, 0.42,
               [Bar(0.2, 0.33, 0.27, 0.19, 0.08),
                Bar(0.2, 0.33, 0.36, 0.065, 0.03),Bar(0.2,0.36,0.1,0.05,0)]),
      P(0.665, 0.42,
               [Bar(0.53, 0.33, 0.27, 0.19, 0.08),
                Bar(0.44, 0.33, 0.36, 0.065, 0.03),Bar(0.7,0.36,0.1,0.05,0)]),
      P(0.51, 0.7, [Curve(0.34, 0.66, 0.52, 0.8, 0.68, 0.64, 0.085)])];
  I[5] = [eye(0.34), eye(0.66),
                 P(0.5, 0.68, [Oval(0.5, 0.68, 0.095, 0.115)])];
  I[6] = [
      P(0.34, 0.45, [Curve(0.25, 0.42, 0.34, 0.51, 0.43, 0.42, 0.08)]),
      P(0.66, 0.45, [Curve(0.57, 0.42, 0.66, 0.51, 0.75, 0.42, 0.08)]),
      P(0.5, 0.67, [Oval(0.5, 0.67, 0.065, 0.06)])];
  I[7] = [P(0.4, 0.52, [Bar(0.365, 0.46, 0.07, 0.12, 0.035)]),
                 P(0.6, 0.52, [Bar(0.565, 0.46, 0.07, 0.12, 0.035)]),
                 P(0.5, 0.625, [Oval(0.5, 0.625, 0.04, 0.028)]),
                 none,
                 none,
                 P(0.5, 0.5,
                          [Ear(0.25, 0.27, 0.45), Ear(0.75, 0.73, 0.55),
                           Oval(0.5, 0.55, 0.29, 0.235)])];
  I[8] = [
      P(0.39, 0.48, [Oval(0.39, 0.48, 0.04, 0.045)]),
      P(0.61, 0.48, [Oval(0.61, 0.48, 0.04, 0.045)]),
      P(0.5, 0.6, [Oval(0.5, 0.6, 0.07, 0.05)]),
      none,
      none,
      P(0.5, 0.5,
               [Oval(0.28, 0.32, 0.115, 0.115), Oval(0.72, 0.32, 0.115, 0.115),
                Oval(0.5, 0.54, 0.295, 0.26)])];
  I[9] = [P(0.405, 0.575, [Bar(0.37, 0.52, 0.07, 0.11, 0.035)]),
                 P(0.595, 0.575, [Bar(0.56, 0.52, 0.07, 0.11, 0.035)]),
                 P(0.5, 0.675, [Oval(0.5, 0.675, 0.038, 0.027)]),
                 none,
                 none,
                 P(0.5, 0.5,
                          [Oval(0.385, 0.28, 0.075, 0.18, -8),
                           Oval(0.615, 0.28, 0.075, 0.18, 8),
                           Oval(0.5, 0.6, 0.26, 0.215)])];
  I[10] = [P(0.41, 0.45, [Oval(0.41, 0.45, 0.045, 0.06)]),
                  P(0.59, 0.45, [Oval(0.59, 0.45, 0.045, 0.06)]),
                  none,
                  none,
                  none,
                  P(0.5, 0.5, [GhostBody()])];
  I[11] = [
      P(0.385, 0.48, [Oval(0.385, 0.48, 0.055, 0.055)]),
      P(0.615, 0.48, [Oval(0.615, 0.48, 0.055, 0.055)]),
      P(0.5, 0.6475, [Bar(0.38, 0.62, 0.24, 0.055, 0.027)]),
      none,
      none,
      P(
          0.5, 0.5,
          [Bar(0.475, 0.17, 0.05, 0.15, 0.025), Oval(0.5, 0.18, 0.05, 0.05),
           Bar(0.15, 0.46, 0.09, 0.17, 0.04), Bar(0.76, 0.46, 0.09, 0.17, 0.04),
           Bar(0.24, 0.31, 0.52, 0.46, 0.12)])];

for(const i of I)while(i.length<6)i.push(null);

  props.shut_left=F([Bar(0.305, 0.385, 0.11, 0.035, 0.017)]);
  props.shut_right=F([Bar(0.585, 0.385, 0.11, 0.035, 0.017)]);
  props.glad_left=F([Curve(0.285, 0.43, 0.36, 0.34, 0.435, 0.43, 0.075)]);
  props.glad_right=F([Curve(0.565, 0.43, 0.64, 0.34, 0.715, 0.43, 0.075)]);
  props.narrow_left=F([Bar(0.3, 0.45, 0.12, 0.05, 0.025)]);
  props.wide_left=F([Bar(0.285, 0.29, 0.11, 0.2, 0.055)]);
  props.wide_right=F([Bar(0.605, 0.29, 0.11, 0.2, 0.055)]);
  props.peek_left=F([Bar(0.32, 0.245, 0.08, 0.125, 0.04)]);
  props.peek_right=F([Bar(0.6, 0.245, 0.08, 0.125, 0.04)]);
  props.z=F([Curve(0.455, 0.45, 0.5, 0.45, 0.545, 0.45, 0.028),
                          Curve(0.545, 0.45, 0.5, 0.5, 0.455, 0.55, 0.028),
                          Curve(0.455, 0.55, 0.5, 0.55, 0.545, 0.55, 0.028)]);
  props.cat_left=F([Bar(0.35, 0.51, 0.1, 0.028, 0.014)]);
  props.cat_right=F([Bar(0.55, 0.51, 0.1, 0.028, 0.014)]);
  props.cat_head=F([Oval(0.5, 0.55, 0.29, 0.235)]);
  props.cat_ear_left=F([Ear(0.25, 0.27, 0.45)]);
  props.cat_ear_right=F([Ear(0.75, 0.73, 0.55)]);
  props.bear_head=F([Oval(0.5, 0.54, 0.295, 0.26)]);
  props.bear_ear_left=F([Oval(0.28, 0.32, 0.115, 0.115)]);
  props.bear_ear_right=F([Oval(0.72, 0.32, 0.115, 0.115)]);
  props.bunny_head=F([Oval(0.5, 0.6, 0.26, 0.215)]);
  props.bunny_ear_left=F([Oval(0.385, 0.28, 0.075, 0.18, -8)]);
  props.bunny_ear_right=F([Oval(0.615, 0.28, 0.075, 0.18, 8)]);
  props.robot_head=F([Bar(0.24, 0.31, 0.52, 0.46, 0.12)]);
  props.robot_aerial=F(
      [Bar(0.475, 0.17, 0.05, 0.17, 0.025), Oval(0.5, 0.18, 0.05, 0.05)]);
  props.robot_ear_left=F([Bar(0.15, 0.46, 0.11, 0.17, 0.04)]);
  props.robot_ear_right=F([Bar(0.74, 0.46, 0.11, 0.17, 0.04)]);
  props.robot_eye_left=F([Bar(0.325, 0.468, 0.12, 0.024, 0.012)]);
  props.robot_eye_right=F([Bar(0.555, 0.468, 0.12, 0.024, 0.012)]);
  props.robot_talk=F([Bar(0.41, 0.6, 0.18, 0.1, 0.035)]);

// The moves
const mv=()=>({dx:0,dy:0,x:.5,y:.5,stretch_x:1,stretch_y:1,degrees:0,other:null,mix:0});
function PoseOf(icon,t){const pose={parts:[0,1,2,3,4,5].map(mv),whole:mv(),head:[],extra:[],wave:0,wave_at:0};if(t<=0||t>=1.75)return pose;
const left=pose.parts[0],right=pose.parts[1],mouth=pose.parts[2],whole=pose.whole,melt=(m,o,x)=>{m.other=o;m.mix=x},around=(m,x,y)=>{m.x=x;m.y=y},stretch=(m,x,y)=>{m.stretch_x=x;m.stretch_y=y};
  
  const rest = 1 - Smooth((t - 1.75 + 0.3) / 0.3);
  around(whole, 0.5, 0.78);
  switch (icon) {
    case 0: {  
      const blink = Held(t, 0, 0.13, 0.1) + Held(t, 0.34, 0.47, 0.1);
      melt(left, props.shut_left, blink);
      melt(right, props.shut_right, blink);
      const more = Held(t, 0.42, 1.2, 0.24);
      around(mouth, 0.5, 0.66);
      stretch(mouth, 1 + 0.16 * more, 1 + 0.14 * more);
      whole.degrees = 7 * more;
      break;
    }
    case 1: {  
      const laugh = Held(t, 0, 1.2);
      const hop = Hops(t, 0.08, 0.25, 4);
      melt(left, props.glad_left, laugh);
      melt(right, props.glad_right, laugh);
      whole.dy = -0.05 * hop;
      around(mouth, 0.5, 0.59);
      stretch(mouth, 1 + 0.03 * laugh, 1 + 0.05 * laugh + 0.14 * hop);
      break;
    }
    case 2: {  
      const open = Held(t, 0, 0.42, 0.13);
      const wink = Spring(t - 0.44, 17, 0.5) * rest;
      melt(right, props.wide_right, open);
      right.other = I[0][1].f;
      around(right, 0.645, 0.385);
      stretch(right, 1 + 0.14 * wink * (1 - open), 1);
      whole.degrees = 11 * wink;
      around(mouth, 0.5, 0.66);
      stretch(mouth, 1 + 0.12 * wink, 1 + 0.1 * wink);
      break;
    }
    case 3: {  
      const up = Spring(t, 24, 0.55) - Spring(t - 0.26, 24, 0.85) +
                        Spring(t - 0.52, 24, 0.55) - Spring(t - 1.2, 15, 0.95);
      const stern = Held(t, 0.02, 1.15, 0.2);
      pose.parts[4].dy = -0.055 * up;
      pose.parts[3].dy = 0.035 * stern;
      melt(left, props.narrow_left, 0.7 * stern);
      around(mouth, 0.51, 0.71);
      mouth.degrees = -7 * stern;
      break;
    }
    case 4: {  
      const down =
          (Spring(t - 0.02, 15, 0.75) - Spring(t - 0.94, 15, 0.7));
      left.dy = right.dy = 0.085 * down;
      mouth.dy = 0.062 * down;
      const peek = Held(t, 0.12, 0.97, 0.13);
      const look =
          Smooth((t - 0.38) / 0.12) - 2 * Smooth((t - 0.66) / 0.14);
      for(const eye of [props.peek_left, props.peek_right]) {
        const move=mv();
        around(move, eye == props.peek_left ? 0.36 : 0.64, 0.36);
        stretch(move, peek, peek);
        move.dx = 0.03 * look * peek;
        if (peek > 0.02) {
          pose.extra.push([eye,move]);
        }
      }
      break;
    }
    case 5: {  
      const wow = (Spring(t, 17, 0.45) - Spring(t - 1.05, 14, 0.95));
      melt(left, props.wide_left, Between(wow));
      melt(right, props.wide_right, Between(wow));
      left.dy = right.dy = -0.03 * wow;
      around(mouth, 0.5, 0.68);
      stretch(mouth, 1 + 0.3 * wow, 1 + 0.42 * wow);
      whole.dx = 0.009 * Math.sin(t * 23) * Held(t, 0.1, 0.8);
      break;
    }
    case 6: {  
      const breath =
          Math.sin(Math.min(t / 0.8, 2.0) * Math.PI) * (t < 0.8 ? 1 : 0.7);
      whole.dy = 0.022 * breath;
      around(mouth, 0.5, 0.67);
      stretch(mouth, 1 + 0.4 * breath, 1 + 0.5 * breath);
      for(const t0 of [0.03, 0.78]) {
        const way = (t - t0) / 0.95;
        if (way <= 0 || way >= 1) {
          continue;
        }
        const size = Math.sin(Math.PI * Math.pow(way, 0.75)) * 1.05;
        if (size > 0.05) {
          const move=mv();
          move.dx = 0.2 + 0.09 * way + 0.012 * Math.sin(way * 7);
          move.dy = -0.19 - 0.14 * way;
          move.degrees = 8 * Math.sin(way * 6);
          stretch(move, size, size);
          pose.extra.push([props.z,move]);
        }
      }
      break;
    }
    case 7: {  
      const blink = Held(t, 0.62, 0.95, 0.2);
      melt(left, props.cat_left, blink);
      melt(right, props.cat_right, blink);
      whole.degrees = -8 * Held(t, 0.5, 1.2, 0.26);
      const ear=mv();
      around(ear, 0.64, 0.45);
      ear.degrees = 24 * Swinging(t, 0.02, 4.2, 4.5) * rest;
      const other=mv();
      around(other, 0.36, 0.45);
      other.degrees = -15 * Swinging(t, 1.0, 4.2, 6) * rest;
      pose.head=[[props.cat_head,mv()],
                   [props.cat_ear_left,other],
                   [props.cat_ear_right,ear]];
      break;
    }
    case 8: {  
      whole.degrees = 12 * Swinging(t, 0, 1.15, 1.3) * rest;
      const sniff = Beats(t, 0.1, 0.2, 2) + Beats(t, 0.8, 0.2, 2);
      around(mouth, 0.5, 0.6);
      stretch(mouth, 1 + 0.3 * sniff, 1 + 0.18 * sniff);
      mouth.dy = -0.018 * sniff;
      const ear=mv();
      around(ear, 0.32, 0.36);
      ear.degrees = 16 * Swinging(t, 0.08, 2.3, 2) * rest;
      const other={...ear};
      around(other, 0.68, 0.36);
      pose.head=[[props.bear_head,mv()],
                   [props.bear_ear_left,ear],
                   [props.bear_ear_right,other]];
      break;
    }
    case 9: {  
      const hop = Hops(t, 0.02, 0.34, 2);
      whole.dy = -0.05 * hop;
      
      const late = Hops(t, 0.1, 0.34, 2);
      const flop =
          (Spring(t - 0.72, 14, 0.5) - Spring(t - 1.28, 15, 0.8));
      const ear=mv();
      around(ear, 0.4, 0.44);
      ear.degrees = 9 * late - 4 * flop;
      const other=mv();
      around(other, 0.6, 0.44);
      other.degrees = -9 * late + 46 * flop;
      const sniff = Beats(t, 0.95, 0.13, 3);
      around(mouth, 0.5, 0.675);
      stretch(mouth, 1 + 0.25 * sniff, 1 + 0.25 * sniff);
      pose.head=[[props.bunny_head,mv()],
                   [props.bunny_ear_left,ear],
                   [props.bunny_ear_right,other]];
      break;
    }
    case 10: {  
      const floats = Held(t, 0, 1.35, 0.3);
      whole.dy = (-0.035 + 0.02 * Math.sin(t * 8)) * floats;
      whole.degrees = 5 * Math.sin(t * 4.4) * floats;
      pose.wave = 0.024 * floats;
      pose.wave_at = t * 11;
      const look = Held(t, 0.12, 0.55, 0.14) - Held(t, 0.62, 1.15, 0.16);
      left.dx = right.dx = -0.045 * look;
      break;
    }
    case 11: {  
      const aerial=mv();
      around(aerial, 0.5, 0.34);
      aerial.degrees = 26 * Swinging(t, 0, 3.1, 2.4) * rest;
      const ear=mv();
      ear.dx = -0.025 * (Beats(t, 0.1, 0.24, 1) + Beats(t, 0.62, 0.24, 1));
      const other=mv();
      other.dx = -ear.dx;
      pose.head=[[props.robot_head,mv()],
                   [props.robot_aerial,aerial],
                   [props.robot_ear_left,ear],
                   [props.robot_ear_right,other]];
      melt(left, props.robot_eye_left, Held(t, 0.12, 0.24, 0.07));
      melt(right, props.robot_eye_right, Held(t, 0.42, 0.54, 0.07));
      melt(mouth, props.robot_talk,
           Between(Beats(t, 0.66, 0.15, 1) + Beats(t, 0.84, 0.15, 1) +
                   Beats(t, 1.02, 0.26, 1)));
      whole.degrees = 4 * (Held(t, 0.1, 0.5, 0.07) - Held(t, 0.62, 1.2, 0.07));
      break;
    }
  }

return pose}
// Less of a move, to come to rest from anywhere in it
function calm(p,k){const f=m=>{m.dx*=k;m.dy*=k;m.degrees*=k;m.mix*=k;m.stretch_x=1+(m.stretch_x-1)*k;m.stretch_y=1+(m.stretch_y-1)*k};p.parts.forEach(f);f(p.whole);for(const h of p.head)f(h[1]);p.extra=p.extra.filter(e=>{e[1].stretch_x*=k;e[1].stretch_y*=k;return e[1].stretch_x>.03});p.wave*=k;return p}
// One part on its way: what to read from which shape
function moving(kind,from,to,m,shape){const a=from[kind],b=to[kind];if(!a&&!b)return null;
 if(a&&b){if(a.f===b.f)return{a:a.f,wa:1,fa:[1,1,0,0]};const mix=Between(shape),A=a.f,B=b.f,x=A.x+(B.x-A.x)*m,y=A.y+(B.y-A.y)*m,w=A.w+(B.w-A.w)*mix,h=A.h+(B.h-A.h)*mix,g=(S)=>[S.w/w,S.h/h,S.x-x*S.w/w,S.y-y*S.h/h];
  return{a:A,b:B,wa:(1-mix)*Math.min(w/A.w,h/A.h),wb:mix*Math.min(w/B.w,h/B.h),fa:g(A),fb:g(B),soft:Smooth(Math.min(mix,1-mix)*4)}}
 const p=a||b,o=a?to:from,k=a?1-m:m;if(k<=.02)return null;let s=p;if(kind===5)s={x:.5,y:.52};else if(kind===3)s=o[0]||p;else if(kind===4)s=o[1]||p;
 const c=kind===5?.05+.95*k:.3+.7*k,x=s.x+(p.x-s.x)*k,y=s.y+(p.y-s.y)*k;return{a:p.f,wa:c,fa:[1/c,1/c,p.x-x/c,p.y-y/c],less:kind===5?0:(1-Smooth(k*1.6))*.06}}
const PACE=.74,START=.86,WAIT=[0,.015,.04,.05,.065,.01],turns=(a,b)=>!a[5]!==!b[5];
function movingParts(from,to,s){if(s>=START)return WAIT.map((_,i)=>moving(i,to,to,1,1));const p=s*PACE,t=p-.03*(1-Math.exp(-p/.03));
 if(!turns(from,to))return WAIT.map((w,i)=>moving(i,from,to,Spring(t-w,19,.78),Landing(t-w,19)));
 const comes=!!to[5],a=[...from],b=[...to],face=comes?a:b;face[5]=face[2];face[2]=null;
 return WAIT.map((w,i)=>{const e=w+(i===2&&comes?.11:0),v=i===5?13.5:i===2&&!comes?26:15;return moving(i,a,b,Spring(t-e,v,i===5?.82:.86),Landing(t-e,v*1.1))})}
// Drawing: slots 0-4 the parts, 5-8 the head or its pieces, 9-10 what comes along
const V=`#version 300 es
in vec2 q;void main(){gl_Position=vec4(q,0,1);}`,G=`#version 300 es
precision highp float;precision highp sampler2DArray;uniform sampler2DArray T;uniform vec4 m[12],o[12],fa[11],fb[11],w[11],l[11];uniform vec4 z;uniform vec2 wave;out vec4 c;
vec2 un(int i,vec2 p){p-=o[i].xy;return vec2(dot(m[i].xy,p),dot(m[i].zw,p))+o[i].zw;}
float val(int i,vec2 p){vec2 q=un(i,p);if(i==5&&wave.x>0.)q.y+=wave.x*sin(q.x*26.+wave.y)*smoothstep(0.,1.,(q.y-.5)/.22);
 vec2 a=texture(T,vec3(q*fa[i].xy+fa[i].zw,l[i].x)).xy;vec2 v=a*w[i].x;if(l[i].y>=0.)v+=texture(T,vec3(q*fb[i].xy+fb[i].zw,l[i].y)).xy*w[i].y;
 float r=mix(v.x,v.y,w[i].z)-z[0]*0.-fract(l[i].w)*.1;if(l[i].z>=0.)r+=(texture(T,vec3(q,l[i].z)).x-r)*w[i].w;return r*floor(l[i].w)/1000.;}
void main(){float R=z.y,H=z.x;vec2 p=(vec2(gl_FragCoord.x,2.*H-gl_FragCoord.y)-H)/R/2.;float e=clamp((1.-2.*length(p))*R+.5,0.,1.);if(e==0.){c=vec4(0);return;}
 p=un(11,p+.5);float s=-1.,h=-1.;for(int i=0;i<11;i++){if(l[i].x<0.)continue;float v=val(i,p);if(i>4&&i<9)h=max(h,v);else s=max(s,v);}
 if(z.z>0.)s=max(min(h,-s),min(-h,s));float k=clamp(s*2.*R+.5,0.,1.);c=vec4(mix(vec3(142.,142.,147.)/255.,vec3(1),k)*e,e);}`;
const sh=(t,x)=>{const s=gl.createShader(t);gl.shaderSource(s,x);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s},pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,V));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,G));gl.linkProgram(pr);gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const at=gl.getAttribLocation(pr,'q');gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0);
const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RG16F,N,N,shapes.length);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,a,b);
const U=n=>gl.getUniformLocation(pr,n),u={m:U('m'),o:U('o'),fa:U('fa'),fb:U('fb'),w:U('w'),l:U('l'),z:U('z'),wave:U('wave')};
const m=new Float32Array(48),o=new Float32Array(48),fa=new Float32Array(44),fb=new Float32Array(44),w=new Float32Array(44),l=new Float32Array(44);
function put(i,mo){const r=mo.degrees*Math.PI/180,c=Math.cos(r),s=Math.sin(r);m.set([c/mo.stretch_x,s/mo.stretch_x,-s/mo.stretch_y,c/mo.stretch_y],i*4);o.set([mo.x+mo.dx,mo.y+mo.dy,mo.x,mo.y],i*4)}
function slot(i,g,mo,scaled=true){if(!g){l[i*4]=-1;return}put(i,mo);fa.set(g.fa,i*4);if(g.fb)fb.set(g.fb,i*4);w.set([g.wa,g.wb||0,g.soft||0,mo.other?mo.mix:0],i*4);
 l.set([g.a.i,g.b?g.b.i:-1,mo.other&&mo.mix>0?mo.other.i:-1,Math.round((scaled?Math.min(mo.stretch_x,mo.stretch_y):1)*1000)+Math.min(.99,(g.less||0)*10)],i*4)}
const whole=f=>({a:f,wa:1,fa:[1,1,0,0]});
return{
 // works out the shapes, one after the other, then calls done
 prepare(done){const src=`const N=${N};${soften};${work};onmessage=e=>{const r=work(e.data.d,N);r.i=e.data.i;postMessage(r,[r.d.buffer])}`,url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));let i=0,left=shapes.length;
  // a few at the same time, beside the page
  for(let n=Math.min(4,Math.max(1,(navigator.hardwareConcurrency||2)>>1));n--;){const wk=new Worker(url),next=()=>{if(i<shapes.length){wk.postMessage({i,d:todo[i]});i++}else wk.terminate()};
   wk.onmessage=e=>{Object.assign(shapes[e.data.i],e.data.box);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,e.data.i,N,N,1,gl.RG,gl.FLOAT,e.data.d);if(!--left){URL.revokeObjectURL(url);done()}next()};next()}},
 // from, to: which icons; s: seconds since the change began; k: how much of the move; look: where the eyes go; shut: a blink
 draw(from,to,s,k,look,shut){const a=I[from],b=I[to],parts=movingParts(a,b,s),pose=calm(PoseOf(to,s-START),k),still=s-START<=0||s-START>=1.75,q=Smooth(s/.5),part=i=>!a[5]===!b[5]?(b[5]?i:0):b[5]?q*i:(1-q)*i;
  for(let i=0;i<5;i++){const mo=pose.parts[i],p=b[i];if(i<2&&still&&shut>0&&p&&to!==4&&to!==6&&!(to===2&&i)){mo.x=p.x;mo.y=p.y;mo.stretch_y=1-.88*shut}const f=i<2?1:part(i===2?.45:0);mo.dx+=look[0]*f;mo.dy+=look[1]*f;slot(i,parts[i],mo)}
  if(pose.head.length)for(let i=0;i<4;i++)slot(5+i,pose.head[i]&&whole(pose.head[i][0]),pose.head[i]&&pose.head[i][1],false);else{slot(5,parts[5],pose.parts[5]);for(let i=6;i<9;i++)l[i*4]=-1}
  for(let i=0;i<2;i++){const e=pose.extra[i];if(e&&to===4){e[1].dx+=look[0];e[1].dy+=look[1]}slot(9+i,e&&whole(e[0]),e&&e[1])}
  put(11,pose.whole);const S=canvas.width,y=20*s*PACE;gl.viewport(0,0,S,S);gl.uniform4fv(u.m,m);gl.uniform4fv(u.o,o);gl.uniform4fv(u.fa,fa);gl.uniform4fv(u.fb,fb);gl.uniform4fv(u.w,w);gl.uniform4fv(u.l,l);
  gl.uniform4f(u.z,S/2,S/2*(1-(turns(a,b)?.045*y*y*Math.exp(-y)/.5413:0)),parts[5]||pose.head.length?1:0,0);gl.uniform2f(u.wave,pose.wave,pose.wave_at);gl.drawArrays(gl.TRIANGLES,0,3)}
}}
