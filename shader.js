
(() => {
  // Original procedural fragment shader. No external textures, libraries or shader source.
  // WebGPU and WebGL implement the same field in WGSL and GLSL respectively.
  const wgsl = `
struct Params { resolution: vec2<f32>, pointer: vec2<f32>, time: f32, influence: f32, press: f32, pad: f32 };
@group(0) @binding(0) var<uniform> u: Params;
@vertex fn vert(@builtin(vertex_index) i:u32)->@builtin(position) vec4<f32>{
  var v = array<vec2<f32>,3>(vec2<f32>(-1.,-1.),vec2<f32>(3.,-1.),vec2<f32>(-1.,3.));
  return vec4<f32>(v[i],0.,1.);
}
fn hash(x:f32)->f32 { return fract(sin(x*127.1+74.7)*43758.5453); }
fn hash2(p:vec2<f32>)->f32 { return fract(sin(dot(p,vec2<f32>(127.1,311.7)))*43758.5453); }
fn rotate(p:vec2<f32>,a:f32)->vec2<f32>{let c=cos(a);let s=sin(a);return vec2<f32>(c*p.x-s*p.y,s*p.x+c*p.y);}
fn strand(x:f32,y:f32,f:f32,seed:f32)->f32{
  let v=x*f+seed;let id=floor(v);let d=abs(fract(v)-.5);
  let h=hash(id+seed*13.);let len=.23+.62*hash(id+seed*7.);
  let core=exp(-d*d/(.0025+.009*h*h));
  let envelope=1.-smoothstep(len*.48,len,y);
  let pulse=.52+.48*sin(y*23.+u.time*(1.2+h*2.)+h*31.);
  return core*envelope*(.30+.70*h)*(.65+.35*pulse);
}
fn dust(x:f32,y:f32,scale:f32,seed:f32)->f32{
  let col=floor(x*scale);
  let speed=.10+.19*hash(col+seed);
  let v=vec2<f32>(x*scale,y*scale-u.time*speed*scale);
  let cell=floor(v);let h=hash2(cell+vec2<f32>(seed));
  let center=vec2<f32>(.15+.70*hash2(cell+vec2<f32>(12.,3.)),.12+.76*hash2(cell+vec2<f32>(7.,1.)));
  let d=fract(v)-center;
  let spark=exp(-dot(d*vec2<f32>(6.0,3.4),d*vec2<f32>(6.0,3.4))*3.0);
  return spark*smoothstep(.64,.93,h)*(.28+.72*sin(h*38.+u.time*1.8)*sin(h*38.+u.time*1.8));
}
@fragment fn frag(@builtin(position) pos:vec4<f32>)->@location(0) vec4<f32>{
  let a=u.resolution.x/u.resolution.y;
  let uv=vec2<f32>(pos.x/u.resolution.x,1.-pos.y/u.resolution.y);
  var p=vec2<f32>(uv.x*a,uv.y);
  let m=vec2<f32>(u.pointer.x*a,u.pointer.y);
  let delta=p-m;let dist=length(delta);
  let weight=exp(-dist*dist/.082)*u.influence;
  p=m+rotate(delta,weight*(1.85+u.press*1.5))*(1.+weight*(.23+.25*u.press));
  let y=p.y;
  let nx=p.x/a;
  let sweep=p.x + .43*y*y + .15*y + .10*sin(4.2*y+u.time*.35) + .026*sin(y*10.+p.x*3.-u.time*.38);
  let origin=.035+.16*clamp(nx,0.,1.)+.055*sin(nx*6.);
  let rise=max(0.,y-origin);
  let side=smoothstep(.03,.76,nx);
  let band=exp(-rise*rise*8.0)*(.16+.84*side);
  let l1=strand(sweep,rise,73.,2.3);
  let l2=strand(sweep+.025*sin(y*9.+u.time*.5),rise,119.,7.1);
  let l3=strand(sweep-.016*sin(y*11.),rise,191.,3.6);
  let filaments=(l1*.95+l2*.48+l3*.20)*band;
  let glow=exp(-rise*rise*23.)*smoothstep(.18,.97,nx);
  let ember=(dust(sweep,y,54.,5.)*.7+dust(sweep+.011,y,112.,19.)*.55)*(1.-smoothstep(.42,1.03,rise))*(.25+.75*side);
  let halo=weight*.15;
  var c=vec3<f32>(.008,.007,.004)+vec3<f32>(.11,.071,.018)*glow;
  c+=vec3<f32>(1.32,.84,.23)*filaments;
  c+=vec3<f32>(1.0,.78,.38)*pow(max(0.,filaments),2.)*.75;
  c+=vec3<f32>(.91,.61,.18)*ember*(.85+halo);
  c+=vec3<f32>(.18,.102,.025)*glow*glow;
  c+=vec3<f32>(.23,.16,.045)*halo*ember;
  c=vec3<f32>(1.)-exp(-c*1.45);
  return vec4<f32>(pow(c,vec3<f32>(.85)),1.);
}
`;
  const glsl = `
precision highp float;
uniform vec2 u_resolution,u_pointer;
uniform float u_time,u_influence,u_press;
float hash(float x){return fract(sin(x*127.1+74.7)*43758.5453);}
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 rotate2(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float strand(float x,float y,float f,float seed){
  float v=x*f+seed,id=floor(v),d=abs(fract(v)-.5),h=hash(id+seed*13.),len=.23+.62*hash(id+seed*7.);
  float core=exp(-d*d/(.0025+.009*h*h)),envelope=1.-smoothstep(len*.48,len,y);
  float pulse=.52+.48*sin(y*23.+u_time*(1.2+h*2.)+h*31.);
  return core*envelope*(.30+.70*h)*(.65+.35*pulse);
}
float dust(float x,float y,float scale,float seed){
  float col=floor(x*scale),speed=.10+.19*hash(col+seed);
  vec2 v=vec2(x*scale,y*scale-u_time*speed*scale),cell=floor(v);
  float h=hash2(cell+vec2(seed));
  vec2 center=vec2(.15+.70*hash2(cell+vec2(12.,3.)),.12+.76*hash2(cell+vec2(7.,1.)));
  vec2 d=fract(v)-center;
  float spark=exp(-dot(d*vec2(6.,3.4),d*vec2(6.,3.4))*3.);
  float twinkle=sin(h*38.+u_time*1.8);
  return spark*smoothstep(.64,.93,h)*(.28+.72*twinkle*twinkle);
}
void main(){
  float a=u_resolution.x/u_resolution.y;
  vec2 uv=gl_FragCoord.xy/u_resolution,p=vec2(uv.x*a,uv.y),m=vec2(u_pointer.x*a,u_pointer.y);
  vec2 delta=p-m; float dist=length(delta),weight=exp(-dist*dist/.082)*u_influence;
  p=m+rotate2(delta,weight*(1.85+u_press*1.5))*(1.+weight*(.23+.25*u_press));
  float y=p.y,nx=p.x/a;
  float sweep=p.x+.43*y*y+.15*y+.10*sin(4.2*y+u_time*.35)+.026*sin(y*10.+p.x*3.-u_time*.38);
  float origin=.035+.16*clamp(nx,0.,1.)+.055*sin(nx*6.),rise=max(0.,y-origin);
  float side=smoothstep(.03,.76,nx),band=exp(-rise*rise*8.)*(.16+.84*side);
  float l1=strand(sweep,rise,73.,2.3),l2=strand(sweep+.025*sin(y*9.+u_time*.5),rise,119.,7.1),l3=strand(sweep-.016*sin(y*11.),rise,191.,3.6);
  float filaments=(l1*.95+l2*.48+l3*.20)*band;
  float glow=exp(-rise*rise*23.)*smoothstep(.18,.97,nx);
  float ember=(dust(sweep,y,54.,5.)*.7+dust(sweep+.011,y,112.,19.)*.55)*(1.-smoothstep(.42,1.03,rise))*(.25+.75*side);
  float halo=weight*.15;
  vec3 c=vec3(.008,.007,.004)+vec3(.11,.071,.018)*glow;
  c+=vec3(1.32,.84,.23)*filaments;
  c+=vec3(1.,.78,.38)*pow(max(0.,filaments),2.)*.75;
  c+=vec3(.91,.61,.18)*ember*(.85+halo);
  c+=vec3(.18,.102,.025)*glow*glow;
  c+=vec3(.23,.16,.045)*halo*ember;
  c=vec3(1.)-exp(-c*1.45);
  gl_FragColor=vec4(pow(c,vec3(.85)),1.);
}`;
  const stage=document.getElementById('stage'),pause=document.getElementById('pause'),engine=document.getElementById('engine'),hint=document.getElementById('hint');
  let canvas=document.getElementById('shader'),render=null,renderer='',raf=0,time=0,last=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,failed=false;
  const target={x:.68,y:.40,influence:0,press:0}, current={...target};
  const values=new Float32Array(8);
  function resize(){
    const rect=canvas.getBoundingClientRect();
    const pixelRatio=Math.min(1.5,devicePixelRatio||1,1600/Math.max(rect.width,1),1200/Math.max(rect.height,1));
    const w=Math.max(1,Math.round(rect.width*pixelRatio)),h=Math.max(1,Math.round(rect.height*pixelRatio));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  }
  async function webgpu(){
    if(!navigator.gpu)return null;
    const adapter=await navigator.gpu.requestAdapter({powerPreference:'low-power'});
    if(!adapter)return null;
    const device=await adapter.requestDevice();
    const module=device.createShaderModule({code:wgsl});
    const info=await module.getCompilationInfo();
    const errors=info.messages.filter(m=>m.type==='error');
    if(errors.length){device.destroy();throw Error(errors.map(m=>m.message).join('; '));}
    const format=navigator.gpu.getPreferredCanvasFormat();
    const pipeline=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vert'},fragment:{module,entryPoint:'frag',targets:[{format}]},primitive:{topology:'triangle-list'}});
    const context=canvas.getContext('webgpu');if(!context){device.destroy();return null;}
    context.configure({device,format,alphaMode:'opaque'});
    const uniform=device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
    const binding=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:uniform}}]});
    device.lost.then(()=>{if(renderer==='WebGPU'&&!failed){failed=true;startFallback();}});
    return (v)=>{
      device.queue.writeBuffer(uniform,0,v);
      const encoder=device.createCommandEncoder();
      const pass=encoder.beginRenderPass({colorAttachments:[{view:context.getCurrentTexture().createView(),clearValue:{r:0,g:0,b:0,a:1},loadOp:'clear',storeOp:'store'}]});
      pass.setPipeline(pipeline);pass.setBindGroup(0,binding);pass.draw(3);pass.end();device.queue.submit([encoder.finish()]);
    };
  }
  function freshCanvas(){
    const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;resize();
  }
  function webgl(){
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});
    if(!gl)return null;
    function compile(type,source){const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));return shader;}
    const program=gl.createProgram();
    gl.attachShader(program,compile(gl.VERTEX_SHADER,'attribute vec2 a; void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER,glsl));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const attr=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
    const loc={};['resolution','pointer','time','influence','press'].forEach(name=>{loc[name]=gl.getUniformLocation(program,'u_'+name);});
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);engine.textContent='Graphics context paused';});
    canvas.addEventListener('webglcontextrestored',()=>{startFallback();});
    return (v)=>{gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(program);gl.uniform2f(loc.resolution,v[0],v[1]);gl.uniform2f(loc.pointer,v[2],v[3]);gl.uniform1f(loc.time,v[4]);gl.uniform1f(loc.influence,v[5]);gl.uniform1f(loc.press,v[6]);gl.drawArrays(gl.TRIANGLES,0,3);};
  }
  function draw(){if(!render)return;values.set([canvas.width,canvas.height,current.x,current.y,time,current.influence,current.press,0]);render(values);}
  function tick(now){
    if(paused||!render)return;
    const dt=last?Math.min((now-last)/1000,.05):0;last=now;time+=dt;
    const k=1-Math.exp(-dt*9);
    for(const key of ['x','y','influence','press'])current[key]+=(target[key]-current[key])*k;
    draw();raf=requestAnimationFrame(tick);
  }
  function updatePause(){
    cancelAnimationFrame(raf);last=0;
    current.influence=paused?0:current.influence;current.press=paused?0:current.press;
    pause.textContent=paused?'Resume motion':'Pause motion';pause.setAttribute('aria-pressed',String(paused));draw();
    if(!paused&&render)raf=requestAnimationFrame(tick);
  }
  function setRenderer(fn,label){
    render=fn;renderer=label;engine.textContent=label+' · Real-time GPU';resize();updatePause();
  }
  function cssFallback(){render=null;renderer='static';canvas.hidden=true;pause.disabled=true;engine.textContent='Static fallback';hint.textContent='GPU rendering is unavailable on this browser.';}
  function startFallback(){cancelAnimationFrame(raf);render=null;try{freshCanvas();const fn=webgl();if(fn)setRenderer(fn,'WebGL');else cssFallback();}catch(error){console.warn('WebGL shader fallback:',error);cssFallback();}}
  async function init(){
    resize();
    try{const fn=await webgpu();if(fn){setRenderer(fn,'WebGPU');return;}}catch(error){console.warn('WebGPU fallback:',error);}
    startFallback();
  }
  function track(e){
    if(e.target.closest?.('button,a,input,select,textarea,dialog')){target.influence=0;target.press=0;return;}
    const rect=stage.getBoundingClientRect();
    target.x=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width));target.y=1-Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height));target.influence=1;
  }
  stage.addEventListener('pointermove',track,{passive:true});
  stage.addEventListener('pointerdown',e=>{if(e.target.closest?.('button,a,input,select,textarea,dialog'))return;track(e);target.press=1;},{passive:true});
  window.addEventListener('pointerup',e=>{target.press=0;if(e.pointerType!=='mouse')target.influence=0;},{passive:true});
  stage.addEventListener('pointerleave',()=>{target.influence=0;target.press=0;});
  stage.addEventListener('pointercancel',()=>{target.influence=0;target.press=0;});
  pause.addEventListener('click',()=>{paused=!paused;updatePause();});
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',e=>{paused=e.matches;updatePause();});
  window.addEventListener('resize',()=>{resize();draw();},{passive:true});
  document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(raf);last=0;if(!document.hidden&&!paused&&render)raf=requestAnimationFrame(tick);});
  init();
})();
