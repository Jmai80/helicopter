import * as THREE from 'three';

/* Räddningshelikoptern. Medarna står en meter under mitten. Nosen pekar mot +z. */
export class Helicopter {
  constructor(scene) {
    this.scene = scene; this.mesh = new THREE.Group(); this.rotorSpeed = 8;
    const mat = (f, extra) => new THREE.MeshLambertMaterial({ color: f, ...extra });
    const gul = mat(0xffc814), bla = mat(0x1c3f6e), gra = mat(0x3a4048), ruta = new THREE.MeshPhongMaterial({ color: 0x24435e, specular: 0xbfe6ff, shininess: 120 });
    const del = (geo, m, x, y, z, f = this.mesh) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); f.add(o); return o; };
    del(new THREE.SphereGeometry(1, 18, 12).scale(.95, .85, 1.75), gul, 0, .15, .2);
    del(new THREE.SphereGeometry(1, 18, 12).scale(.84, .72, 1.1), ruta, 0, .34, .98);
    del(new THREE.BoxGeometry(1.94, .2, 1.9), bla, 0, -.05, -.1);
    del(new THREE.BoxGeometry(.8, .42, 1.5), gra, 0, .98, -.25);
    const bom = del(new THREE.CylinderGeometry(.16, .38, 3.6, 10), gul, 0, .42, -3); bom.rotation.x = -Math.PI / 2;
    del(new THREE.BoxGeometry(.12, 1.25, .75), bla, 0, .95, -4.75).rotation.x = -.35;
    del(new THREE.BoxGeometry(1.7, .08, .42), bla, 0, .45, -4.1);
    for (const s of [-1, 1]) {
      del(new THREE.CylinderGeometry(.07, .07, 3, 6), gra, s * .85, -.93, .1).rotation.x = Math.PI / 2;
      for (const z of [-.7, .8]) del(new THREE.CylinderGeometry(.05, .05, .6, 5), gra, s * .72, -.67, z).rotation.z = s * .4;
      for (const [b, h] of [[.02, .62], [.02, .2]]) del(new THREE.BoxGeometry(b, h, h > .3 ? .2 : .62), mat(0xffffff), s * .955, .2, -.35);
    }
    del(new THREE.CylinderGeometry(.09, .09, .5, 8), gra, 0, 1.35, -.2);
    this.mainRotor = new THREE.Group(); this.mainRotor.position.set(0, 1.62, -.2); this.mesh.add(this.mainRotor);
    for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.rotation.y = i * Math.PI / 2; del(new THREE.BoxGeometry(3.6, .05, .24), gra, 1.8, 0, 0, p); this.mainRotor.add(p); }
    this.disk = del(new THREE.CircleGeometry(3.6, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x223, transparent: true, opacity: .13, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0, this.mainRotor);
    this.tailRotor = new THREE.Group(); this.tailRotor.position.set(.2, 1.15, -4.85); this.mesh.add(this.tailRotor);
    for (let i = 0; i < 2; i++) del(new THREE.BoxGeometry(.04, 1.5, .12), gra, 0, 0, 0, this.tailRotor).rotation.x = i * Math.PI / 2;
    this.ljusRod = del(new THREE.SphereGeometry(.09, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff3020 }), 0, 1.6, -4.9);
    // Strålkastare. Finns alltid men lyser bara på natten.
    this.lampa = new THREE.SpotLight(0xfff3d0, 0, 150, .42, .5, 1.1); this.lampa.position.set(0, -.6, 1.2); this.lampa.target.position.set(0, -14, 13); this.mesh.add(this.lampa, this.lampa.target);

    // Vinschlina och vattentunna hänger rakt ner, oberoende av lutningen
    this.lina = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 5).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ color: 0x20242a })); this.lina.visible = false;
    this.tunna = new THREE.Group(); del(new THREE.CylinderGeometry(1, .75, 1.5, 12), mat(0xff6a1a), 0, 0, 0, this.tunna);
    this.vattenyta = del(new THREE.CircleGeometry(.93, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4bb7e8 }), 0, .77, 0, this.tunna); this.tunna.visible = false;
    // Skugga och landningsring på marken, så att man ser var man är
    this.skugga = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    scene.add(this.mesh, this.lina, this.tunna, this.skugga);
    this.gung = new THREE.Vector2(); this.linlangd = 0;
  }
  update(dt, s, env, t) {
    this.mesh.position.copy(s.position); this.mesh.rotation.set(s.rotation.x, s.rotation.y, s.rotation.z, 'YXZ');
    this.rotorSpeed += ((s.motor ? 16 + s.throttle * 16 : 0) - this.rotorSpeed) * Math.min(1, dt * 1.6);
    this.mainRotor.rotation.y += this.rotorSpeed * dt; this.tailRotor.rotation.x += this.rotorSpeed * 1.7 * dt; this.disk.visible = this.rotorSpeed > 12;
    this.ljusRod.visible = t % 1 < .5;
    const y = env.yta(s.position.x, s.position.z, s.position.y).y, h = s.position.y - y;
    this.skugga.position.set(s.position.x, y + .16, s.position.z); this.skugga.scale.setScalar(1 + h * .012); this.skugga.material.opacity = Math.max(.14, .4 - h * .004);
    // linans gungning följer farten
    this.gung.x += (-s.velocity.x * .09 - this.gung.x) * Math.min(1, dt * 2.5); this.gung.y += (-s.velocity.z * .09 - this.gung.y) * Math.min(1, dt * 2.5);
    const L = this.tunna.visible ? 6 : this.linlangd; this.lina.visible = L > .1 && this.mesh.visible;
    if (this.lina.visible) {
      this.lina.position.set(s.position.x, s.position.y - .8, s.position.z);
      const ner = new THREE.Vector3(this.tunna.visible ? this.gung.x : 0, -L, this.tunna.visible ? this.gung.y : 0);
      this.lina.scale.y = ner.length(); this.lina.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), ner.clone().normalize());
      this.tunna.position.copy(this.lina.position).add(ner);
    }
  }
}
