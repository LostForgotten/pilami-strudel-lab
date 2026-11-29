(() => {
  'use strict';

  const vertex = `#version 300 es
  void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.0-1.0,0.0,1.0); }`;

  const simulation = `#version 300 es
  precision highp float;
  precision highp sampler2D;
  uniform sampler2D previous;
  uniform vec2 resolution;
  uniform vec4 sources[4];
  uniform vec4 controls[4];
  uniform vec4 extraControls[4];
  uniform vec4 burstMeta[4];
  uniform vec4 burstParams[4];
  uniform int burstCount;
  uniform int frameNumber;
  uniform int particleCount;
  uniform float clock;
  uniform float delta;
  out vec4 result;
  float gyroid(vec3 seed){ return dot(sin(seed),cos(seed.yzx)); }
  float fbm(vec3 seed){ float value=0.0,amp=0.5; for(int i=0;i<3;i++){value+=gyroid(seed/amp)*amp;amp*=0.5;} return value; }
  float hash11(float p){ p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p); }
  vec2 hash21(float p){ vec3 p3=fract(vec3(p)*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.xx+p3.yz)*p3.zy); }
  vec4 hash41(float p){ vec4 p4=fract(vec4(p)*vec4(.1031,.1030,.0973,.1099));p4+=dot(p4,p4.wzxy+33.33);return fract((p4.xxyz+p4.yzzw)*p4.zywx); }
  void main(){
    vec2 pixel=gl_FragCoord.xy;
    if(pixel.y<2.0 && pixel.x<float(particleCount)){
      float id=floor(pixel.x);
      bool ownerRow=pixel.y>=1.0;
      float owner=frameNumber==0?mod(id,4.0):texelFetch(previous,ivec2(int(id),1),0).r;
      vec4 state=frameNumber==0?vec4(0.0):texelFetch(previous,ivec2(int(id),0),0);
      int burstIndex=-1;
      for(int b=0;b<4;b++){
        if(b>=burstCount)break;
        if(id>=burstMeta[b].y && id<burstMeta[b].y+burstMeta[b].z)burstIndex=b;
      }
      if(burstIndex>=0){
        vec4 meta=burstMeta[burstIndex];
        vec4 param=burstParams[burstIndex];
        owner=meta.x;
        if(!ownerRow){
          float seed=id+clock*137.0+meta.y*19.0;
          vec2 random=hash21(seed)*2.0-1.0;
          vec2 source=sources[int(owner)].xy;
          float spread=0.004+param.w*0.035;
          state.xy=source+random*spread*vec2(0.25+param.y*1.5,0.25+param.z*1.5);
          vec2 direction=normalize(random+vec2((param.y-.5)*.8,(param.z-.5)*.8)+vec2(.0001));
          state.zw=direction*(.08+meta.w*.38)*(0.35+param.x*.9);
        }
      }
      if(ownerRow){ result=vec4(owner,0.0,0.0,1.0);return; }
      if(frameNumber==0 && burstIndex<0){
        vec4 random=hash41(id)*2.0-1.0;
        state.xy=random.xy*vec2(resolution.x/resolution.y,1.0);
        state.zw=random.zw*.005;
      }else if(burstIndex<0){
        int e=int(clamp(floor(owner+.5),0.0,3.0));
        vec4 param=controls[e];
        vec2 pos=state.xy;
        float noise=fbm(vec3(pos*2.0,length(pos)+clock));
        float angle=noise*6.2831853;
        vec2 drift=vec2(cos(angle),sin(angle));
        if(sources[e].z>.5)drift+=(sources[e].xy-pos)*(0.18+param.x*.38);
        drift*=vec2(.35+param.y*1.3,.35+param.z*1.3);
        drift.x+=(extraControls[e].y-.5)*.55;
        vec2 velocity=state.zw*max(0.0,1.0-delta*(1.8+param.w*2.0))+drift*delta*.42;
        state.xy+=velocity;
        state.zw=velocity;
      }
      result=state;return;
    }
    if(frameNumber==0){result=vec4(0.0,0.0,0.0,1.0);return;}
    vec2 uv=pixel/resolution;
    vec2 point=(2.0*pixel-resolution)/resolution.y;
    vec4 previousPixel=frameNumber==0?vec4(0.0):texture(previous,uv);
    float nearest=100.0,mat=0.0;
    for(int i=0;i<100;i++){
      if(i>=particleCount)break;
      vec4 p=texelFetch(previous,ivec2(i,0),0);
      float dist=length((p.xy-p.zw*0.0005)-point);
      if(dist<nearest){nearest=dist;mat=float(i);}
    }
    float owner=texelFetch(previous,ivec2(int(mat),1),0).r;
    int e=int(clamp(floor(owner+.5),0.0,3.0));
    int e=int(clamp(floor(owner+.5),0.0,3.0));
    float grain=controls[e].w;
    float radius=.0035+grain*.015+extraControls[e].z*.003;
    float shade=1.0-smoothstep(0.0,radius,nearest);
    float fade=.015+(1.0-grain)*.055;
    result=vec4(max(previousPixel.r-fade*delta*60.0,shade),mat,owner,1.0);
  }`;

  const image = `#version 300 es
  precision highp float;
  precision highp sampler2D;
  uniform sampler2D state;
  uniform vec2 resolution;
  uniform vec4 controls[4];
  uniform vec4 extraControls[4];
  uniform float clock;
  out vec4 color;
  float field(vec2 uv){return texture(state,uv).r;}
  vec3 emitterColor(float owner){
    int e=int(clamp(floor(owner+.5),0.0,3.0));
    if(e==0)return vec3(.08,.58,1.0);
    if(e==1)return vec3(1.0,.12,.34);
    if(e==2)return vec3(.16,.92,.56);
    return vec3(1.0,.68,.12);
  }
  void main(){
    if(gl_FragCoord.y<2.0){color=vec4(0.0,0.0,0.0,1.0);return;}
    vec2 uv=gl_FragCoord.xy/resolution;
    vec4 data=texture(state,uv);
    float shade=data.r;
    float owner=data.b;
    vec3 base=emitterColor(owner);
    float grain=controls[int(clamp(floor(owner+.5),0.0,3.0))].w;
    vec4 extra=extraControls[int(clamp(floor(owner+.5),0.0,3.0))];
    float ripple=.5+.5*cos(data.g*.12+clock*.35);
    vec3 rgb=base*(.55+ripple*.45);
    vec2 px=vec2(.005*resolution.y/resolution.x,.005);
    vec3 normal=normalize(vec3(field(uv+vec2(px.x,0.0))-field(uv-vec2(px.x,0.0)),field(uv+vec2(0.0,px.y))-field(uv-vec2(0.0,px.y)),.5));
    float lighting=dot(normal,normalize(vec3(0.0,-2.0,1.0)))*.5+.5;
    rgb+=vec3(pow(lighting,10.0))*(.3+grain*.5);
    float halo=smoothstep(0.0,.018+grain*.008,shade);
    rgb*=halo*(.55+extra.x*.65+extra.w*.2);
    rgb+=base*pow(max(shade,0.0),2.0)*.8;
    color=vec4(clamp(rgb,0.0,1.0),1.0);
  }`;

  window.PilamiTemperaParty = {
    create(canvas, onError) {
      let gl, programs=[], textures=[], framebuffers=[], buffer, disposed=false;
      try {
        gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
        if(!gl)throw new Error('Ce navigateur ne fournit pas WebGL 2.');
        if(!gl.getExtension('EXT_color_buffer_float'))throw new Error('EXT_color_buffer_float est nécessaire pour la simulation de particules.');
        function compile(type,source){const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader)||'Erreur GLSL');return shader;}
        function program(fragment){const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment),p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p)||'Erreur GLSL');programs.push(p);return p;}
        const sim=program(simulation),display=program(image);
        for(let i=0;i<2;i++){
          const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
          const fb=gl.createFramebuffer();textures.push(texture);framebuffers.push(fb);
        }
        buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
        let width=0,height=0,read=0,frame=0,time=0,cursor=0,triggeredCount=0;
        const events=[];
        function location(p,name){return gl.getUniformLocation(p,name);}
        function resize(){
          const rect=canvas.getBoundingClientRect();const scale=Math.min(1,420/Math.max(1,rect.width),236/Math.max(1,rect.height));const w=Math.max(160,Math.round(rect.width*scale)),h=Math.max(96,Math.round(rect.height*scale));
          if(w===width&&h===height)return; width=w;height=h;canvas.width=w;canvas.height=h;
          for(let i=0;i<2;i++){gl.bindTexture(gl.TEXTURE_2D,textures[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffers[i]);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,textures[i],0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Impossible de créer les buffers RGBA16F.');}
          gl.bindFramebuffer(gl.FRAMEBUFFER,null);read=0;frame=0;
        }
        function draw(p){gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.drawArrays(gl.TRIANGLES,0,3);}
        function trigger(source,count){if(disposed||!source)return;const amount=Math.max(3,Math.min(18,Math.round(count||10)));events.push({source,count:amount});triggeredCount=Math.min(72,triggeredCount+amount);if(events.length>32)events.shift();}
        function render(t,controlState){
          if(disposed)return;resize();
          const delta=frame?Math.min(.05,Math.max(.001,(t-time)||.033)):.033;time=t;triggeredCount=Math.max(0,triggeredCount-delta*12);
          const aspect=width/height;const current=(controlState&&controlState.emitters)||[];
          const sourceData=new Float32Array(16),controlData=new Float32Array(16),extraData=new Float32Array(16);
          for(let e=0;e<4;e++){const item=current[e]||{};sourceData.set([((item.x??.5)*2-1)*aspect,1-(item.y??.5)*2,item.active?1:0,0],e*4);controlData.set([item.density??.5,item.sprayX??.5,item.sprayY??.5,item.grainLength??.5],e*4);extraData.set([item.volume??.8,item.pan??.5,item.shape??.5,item.effectsSend??.5],e*4);}
          const burstMeta=new Float32Array(16),burstParams=new Float32Array(16),pending=events.splice(0,4);let burstN=0;
          pending.forEach((event,index)=>{const src=event.source;const count=event.count;if(cursor+count>72)cursor=0;const e=src.emitter|0;const item=current[e]||{};burstMeta.set([e,cursor,count,Math.max(1,src.velocity||90)/127],index*4);burstParams.set([item.density??.5,item.sprayX??.5,item.sprayY??.5,item.grainLength??src.grainLength??.5],index*4);burstN++;cursor+=count;});
          const particleCount=72;
          gl.viewport(0,0,width,height);const next=1-read;gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffers[next]);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,textures[read]);
          gl.useProgram(sim);gl.uniform1i(location(sim,'previous'),0);gl.uniform2f(location(sim,'resolution'),width,height);gl.uniform4fv(location(sim,'sources[0]'),sourceData);gl.uniform4fv(location(sim,'controls[0]'),controlData);gl.uniform4fv(location(sim,'extraControls[0]'),extraData);gl.uniform4fv(location(sim,'burstMeta[0]'),burstMeta);gl.uniform4fv(location(sim,'burstParams[0]'),burstParams);gl.uniform1i(location(sim,'burstCount'),burstN);gl.uniform1i(location(sim,'frameNumber'),frame);gl.uniform1i(location(sim,'particleCount'),particleCount);gl.uniform1f(location(sim,'clock'),t);gl.uniform1f(location(sim,'delta'),delta);draw(sim);read=next;frame++;
          gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,textures[read]);gl.useProgram(display);gl.uniform1i(location(display,'state'),0);gl.uniform2f(location(display,'resolution'),width,height);gl.uniform4fv(location(display,'controls[0]'),controlData);gl.uniform4fv(location(display,'extraControls[0]'),extraData);gl.uniform1f(location(display,'clock'),t);draw(display);
        }
        function dispose(){if(disposed)return;disposed=true;textures.forEach(x=>gl.deleteTexture(x));framebuffers.forEach(x=>gl.deleteFramebuffer(x));programs.forEach(x=>gl.deleteProgram(x));if(buffer)gl.deleteBuffer(buffer);gl.getExtension('WEBGL_lose_context')?.loseContext();}
        return {render,trigger,dispose,get particleCount(){return Math.round(triggeredCount);}};
      } catch(error) {
        if(gl){programs.forEach(x=>gl.deleteProgram(x));textures.forEach(x=>gl.deleteTexture(x));framebuffers.forEach(x=>gl.deleteFramebuffer(x));if(buffer)gl.deleteBuffer(buffer);}
        onError(error&&error.message?error.message:'Le preset Particles Party n’a pas pu démarrer.');
        return null;
      }
    }
  };
})();
