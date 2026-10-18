import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {terrainSampler,terrainConnection} from '../world-runtime/geo-terrain.js';
const meta={bbox:{south:0,north:1,west:0,east:1},center:{lat:.5,lon:.5},grid:2,min_elevation_m:10,elevations:[[40,50],[10,20]]};
test('Mesh and overlay sampler preserve north/south orientation and datum',()=>{
 const h=terrainSampler(meta);assert.equal(h(1,0),30);assert.equal(h(0,0),0);assert.equal(h(.5,.5),20);assert.equal(terrainSampler(meta,2)(.5,.5),40);
 assert.equal(h(-1,-1),0);assert.throws(()=>h(NaN,0));
});
test('Connection samples the intervening terrain instead of joining only endpoint heights',()=>{
 const geo={toWorld(lat,lon,lift){return {x:lon,y:100*Math.sin(lon*Math.PI)+lift,z:lat};}};
 const p=terrainConnection(geo,[{lat:0,lon:0},{lat:0,lon:1}],{stepsPerLeg:4,clearance:18});
 assert.equal(p.length,5);assert.equal(p[2].y,118);assert.equal(p[0].y,18);assert.ok(p.every(v=>Number.isFinite(v.y)));
 assert.throws(()=>terrainConnection(geo,[{lat:0,lon:0}],{}));
});
test('Corrupt grids are rejected before presenting invented geographic heights',()=>{
 assert.throws(()=>terrainSampler({...meta,elevations:[[1,2],[3,NaN]]}));
 assert.throws(()=>terrainSampler({...meta,elevations:[[1],[2]]}));
 for(const id of ['nice','st-george']){
  const data=JSON.parse(fs.readFileSync(new URL('../worlds/'+id+'/geo/terrain.json',import.meta.url)));
  const h=terrainSampler(data);assert.ok(Number.isFinite(h(data.center.lat,data.center.lon)));
 }
});
