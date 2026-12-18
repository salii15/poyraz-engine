import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readHeight,heightSchema,sampleHeight} from '../packages/runtime/src/height.ts'
import {landSchema,lattice} from '../packages/runtime/src/land.ts'
test('unsigned RAW16 little endian has bilinear samples and reversible origin',async()=>{
 const h=await readHeight(new File([new Uint8Array([0,0,0,0,255,255,255,255])],'terrain.raw'))
 const l=landSchema.parse({heightmap:h,size:256})
 assert.equal(lattice(l,0,0),12)
 assert.equal(lattice(l,128,128),24)
 assert.equal(sampleHeight({...h,flip:true},0,-128,256),24)
 assert.equal(heightSchema.safeParse({...h,width:4}).success,false)
 await assert.rejects(readHeight(new File([new Uint8Array(6)],'bad.raw')))
})
