/* Axis-aligned architectural surfaces, shared by WebGL and the CPU renderer.
   axis 0: x plane (u=z,v=y), 1: y plane (u=x,v=z), 2: z plane (u=x,v=y). */
export const Architecture = (() => {
  const planes = [];
  const rect = (axis, position, u0, u1, v0, v1, material) => planes.push({axis,position,u0,u1,v0,v1,material});
  const floor = -1.7, ceiling = 2.1;
  // Main rectangular room, 9.6 by 12 world units. Four straight walls meet one floor.
  rect(2, 6, -4.8, 4.8, floor, ceiling, 0);
  rect(2,-6, -4.8, 4.8, floor, ceiling, 3);
  // An actual opening behind the transparent window, with masonry around it.
  rect(0,4.8,0,1.85,floor,ceiling,1);
  rect(0,4.8,4.15,6,floor,ceiling,1);
  rect(0,4.8,1.85,4.15,floor,-.51,1);
  rect(0,4.8,1.85,4.15,1.61,ceiling,1);
  rect(2,1.85,4.72,5.02,-.51,1.61,12);
  rect(2,4.15,4.72,5.02,-.51,1.61,12);
  rect(1,-.51,4.72,5.02,1.85,4.15,12);
  rect(1,1.61,4.72,5.02,1.85,4.15,12);
  rect(0,-4.8,-6,0,floor,ceiling,4);
  rect(0,-4.8,0,6,floor,ceiling,5);
  rect(1,floor,-4.8,4.8,-6,6,6);
  rect(1,ceiling,-4.8,4.8,-6,6,7);
  // The former empty wall is an actual opening, not a picture painted on the wall.
  rect(0,4.8,-6,-4.9,floor,ceiling,2);
  rect(0,4.8,-.9,0,floor,ceiling,2);
  rect(0,4.8,-4.9,-.9,1.45,ceiling,2);
  // Thick reveal: jambs and lintel establish the foreground depth of the opening.
  rect(2,-4.9,4.8,5.12,floor,1.45,12);
  rect(2,-.9,4.8,5.12,floor,1.45,12);
  rect(1,1.45,4.8,5.12,-4.9,-.9,12);
  rect(0,5.12,-4.9,-.9,1.45,1.8,12);
  // A second, deeper rectangular room continues behind the opening.
  rect(1,floor,4.8,9.2,-4.9,-.9,8);
  rect(1,1.8,5.12,9.2,-4.9,-.9,9);
  rect(2,-4.9,5.12,9.2,floor,1.8,10);
  rect(2,-.9,5.12,9.2,floor,1.8,10);
  rect(0,9.2,-4.9,-.9,floor,1.8,11);
  // Door leaf, frame, push bar and a physical exit sign on the far wall.
  rect(0,9.16,-3.92,-2.08,floor,1.18,13);
  rect(0,9.11,-3.97,-3.88,floor,1.23,14);
  rect(0,9.11,-2.12,-2.03,floor,1.23,14);
  rect(0,9.11,-3.97,-2.03,1.14,1.23,14);
  rect(0,9.06,-3.72,-2.28,-.49,-.40,15);
  rect(0,9.10,-3.63,-2.37,1.35,1.71,16);

  function intersect(ray) {
    let nearest = Infinity, result = null;
    for (const plane of planes) {
      const direction = ray[plane.axis];
      if (Math.abs(direction) < 1e-8) continue;
      const distance = plane.position / direction;
      if (distance <= .001 || distance >= nearest) continue;
      const px=ray[0]*distance, py=ray[1]*distance, pz=ray[2]*distance;
      const u=plane.axis===0?pz:px, v=plane.axis===1?pz:py;
      if (u < plane.u0 || u > plane.u1 || v < plane.v0 || v > plane.v1) continue;
      nearest = distance; result = {point:[px,py,pz], material:plane.material, axis:plane.axis, distance};
    }
    return result;
  }

  const n = value => Number.isInteger(value) ? value+'.0' : String(value);
  const glsl = planes.map(p => `hitRect(ray,${[p.axis,p.position,p.u0,p.u1,p.v0,p.v1,p.material].map(n).join(',')},nearest,point,material,axis);`).join('\n');
  return {planes, intersect, glsl, floor, ceiling};
})();
