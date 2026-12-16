// Read only the FlatBuffer fields used by the bundled MediaPipe model.
function parseNetwork(bytes) {
  const view=new DataView(bytes);
  const int=p=>view.getInt32(p,true),short=p=>view.getUint16(p,true);
  const ptr=p=>p?p+int(p):0;
  function field(t,k){
    if(!t)return 0;
    const v=t-int(t),offset=4+2*k;
    const n=offset<short(v)?short(v+offset):0;
    return n?t+n:0;
  }
  const num=(t,k)=>field(t,k)?int(field(t,k)):0;
  const byte=(t,k)=>field(t,k)?view.getUint8(field(t,k)):0;
  function array(t,k,read=int){
    const p=ptr(field(t,k));
    return Array.from({length:p?int(p):0},(_,i)=>read(p+4+4*i));
  }
  const root=int(0),graph=array(root,2,ptr)[0],buffers=array(root,4,ptr);
  const codes=array(root,1,ptr).map(t=>num(t,3)||byte(t,0));
  const tensors=array(graph,0,ptr).map(t=>{
    const start=ptr(field(buffers[num(t,2)],0));
    return {shape:array(t,0),type:byte(t,1),start:start?start+4:0,length:start?int(start):0};
  });
  const ops=array(graph,3,ptr).map(t=>{
    const opts=ptr(field(t,4));
    return {code:codes[num(t,0)],inputs:array(t,1),out:array(t,2)[0],
      pad:byte(opts,0),stride:num(opts,1)};
  });
  return {tensors,ops,input:array(graph,1)[0],output:array(graph,2)[0]};
}

// Fixed graph, NHWC. Only the kernels used by selfie.tflite are implemented.
function segment(bytes,rgba){
  const {tensors,ops,input,output}=parseNetwork(bytes);
  const values=tensors.map(t=>{
    if(!t.start || t.type!==1)return null;
    const bits=new Uint16Array(bytes,t.start,t.length/2);
    const result=new Float32Array(bits.length);
    for(let i=0;i<bits.length;i++){
      const n=bits[i],e=(n>>10)&31;
      result[i]=(n&32768?-1:1)*((n&1023)+(e?1024:0))*2**(Math.max(1,e)-25);
    }
    return result;
  });
  const rgb=values[input]=new Float32Array(256*256*3);
  for(let i=0,j=0;i<rgba.length;i+=4){
    rgb[j++]=rgba[i]/255;rgb[j++]=rgba[i+1]/255;rgb[j++]=rgba[i+2]/255;
  }
  for(const {inputs,out,code,stride,pad} of ops){
    const [a,b,d]=inputs,x=values[a],w=values[b],bias=values[d];
    if(code===6){values[out]=x;continue;}
    const [,h,width,c]=tensors[a].shape,[,oh,ow,oc]=tensors[out].shape;
    const z=values[out]=new Float32Array(oh*ow*oc);
    switch(code){
      case 3: case 4:{
        const k=tensors[b].shape[1],offset=pad?0:Math.floor((k-stride)/2);
        if(code===3 && k===1){
          for(let p=0;p<h*width;p++)for(let f=0;f<oc;f++){
            let s=bias[f];
            for(let j=0;j<c;j++)s+=x[p*c+j]*w[f*c+j];
            z[p*oc+f]=s;
          }
          break;
        }
        for(let y=0;y<oh;y++)for(let u=0;u<ow;u++)for(let f=0;f<oc;f++){
          let s=bias[f];
          for(let v=0;v<k;v++){
            const sy=y*stride+v-offset;
            if(sy<0||sy>=h)continue;
            for(let t=0;t<k;t++){
              const sx=u*stride+t-offset;
              if(sx<0||sx>=width)continue;
              const base=(sy*width+sx)*c;
              if(code===4)s+=x[base+f]*w[(v*k+t)*c+f];
              else for(let j=0;j<c;j++)s+=x[base+j]*w[((f*k+v)*k+t)*c+j];
            }
          }
          z[(y*ow+u)*oc+f]=s;
        }
        break;
      }
      case 1:
        for(let j=0;j<c;j++){
          let sum=0;for(let p=j;p<x.length;p+=c)sum+=x[p];
          z[j]=sum/(h*width);
        }break;
      case 23: // Bilinear x2, half-pixel centers
        for(let y=0;y<oh;y++)for(let u=0;u<ow;u++){
          const sy=Math.max(0,y/2-.25),sx=Math.max(0,u/2-.25);
          const top=Math.floor(sy),left=Math.floor(sx),fy=sy-top,fx=sx-left;
          const base=(top*width+left)*c,right=left+1<width?c:0,below=top+1<h?width*c:0;
          for(let j=0;j<c;j++){
            const i=base+j;
            z[(y*ow+u)*c+j]=(x[i]*(1-fx)+x[i+right]*fx)*(1-fy)+(x[i+below]*(1-fx)+x[i+right+below]*fx)*fy;
          }
        }break;
      case 32: // Convolution2DTransposeBias, stride and kernel both 2
        for(let y=0;y<oh;y++)for(let u=0;u<ow;u++){
          const base=((y>>1)*width+(u>>1))*c,k=((y%2)*2+u%2)*c;
          let s=bias[0];for(let j=0;j<c;j++)s+=x[base+j]*w[k+j];
          z[y*ow+u]=s;
        }break;
      case 0:for(let j=0;j<x.length;j++)z[j]=x[j]+w[j];break;
      case 18:for(let j=0;j<x.length;j++)z[j]=x[j]*w[j%w.length];break;
      case 19:for(let j=0;j<x.length;j++)z[j]=Math.max(0,x[j]);break;
      case 117:for(let j=0;j<x.length;j++)z[j]=x[j]*Math.min(6,Math.max(0,x[j]+3))/6;break;
      case 14:for(let j=0;j<x.length;j++)z[j]=1/(1+Math.exp(-x[j]));break;
      default: throw Error("Operación de segmentación desconocida");
    }
  }
  return values[output];
}
if(typeof module!=="undefined")module.exports=segment;
else self.onmessage=({data})=>{
  const mask=segment(data.bytes,data.rgba);
  self.postMessage(mask,[mask.buffer]);
};
