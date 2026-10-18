// Geographic samples remain data; this sampler is shared by mesh and overlays.
export function terrainSampler(meta, verticalScale=1) {
  const {bbox:b,grid,elevations,center}=meta;
  if(!Number.isInteger(grid)||grid<2||grid>1025||!Array.isArray(elevations)||elevations.length!==grid||
    !elevations.every(row=>Array.isArray(row)&&row.length===grid&&row.every(Number.isFinite))||
    ![b?.south,b?.north,b?.west,b?.east,center?.lat,center?.lon,meta.min_elevation_m,verticalScale].every(Number.isFinite)||
    b.north<=b.south||b.east<=b.west||verticalScale<=0)throw new Error('Invalid terrain grid');
  return (lat,lon)=>{
    if(![lat,lon].every(Number.isFinite))throw new Error('Invalid geographic position');
    const gx=Math.max(0,Math.min(grid-1,(lon-b.west)/(b.east-b.west)*(grid-1)));
    const gy=Math.max(0,Math.min(grid-1,(b.north-lat)/(b.north-b.south)*(grid-1)));
    const ix=Math.min(grid-2,Math.floor(gx)),iy=Math.min(grid-2,Math.floor(gy)),ax=gx-ix,ay=gy-iy;
    return ((elevations[iy][ix]*(1-ax)+elevations[iy][ix+1]*ax)*(1-ay)+
      (elevations[iy+1][ix]*(1-ax)+elevations[iy+1][ix+1]*ax)*ay-meta.min_elevation_m)*verticalScale;
  };
}

export function terrainConnection(geo,places,{stepsPerLeg=96,clearance=18}={}) {
  if(!Array.isArray(places)||places.length<2||places.length>24||!Number.isInteger(stepsPerLeg)||stepsPerLeg<2||stepsPerLeg>256||!Number.isFinite(clearance)||clearance<1)throw new Error('Invalid illustrative connection');
  const points=[];
  for(let leg=1;leg<places.length;leg++){
    const a=places[leg-1],b=places[leg];
    if(![a.lat,a.lon,b.lat,b.lon].every(Number.isFinite))throw new Error('Invalid connection point');
    for(let i=leg===1?0:1;i<=stepsPerLeg;i++){
      const t=i/stepsPerLeg;points.push(geo.toWorld(a.lat+(b.lat-a.lat)*t,a.lon+(b.lon-a.lon)*t,clearance));
    }
  }
  return points;
}

export function localMeters(lat,lon,center){
  const kx=111320*Math.cos(center.lat*Math.PI/180);
  return [(lon-center.lon)*kx,(lat-center.lat)*110574];
}

export async function loadGeoTerrain(THREE,scene,{base='./geo/',segments=128,verticalScale=1,materialOptions={},unlit=false}={}){
  const meta=await fetch(base+'terrain.json').then(r=>{if(!r.ok)throw new Error('terrain.json '+r.status);return r.json()});
  const tex=await new THREE.TextureLoader().loadAsync(base+'terrain.jpg');
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=4;
  const center=meta.center,b=meta.bbox,grid=meta.grid;
  const [xw,ys]=localMeters(b.south,b.west,center);
  const [xe,yn]=localMeters(b.north,b.east,center);
  const width=Math.abs(xe-xw),depth=Math.abs(yn-ys);
  const sx=Math.min(segments,grid-1),sz=Math.min(segments,grid-1);
  const g=new THREE.PlaneGeometry(width,depth,sx,sz);
  g.rotateX(-Math.PI/2);
  const p=g.attributes.position;
  const datum=meta.min_elevation_m;
  const heightAt=terrainSampler(meta,verticalScale);
  const uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i);
    p.setY(i,heightAt(meta.bbox.south+v*(meta.bbox.north-meta.bbox.south),meta.bbox.west+u*(meta.bbox.east-meta.bbox.west)));
  }
  g.computeVertexNormals();
  // Satellite imagery already contains light and shadows; map mode avoids lighting it twice.
  const m=unlit?new THREE.MeshBasicMaterial({map:tex,toneMapped:false}):new THREE.MeshStandardMaterial({map:tex,roughness:.96,metalness:.01,...materialOptions});
  const mesh=new THREE.Mesh(g,m);mesh.name='GEO_TERRAIN';mesh.userData.asset_id='geographic-terrain';mesh.userData.source_files=['geo/terrain.json','geo/terrain.jpg'];scene.add(mesh);

  const toWorld=(lat,lon,yOffset=0)=>{
    const [x,zNorth]=localMeters(lat,lon,center);
    return new THREE.Vector3(x,heightAt(lat,lon)+yOffset,-zNorth);
  };
  return {mesh,meta,heightAt,toWorld,center,width,depth,datum};
}
