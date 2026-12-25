/**
 * Robottino Adult – nuovo personaggio 3D (prototipo isolato)
 * Procedural Three.js rig. Non modifica il personaggio di produzione.
 * API: createRobottinoCharacter(THREE, options) -> { group, update, setExpression, play }
 */
export function createRobottinoCharacter(THREE, options = {}) {
  const group = new THREE.Group();
  group.name = "RobottinoAdult_NewCharacter";
  const mat = (color, roughness = 0.45, emissive = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, emissive, emissiveIntensity: 0.12 });
  const shell = mat(options.shellColor ?? 0xf3f2f0);
  const dark = mat(0x303747, 0.35);
  const screen = mat(0xfafaff, 0.2, 0x7777aa);
  const eyeMat = mat(options.eyeColor ?? 0x9294ff, 0.25, 0x9294ff);
  const cyan = mat(options.accentColor ?? 0x65e9e7, 0.3, 0x65e9e7);
  const sphere = new THREE.SphereGeometry(1, 24, 18);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const capsule = THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(1, 1, 4, 12) : sphere;
  const mesh = (parent, geo, material, name, pos, scale) => {
    const m = new THREE.Mesh(geo, material); m.name = name;
    m.position.set(...pos); m.scale.set(...scale); m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  };
  const torso = new THREE.Group(); torso.name = "TorsoPivot"; torso.position.y = 0.05; group.add(torso);
  mesh(torso, capsule, shell, "BodyShell", [0,-0.28,0], [0.48,0.53,0.34]);
  mesh(torso, box, dark, "ChestBezel", [0,-0.18,0.315], [0.42,0.31,0.045]);
  mesh(torso, sphere, cyan, "ChestCore", [0,-0.18,0.35], [0.075,0.075,0.025]);
  const head = new THREE.Group(); head.name = "HeadPivot"; head.position.set(0,0.62,0.02); torso.add(head);
  mesh(head, sphere, shell, "HeadShell", [0,0,0], [0.69,0.59,0.48]);
  mesh(head, box, dark, "FaceBezel", [0,-0.035,0.405], [1.12,0.76,0.12]);
  mesh(head, box, screen, "FaceScreen", [0,-0.035,0.472], [1.035,0.675,0.025]);
  const eyes = [];
  for (const x of [-0.235,0.235]) {
    const eye = mesh(head, sphere, eyeMat, x < 0 ? "LeftEye" : "RightEye", [x,0.02,0.5], [0.085,0.125,0.035]);
    eyes.push(eye);
  }
  const arms = [], legs = [];
  for (const side of [-1,1]) {
    const arm = new THREE.Group(); arm.name = side < 0 ? "LeftArmPivot" : "RightArmPivot";
    arm.position.set(side*0.49,-0.05,0); torso.add(arm);
    mesh(arm,sphere,shell,"Shoulder",[0,0,0],[0.18,0.18,0.18]);
    mesh(arm,capsule,shell,"Arm",[side*0.035,-0.22,0],[0.16,0.24,0.16]);
    mesh(arm,sphere,shell,"Hand",[side*0.04,-0.43,0.04],[0.16,0.14,0.15]); arms.push(arm);
    const leg = new THREE.Group(); leg.name = side < 0 ? "LeftLegPivot" : "RightLegPivot";
    leg.position.set(side*0.23,-0.62,0); torso.add(leg);
    mesh(leg,capsule,shell,"Leg",[0,-0.16,0],[0.18,0.25,0.18]);
    mesh(leg,sphere,dark,"Foot",[0,-0.36,0.1],[0.22,0.13,0.29]); legs.push(leg);
  }
  let elapsed = 0, motion = "idle", expression = "neutral";
  function setExpression(name) {
    expression = name;
    const eyeScale = name === "surprised" ? 1.35 : name === "sleepy" ? 0.55 : 1;
    eyes.forEach(e => e.scale.y = 0.125 * eyeScale);
  }
  function play(name) { motion = name || "idle"; }
  function update(dt = 0) {
    elapsed += Math.min(Math.max(dt,0),0.05);
    const wave = Math.sin(elapsed*2.2);
    torso.position.y = 0.05 + Math.sin(elapsed*2.4)*0.025;
    head.rotation.z = Math.sin(elapsed*1.1)*0.035;
    arms[0].rotation.z = (motion === "wave" ? Math.sin(elapsed*7)*0.55 : wave*0.035);
    arms[1].rotation.z = motion === "wave" ? -Math.sin(elapsed*7)*0.55 : -wave*0.035;
    legs[0].rotation.x = motion === "walk" ? Math.sin(elapsed*6)*0.42 : 0;
    legs[1].rotation.x = motion === "walk" ? -Math.sin(elapsed*6)*0.42 : 0;
    if (motion === "nod") head.rotation.x = Math.sin(elapsed*4)*0.18;
  }
  return { group, update, setExpression, play, parts: { torso, head, arms, legs } };
}
