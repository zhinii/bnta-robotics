// Offline EXT_meshopt_compression packing. No topology reduction or part removal.
// Run: node fr5/tools/compress-cad.mjs <input.glb> <output.glb> <meshoptimizer module URL>
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
export async function compressCAD(source,encoder,decoder,{positionBits=22,normalBits=18}={}){
 await Promise.all([encoder.ready,decoder.ready]);
 const n=source.readUInt32LE(12),json=JSON.parse(source.subarray(20,20+n).toString()),bin=source.subarray(28+n);
 if(json.extensionsRequired?.includes('EXT_meshopt_compression'))throw Error('Input must be the uncompressed CAD export');
 const semantics=new Map();for(const mesh of json.meshes)for(const primitive of mesh.primitives){for(const [name,index]of Object.entries(primitive.attributes))semantics.set(index,name);semantics.set(primitive.indices,'INDICES');}
 const chunks=[];let offset=0,maxPositionErrorMM=0,maxNormalError=0;
 for(const [i,view]of json.bufferViews.entries()){
  const accessors=json.accessors.map((a,j)=>({a,j})).filter(({a})=>a.bufferView===i);if(accessors.length!==1||view.byteStride)throw Error('Expected one packed CAD stream per view');
  const {a,j}=accessors[0],semantic=semantics.get(j),stride=semantic==='INDICES'?(a.componentType===5123?2:4):12,mode=semantic==='INDICES'?'INDICES':'ATTRIBUTES',raw=bin.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength);
  if(raw.length!==a.count*stride)throw Error('Unexpected CAD stream layout');
  const bits=semantic==='POSITION'?positionBits:normalBits,filter=mode==='ATTRIBUTES'&&bits?'EXPONENTIAL':'NONE';
  const floats=mode==='ATTRIBUTES'?new Float32Array(raw.buffer,raw.byteOffset,raw.length/4):null;
  const input=filter==='EXPONENTIAL'?encoder.encodeFilterExp(floats,a.count,stride,bits,'Separate'):raw;
  const packed=encoder.encodeGltfBuffer(input,a.count,stride,mode),roundtrip=new Uint8Array(raw.length);decoder.decodeGltfBuffer(roundtrip,a.count,stride,packed,mode,filter);
  if(mode==='INDICES'||filter==='NONE'){if(!Buffer.from(roundtrip).equals(raw))throw Error('Lossless CAD stream changed');}
  else{const restored=new Float32Array(roundtrip.buffer);for(let k=0;k<floats.length;k++){const error=Math.abs(restored[k]-floats[k]);if(semantic==='POSITION')maxPositionErrorMM=Math.max(maxPositionErrorMM,error);else maxNormalError=Math.max(maxNormalError,error);}}
  view.buffer=1;view.extensions={EXT_meshopt_compression:{buffer:0,byteOffset:offset,byteLength:packed.length,byteStride:stride,count:a.count,mode,...(filter!=='NONE'?{filter}:{})}};
  chunks.push(Buffer.from(packed));offset+=packed.length;const pad=(4-offset%4)%4;if(pad){chunks.push(Buffer.alloc(pad));offset+=pad;}
 }
 if(maxPositionErrorMM>.0002||maxNormalError>.00001)throw Error('Compression exceeded CAD precision budget');
 json.buffers=[{byteLength:offset},{byteLength:bin.length,extensions:{EXT_meshopt_compression:{fallback:true}}}];json.extensionsUsed=[...(json.extensionsUsed||[]),'EXT_meshopt_compression'];json.extensionsRequired=[...(json.extensionsRequired||[]),'EXT_meshopt_compression'];json.asset.generator+='; meshoptimizer 0.22.0 compression (no simplification)';
 const text=Buffer.from(JSON.stringify(json)),padded=Buffer.concat([text,Buffer.alloc((4-text.length%4)%4,32)]),header=Buffer.alloc(20),binaryHeader=Buffer.alloc(8),binary=Buffer.concat(chunks);header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(28+padded.length+binary.length,8);header.writeUInt32LE(padded.length,12);header.writeUInt32LE(0x4e4f534a,16);binaryHeader.writeUInt32LE(binary.length);binaryHeader.writeUInt32LE(0x004e4942,4);
 const glb=Buffer.concat([header,padded,binaryHeader,binary]);
 return {glb,compression:{library:'meshoptimizer',version:'0.22.0',extension:'EXT_meshopt_compression',uncompressedBytes:source.length,uncompressedSHA256:createHash('sha256').update(source).digest('hex'),positionBits,normalBits,maxPositionErrorMM,maxNormalError,triangleCountUnchanged:true,indexOrderUnchanged:true}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const [input,output,moduleURL]=process.argv.slice(2);if(!input||!output||!moduleURL)throw Error('Provide input, output and meshoptimizer module URL');const {MeshoptEncoder,MeshoptDecoder}=await import(moduleURL),result=await compressCAD(await readFile(input),MeshoptEncoder,MeshoptDecoder,{positionBits:Number(process.env.CAD_POSITION_BITS??22),normalBits:Number(process.env.CAD_NORMAL_BITS??18)});await writeFile(output,result.glb);await writeFile(output+'.compression.json',JSON.stringify(result.compression,null,2)+'\n');console.log(JSON.stringify({bytes:result.glb.length,...result.compression}));}
