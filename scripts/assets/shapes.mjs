// Compress the two non-spherical NASA GLBs used by scannedShape in src/worlds.ts.
// Inputs are static meshes with contiguous float attributes and 16-bit indices.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const raw=process.env.RAW_DIR||'.work/raw'
const dest=process.env.OUTPUT_DIR||'public/media'

for(const [name,scale] of [['vesta',10],['arrokoth',19]]){
  const file=readFileSync(resolve(raw,name+'.glb'))
  assert.equal(file.toString('ascii',0,4),'glTF')
  assert.equal(file.readUInt32LE(4),2)
  const end=20+file.readUInt32LE(12)
  const desc=JSON.parse(file.toString('utf8',20,end))
  const mesh=desc.meshes[0].primitives[0]
  const read=(index,type,components)=>{
    const a=desc.accessors[index],view=desc.bufferViews[a.bufferView]
    const offset=end+8+(view.byteOffset||0)+(a.byteOffset||0)
    const ArrayType=type===5126?Float32Array:Uint16Array
    assert.equal(a.componentType,type)
    assert.equal(a.type,['','SCALAR','VEC2','VEC3'][components])
    assert.ok(!view.byteStride||view.byteStride===components*ArrayType.BYTES_PER_ELEMENT)
    assert.equal(view.buffer,0)
    return new ArrayType(file.buffer,file.byteOffset+offset,components*a.count)
  }
  const pos=read(mesh.attributes.POSITION,5126,3)
  const normal=read(mesh.attributes.NORMAL,5126,3)
  const uv=read(mesh.attributes.TEXCOORD_0,5126,2)
  const indices=read(mesh.indices,5123,1)
  const n=pos.length/3
  assert.equal(normal.length,3*n)
  assert.equal(uv.length,2*n)
  const result=Buffer.alloc(8+n*16+indices.length*2)
  result.writeUInt32LE(n,0)
  result.writeUInt32LE(indices.length,4)
  for(let i=0;i<n;i++){
    const row=8+i*16
    for(let j=0;j<3;j++){
      result.writeInt16LE(Math.round(pos[3*i+j]*scale),row+2*j)
      result.writeInt16LE(Math.round(normal[3*i+j]*32767),row+6+2*j)
    }
    for(let j=0;j<2;j++)result.writeInt16LE(Math.round(uv[2*i+j]*16384),row+12+2*j)
  }
  for(const [i,v] of indices.entries()){
    assert.ok(v<n)
    result.writeUInt16LE(v,8+16*n+2*i)
  }
  writeFileSync(resolve(dest,name+'.bin'),result)
  console.log(name,n,'vertices,',indices.length/3,'triangles')
}
