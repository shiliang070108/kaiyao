// Delta-coded columns are stored in four byte planes, low byte first.
self.onmessage=async ({data:{key,raw}})=>{
 try{
  const bytes=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const meta=new DataView(bytes.buffer),buffers=[];
  let at=0;
  while(at<bytes.length){
   const n=meta.getUint32(at,true),stride=meta.getUint32(at+4,true),count=meta.getUint32(at+8,true);
   at+=12;
   if(![9,10].includes(stride)||at+4*(n*stride+count)>bytes.length)throw Error('Invalid geometry');
   const buf=new ArrayBuffer(4*(n*stride+count)),verts=new Float32Array(buf),ix=new Uint32Array(buf,4*n*stride);
   for(let j=0;j<=stride;j++){
    const indices=j===stride,len=indices?count:n;
    const div=j<3?8192:j<stride-3?2048:j===stride-1?65536:16384;
    let x=0;
    for(let i=0;i<len;i++){
     const p=at+i;
     x=(x+(bytes[p]|bytes[p+len]<<8|bytes[p+len*2]<<16|bytes[p+len*3]<<24))|0;
     if(indices)ix[i]=x;else verts[i*stride+j]=x/div;
    }
    at+=len*4;
   }
   buffers.push(buf);
  }
  postMessage({key,buffers},buffers);
 }catch(e){postMessage({key,error:e.message})}
};
