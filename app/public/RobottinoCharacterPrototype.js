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
  let blinkTimer = 0, blinkAmount = 0;
  const motionAliases = { walking: "walk", yes: "nod", bravo: "wave", hug: "idle", sitting: "idle" };
  const expressionAliases = {
    felice: "happy", calmo: "neutral", sorpreso: "surprised",
    triste: "sad", ascolta: "curious", parla: "happy",
    felicita: "happy", curiosita: "curious", sorpresa: "surprised",
    pensiero: "thinking", sonno: "sleepy", ascolto: "curious",
    comprensione: "happy", tristezza: "sad"
  };
  function setExpression(name) {
    expression = expressionAliases[name] || name || "neutral";
    const eyeScale = expression === "surprised" ? 1.35 : expression === "sleepy" ? 0.58 : expression === "sad" ? 0.82 : 1;
    eyes.forEach(e => e.scale.y = 0.125 * eyeScale);
    eyeMat.color.set(expression === "sad" ? 0x7d91d8 : expression === "happy" ? 0x82a8ff : 0x9294ff);
  }
  function play(name) {
    motion = motionAliases[name] || name || "idle";
    if (!["idle","wave","walk","dance","jump","nod","no","bow"].includes(motion)) motion = "idle";
  }
  function update(dt = 0) {
    const step = Math.min(Math.max(dt,0),0.05);
    elapsed += step;
    blinkTimer += step;
    if (blinkTimer > 3.2 + (Math.sin(elapsed*0.37)+1)*1.3) { blinkAmount = 0.18; blinkTimer = 0; }
    blinkAmount = Math.max(0, blinkAmount - step*3.8);
    const blinkScale = 1 - blinkAmount;
    const sway = Math.sin(elapsed*2.2);
    torso.position.y = 0.05 + Math.sin(elapsed*2.4)*0.025 + (motion === "jump" ? Math.abs(Math.sin(elapsed*4))*0.22 : 0);
    head.rotation.set(0, 0, Math.sin(elapsed*1.1)*0.035);
    arms[0].rotation.z = motion === "wave" ? Math.sin(elapsed*7)*0.55 : motion === "dance" ? Math.sin(elapsed*4)*0.38 : motion === "bow" ? 0.32 : sway*0.035;
    arms[1].rotation.z = motion === "wave" ? -Math.sin(elapsed*7)*0.55 : motion === "dance" ? -Math.sin(elapsed*4)*0.38 : motion === "bow" ? -0.32 : -sway*0.035;
    const walking = motion === "walk" || motion === "dance";
    legs[0].rotation.x = walking ? Math.sin(elapsed*(motion === "dance" ? 4 : 6))*0.42 : 0;
    legs[1].rotation.x = walking ? -Math.sin(elapsed*(motion === "dance" ? 4 : 6))*0.42 : 0;
    if (motion === "nod" || motion === "no") head.rotation.x = Math.sin(elapsed*(motion === "no" ? 5 : 4))*(motion === "no" ? 0.12 : 0.18);
    if (motion === "bow") head.rotation.x = 0.22;
    eyes.forEach(e => e.scale.y = Math.max(0.008, 0.125 * blinkScale * (expression === "surprised" ? 1.35 : expression === "sleepy" ? 0.58 : expression === "sad" ? 0.82 : 1)));
  }
  setExpression("neutral");
  return { group, update, setExpression, play, parts: { torso, head, arms, legs }, getState: () => ({ motion, expression }) };
}
