import * as THREE from './vendor/three.module.js';

// This ward is built behind the gate in world space, not painted into its background.
// The caller mirrors the complete hospital at the end to preserve the original tour order.
export function addRearWard({ scene, materials }) {
  const { wall, floor, ceiling, iron, darkMetal, paleMetal, wood, paper } = materials;
  const fabric = materials.fabric || paper;
  const group = new THREE.Group();
  group.name = 'ward beyond the gate';
  scene.add(group);
  const box = (name, size, position, material, parent = group) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.name = name;
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const rod = (name, a, b, radius = .025, material = iron, parent = group) => {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const delta = end.clone().sub(start);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), 8), material);
    mesh.name = name;
    mesh.position.copy(start.add(end).multiplyScalar(.5));
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const cable = (name, points, radius = .015, material = darkMetal, parent = group) => {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, radius, 5, false), material);
    mesh.name = name;
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const surface = (name, size, position, material, repeats) => {
    const mat = material.clone();
    if (mat.map) {
      mat.map = mat.map.clone();
      mat.map.repeat.set(...repeats);
      mat.map.needsUpdate = true;
    }
    return box(name, size, position, mat);
  };

  surface('ward floor continuing beyond gate', [6.2, .10, 8.5], [0, -1.75, 10.25], floor, [6.2/3.3, 8.5/3.3]);
  surface('ward ceiling', [6.2, .12, 8.5], [0, 2.16, 10.25], ceiling, [6.2/3.3, 8.5/3.3]);
  for (const x of [-3.16, 3.16]) {
    surface('ward tiled side wall', [.12, 3.8, 8.5], [x, .2, 10.25], wall, [8.5/3.3, 3.8/3.3]);
    box('wall skirting', [.08, .18, 8.5], [x > 0 ? 3.06 : -3.06, -1.60, 10.25], darkMetal);
    box('old hospital bumper rail', [.11, .09, 8.25], [x > 0 ? 3.02 : -3.02, -.48, 10.25], iron);
  }
  // Repeating piers and overhead ribs give an unambiguous foreground / middle / far rhythm.
  for (const z of [6.15, 10.45, 14.35]) {
    for (const x of [-3.02, 3.02]) box('ward concrete pier', [.18, 3.8, .24], [x, .2, z], wall);
    box('ward lintel at depth', [6.2, .24, .24], [0, 1.98, z], ceiling);
  }
  // The far doorway is genuinely open; its smaller second frame and receding floor sit behind it.
  for (const x of [-1.98, 1.98]) surface('far wall around dark doorway', [2.24, 3.8, .14], [x, .2, 14.5], wall, [1.5, 2]);
  box('far doorway header', [1.72, .78, .18], [0, 1.71, 14.5], wall);
  for (const x of [-.87, .87]) box('far door jamb', [.10, 3.02, .27], [x, -.19, 14.42], iron);
  box('far door lintel', [1.84, .10, .27], [0, 1.29, 14.42], iron);
  surface('deep passage floor', [1.72, .10, 3.8], [0, -1.75, 16.35], floor, [1, 3]);
  for (const x of [-.92, .92]) box('deep passage side', [.12, 3.02, 3.8], [x, -.19, 16.35], darkMetal);
  box('deep passage ceiling', [1.84, .10, 3.8], [0, 1.35, 16.35], darkMetal);
  box('deep passage end', [1.84, 3.02, .10], [0, -.19, 18.25], darkMetal);
  const ajar = new THREE.Group();
  ajar.name = 'half open ward door';
  ajar.position.set(-.84, -.21, 14.44);
  ajar.rotation.y = -.63;
  group.add(ajar);
  box('open door panel', [1.52, 2.92, .11], [.76, 0, 0], darkMetal, ajar);
  box('open door recessed panel', [1.25, 2.15, .035], [.76, .04, -.07], wood, ajar);
  box('open door handle', [.20, .045, .10], [1.30, -.24, -.11], paleMetal, ajar);

  const bed = new THREE.Group();
  bed.name = 'rusted bed beyond bars';
  bed.position.set(-1.60, 0, 8.15);
  bed.rotation.y = -.09;
  group.add(bed);
  box('bed mattress support', [1.34, .10, 2.75], [0, -.92, 0], darkMetal, bed);
  for (const x of [-.60, .60]) {
    rod('bed side frame', [x, -.95, -1.42], [x, -.95, 1.42], .043, iron, bed);
    for (const z of [-1.26, 1.26]) {
      rod('bed upright', [x, -1.58, z], [x, z > 0 ? .04 : -.27, z], .042, iron, bed);
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .07, 12), darkMetal);
      wheel.name = 'bed caster';
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, -1.58, z);
      bed.add(wheel);
    }
  }
  for (const z of [-1.26, 1.26]) {
    const top = z > 0 ? .04 : -.27;
    rod('curved headboard top', [-.60, top, z], [.60, top, z], .043, iron, bed);
    rod('headboard lower rail', [-.60, -.67, z], [.60, -.67, z], .035, iron, bed);
    for (let i = 0; i < 6; i++) {
      const x = -.48 + i * .192;
      rod('thin headboard spindle', [x, -.66, z], [x, top, z], .018, iron, bed);
    }
  }
  // Distorted mattress edges, a pillow, and a draped triangulated blanket break up primitive silhouettes.
  const mattressGeometry = new THREE.BoxGeometry(1.25, .23, 2.60, 8, 2, 16);
  const mp = mattressGeometry.attributes.position;
  for (let i = 0; i < mp.count; i++) {
    const x = mp.getX(i), y = mp.getY(i), z = mp.getZ(i);
    mp.setY(i, y + Math.sin(z * 4.7 + x * 2) * .025 + Math.cos(x * 12 + z * 8) * .012);
  }
  mattressGeometry.computeVertexNormals();
  const mattress = new THREE.Mesh(mattressGeometry, fabric);
  mattress.name = 'sagging mattress';
  mattress.position.y = -.75;
  mattress.castShadow = mattress.receiveShadow = true;
  bed.add(mattress);
  const blanketGeometry = new THREE.PlaneGeometry(1.72, 1.85, 22, 24);
  const bp = blanketGeometry.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), z = bp.getY(i);
    const edge = Math.max(0, Math.abs(x) - .56);
    const y = -.60 - edge * 1.55 + Math.sin(z * 10 + x * 8) * .042 + Math.sin(x * 23 - z * 6) * .021;
    bp.setXYZ(i, x, y, z - .30);
  }
  blanketGeometry.computeVertexNormals();
  const blanketMaterial = fabric.clone();
  blanketMaterial.side = THREE.DoubleSide;
  const blanket = new THREE.Mesh(blanketGeometry, blanketMaterial);
  blanket.name = 'rumpled draping blanket';
  blanket.castShadow = blanket.receiveShadow = true;
  bed.add(blanket);
  const pillow = new THREE.Mesh(new THREE.SphereGeometry(.45, 12, 7), fabric);
  pillow.name = 'worn collapsed pillow';
  pillow.scale.set(1.05, .20, .57);
  pillow.position.set(-.04, -.55, .86);
  pillow.rotation.y = .14;
  pillow.castShadow = true;
  bed.add(pillow);

  const iv = new THREE.Group();
  iv.name = 'abandoned IV stand';
  iv.position.set(-.55, 0, 9.05);
  group.add(iv);
  rod('IV upright', [0, -1.63, 0], [0, 1.08, 0], .023, paleMetal, iv);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    rod('IV tripod foot', [0, -1.4, 0], [Math.sin(a) * .29, -1.67, Math.cos(a) * .29], .021, iron, iv);
  }
  cable('IV hook', [[-.22, .95, 0], [-.24, 1.13, 0], [0, 1.15, 0], [.27, 1.10, 0], [.27, .96, 0]], .018, paleMetal, iv);
  box('hanging saline bag', [.24, .39, .08], [.24, .70, 0], fabric, iv);
  box('saline label', [.14, .13, .012], [.24, .70, -.05], paper, iv);
  cable('slack IV tube', [[.24,.49,0],[.27,.14,0],[.38,-.36,-.1],[.22,-.94,-.24],[-.28,-1.30,-.32]], .008, paleMetal, iv);

  // A shallow supply cabinet on the opposite side catches the distant light.
  const cabinet = new THREE.Group();
  cabinet.name = 'ward supply cabinet';
  cabinet.position.set(2.28, -.58, 11.20);
  cabinet.rotation.y = -.20;
  group.add(cabinet);
  box('cabinet body', [1.1, 2.18, .54], [0, 0, 0], darkMetal, cabinet);
  for (let i = 0; i < 4; i++) {
    box('cabinet recessed drawer', [1.00, .48, .05], [0, .81 - i * .53, -.30], iron, cabinet);
    box('cabinet metal pull', [.26, .035, .06], [0, .80 - i * .53, -.35], paleMetal, cabinet);
    box('cabinet faded label', [.20, .08, .008], [0, .66 - i * .53, -.331], paper, cabinet);
  }
  for (const x of [-.44, .44]) box('cabinet foot', [.10, .18, .40], [x, -1.16, 0], iron, cabinet);

  // Pipes, sagging wires and debris are actual geometry at different depths.
  rod('ward overhead pipe', [-2.9, 1.77, 6.1], [-2.9, 1.77, 14.4], .045, iron);
  for (const z of [7.0, 9.7, 12.6]) {
    box('pipe bracket', [.14, .19, .08], [-3.01, 1.77, z], darkMetal);
  }
  cable('sagging ceiling wire', [[-2.8,2,6.4],[-1.3,.95,7.3],[.8,.75,8.0],[2.95,1.93,9.4]], .014);
  cable('second broken wire', [[2.9,2,10.6],[1.9,1.18,10.9],[1.44,.25,11.0],[1.56,-.09,11.06]], .010);
  box('old fluorescent housing', [1.45, .10, .23], [.24, 1.94, 12.1], darkMetal);
  const tubeMaterial = new THREE.MeshBasicMaterial({ color: '#426b65' });
  rod('weak fluorescent tube', [-.37,1.86,12.1], [.85,1.86,12.1], .027, tubeMaterial);
  for (let i = 0; i < 8; i++) {
    const sheet = box('ward floor debris', [.23 + (i % 3) * .08, .008, .35], [Math.sin(i * 3.7) * 2.2, -1.69, 7.0 + i * .71], paper);
    sheet.rotation.y = i * 1.73;
  }
  box('ward floor drain', [.55, .015, .42], [.56, -1.685, 9.80], darkMetal);
  for (let i = 0; i < 5; i++) box('drain grille', [.48, .015, .018], [.56, -1.672, 9.65 + i * .075], iron);

  const light = new THREE.PointLight('#7ab7b0', 16, 13, 1.7);
  light.name = 'dim teal light deep behind bars';
  light.position.set(.25, 1.55, 11.6);
  light.castShadow = true;
  light.shadow.mapSize.set(512, 512);
  light.shadow.camera.near = .12;
  light.shadow.camera.far = 13;
  light.shadow.bias = -.001;
  light.shadow.normalBias = .025;
  light.shadow.autoUpdate = false;
  light.shadow.needsUpdate = true;
  group.add(light);
  const bedFill = new THREE.PointLight('#548a81', 6.5, 6, 1.5);
  bedFill.name = 'faint light on abandoned bed';
  bedFill.position.set(-1.1, .6, 7.8);
  group.add(bedFill);
  return { group, light };
}
