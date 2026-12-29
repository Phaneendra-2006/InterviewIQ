import React, { useEffect, useRef, useState } from "react";
import * as T from "three";
export type SpeechClock = {
  text: string;
  at: number;
  offset: number;
  playing: boolean;
};
export function pose(c: SpeechClock, now: number) {
  if (!c.playing) return [0, 1];
  const i = c.offset + Math.floor((now - c.at) / 77);
  const ch = c.text[i] || " ";
  if (/[mbp\s.,!?:;]/i.test(ch)) return [0, 1];
  if (/[ouw]/i.test(ch)) return [0.55, 0.64];
  if (/[iey]/i.test(ch)) return [0.38, 1.11];
  return [/[a]/i.test(ch) ? 0.95 : 0.26, 0.97];
}
export default function Host3D({
  clock,
  female,
}: {
  clock: React.MutableRefObject<SpeechClock>;
  female: boolean;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const [fallback, fail] = useState(false);
  useEffect(() => {
    const el = holder.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      fail(true);
      return;
    }
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(30, 1, 0.1, 40);
    cam.position.set(0, -0.34, 8.2);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    el.appendChild(renderer.domElement);
    const resize = () => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!h || !w) return;
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    const head = new T.Group();
    scene.add(head);
    const skin = 0xd98e65,
      hair = 0x251b28,
      ink = 0x211831,
      coat = female ? 0x473867 : 0x243455;
    const sphere = new T.SphereGeometry(1, 48, 32);
    function mesh(
      parent: T.Object3D,
      geo: T.BufferGeometry,
      color: number,
      x = 0,
      y = 0,
      z = 0,
    ) {
      const m = new T.Mesh(
        geo,
        new T.MeshStandardMaterial({
          color,
          roughness: 0.67,
          side: T.DoubleSide,
        }),
      );
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    }
    function oval(
      parent: T.Object3D,
      color: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      rot = 0,
    ) {
      const m = mesh(parent, sphere, color, x, y, z);
      m.scale.set(w, h, d);
      m.rotation.z = rot;
      return m;
    }
    function line(
      parent: T.Object3D,
      color: number,
      r: number,
      points: number[][],
    ) {
      return mesh(
        parent,
        new T.TubeGeometry(
          new T.CatmullRomCurve3(
            points.map(([x, y, z]) => new T.Vector3(x, y, z)),
          ),
          32,
          r,
          8,
          false,
        ),
        color,
      );
    }
    function panel(coords: number[][], color: number) {
      const g = new T.BufferGeometry();
      g.setAttribute(
        "position",
        new T.Float32BufferAttribute(coords.flat(), 3),
      );
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.computeVertexNormals();
      mesh(scene, g, color);
    }
    oval(scene, coat, 0, -2.57, 0, 2.05, 1.23, 0.87);
    oval(scene, skin, 0, -1.24, 0, 0.45, 0.72, 0.45);
    panel(
      [
        [-0.59, -1.46, 0.46],
        [0.59, -1.46, 0.46],
        [0.43, -2.8, 0.94],
        [-0.43, -2.8, 0.94],
      ],
      0xe2e6f7,
    );
    for (const s of [-1, 1]) {
      panel(
        [
          [s * 0.46, -1.22, 0.5],
          [s * 0.96, -1.57, 0.66],
          [s * 0.77, -1.85, 0.83],
          [0, -2.78, 0.98],
        ],
        female ? 0x66508b : 0x354b72,
      );
      panel(
        [
          [s * 0.44, -1.24, 0.55],
          [0, -1.59, 0.7],
          [s * 0.27, -1.9, 0.83],
          [s * 0.57, -1.53, 0.72],
        ],
        0xffffff,
      );
    }
    if (!female) {
      oval(scene, 0x6358b8, 0, -1.74, 0.77, 0.156, 0.16, 0.08);
      panel(
        [
          [-0.08, -1.82, 0.81],
          [0.08, -1.82, 0.81],
          [0.2, -2.8, 1],
          [-0.2, -2.8, 1],
        ],
        0x51469c,
      );
    }
    const face = sphere.clone(),
      pos = face.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      pos.setX(i, pos.getX(i) * (1 + Math.min(0, y) * 0.17));
      if (pos.getZ(i) > 0) pos.setZ(i, Math.pow(pos.getZ(i), 0.64));
    }
    face.computeVertexNormals();
    const skull = mesh(head, face, skin);
    skull.scale.set(0.993, 1.2, 0.95);
    oval(head, hair, 0, 0.44, -0.19, 1.08, 0.98, 0.99);
    if (female) oval(head, hair, 0, -0.31, -0.6, 1.23, 1.65, 0.65);
    const eyes: T.Group[] = [];
    for (const s of [-1, 1]) {
      oval(head, skin, s * 0.968, -0.08, 0, 0.19, 0.295, 0.175);
      oval(head, 0xb66353, s * 1.003, -0.085, 0.148, 0.09, 0.165, 0.043);
      if (female)
        oval(head, 0xffcc79, s * 1.018, -0.32, 0.12, 0.067, 0.077, 0.058);
      oval(head, hair, s * 0.923, 0.44, 0.18, 0.123, 0.5, 0.24, s * 0.16);
      const eye = new T.Group();
      head.add(eye);
      eyes.push(eye);
      eye.position.set(0.415 * s, 0.03, 0.89);
      eye.rotation.y = s * 0.26;
      oval(eye, 0xfff7ec, 0, 0, 0, 0.226, 0.151, 0.072);
      oval(eye, 0x513126, -s * 0.018, 0, 0.064, 0.108, 0.127, 0.026);
      oval(eye, 0x160f21, -s * 0.018, 0.005, 0.084, 0.073, 0.09, 0.014);
      oval(
        eye,
        0xffffff,
        -s * 0.018 - 0.035,
        0.052,
        0.099,
        0.024,
        0.024,
        0.007,
      );
      line(eye, hair, 0.016, [
        [-0.222, 0.015, 0],
        [-0.12, 0.125, 0.04],
        [0.05, 0.15, 0.045],
        [0.22, 0.03, 0.01],
      ]);
      line(head, hair, 0.038, [
        [s * 0.209, 0.303, 0.933],
        [s * 0.438, 0.367, 0.87],
        [s * 0.667, 0.297, 0.746],
      ]);
      const rim = mesh(
        head,
        new T.TorusGeometry(0.316, 0.017, 10, 64),
        0x39273a,
        s * 0.409,
        0.035,
        1.014,
      );
      rim.scale.set(1.08, 0.86, 1);
      rim.rotation.y = s * 0.19;
      line(head, 0x39273a, 0.02, [
        [s * 0.742, 0.06, 0.96],
        [s * 0.886, 0.094, 0.61],
        [s * 1.01, 0.09, 0.1],
      ]);
    }
    line(head, 0x39273a, 0.022, [
      [-0.081, 0.054, 1.07],
      [0, 0.078, 1.085],
      [0.081, 0.054, 1.07],
    ]);
    oval(head, skin, 0, -0.136, 0.943, 0.103, 0.21, 0.087);
    oval(head, 0xe19a73, 0, -0.269, 1, 0.151, 0.104, 0.122);
    oval(head, hair, -0.23, 1.029, 0.456, 0.817, 0.347, 0.547, 0.249);
    oval(head, hair, 0.661, 0.925, 0.383, 0.359, 0.251, 0.44, -0.52);
    for (let i = 0; i < 6; i++)
      oval(
        head,
        0x302330,
        -0.684 + i * 0.163,
        1.03 + 0.07 * i,
        0.671,
        0.29,
        0.103,
        0.22,
        0.43,
      );
    const jaw = new T.Group();
    head.add(jaw);
    jaw.position.set(0, -0.565, 0.898);
    const lip = female ? 0x9c3743 : 0x924538;
    const gap = oval(jaw, 0x451e2c, 0, 0, 0, 0.302, 0.04, 0.026);
    const teeth = oval(jaw, 0xfff3e7, 0, 0, 0.023, 0.232, 0.023, 0.008);
    const bottom = line(jaw, lip, 0.027, [
      [-0.3, 0.018, 0],
      [-0.16, -0.041, 0.028],
      [0, -0.056, 0.03],
      [0.16, -0.041, 0.028],
      [0.3, 0.018, 0],
    ]);
    line(jaw, lip, 0.021, [
      [-0.3, 0.02, 0],
      [-0.125, 0.028, 0.028],
      [0, 0.015, 0.03],
      [0.125, 0.028, 0.028],
      [0.3, 0.02, 0],
    ]);
    scene.add(new T.HemisphereLight(0xfffaff, 0xffdddb, 1.5));
    for (const [x, y, z, c, p] of [
      [-3, 5, 5, 0xffefdd, 2.05],
      [4, 1, 3, 0xc8dbff, 0.88],
      [1, 4, -3, 0xeadeff, 3],
    ]) {
      const l = new T.DirectionalLight(c, p);
      l.position.set(x, y, z);
      scene.add(l);
    }
    let amount = 0,
      frame = 0,
      last = 0;
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      if (now - last < 32 || !el.clientWidth) return;
      last = now;
      const [target, width] = pose(clock.current, now);
      amount += (target - amount) * 0.49;
      jaw.scale.x += (width - jaw.scale.x) * 0.36;
      gap.scale.y = 0.026 + 0.067 * amount;
      gap.position.y = -0.005 - 0.061 * amount;
      teeth.visible = amount > 0.24;
      bottom.scale.y = 1 + amount * 1.28;
      bottom.position.y = -0.035 * amount;
      head.rotation.y = 0.032 * Math.sin(now * 0.00097);
      head.rotation.x = 0.018 * Math.sin(now * 0.0013) + 0.016 * amount;
      const blink = now % 4780;
      for (const e of eyes)
        e.scale.y = blink < 155 ? Math.max(0.05, Math.abs(blink - 77) / 77) : 1;
      renderer.render(scene, cam);
    }
    draw(performance.now());
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [female]);
  return (
    <div className="threeHost" ref={holder}>
      {fallback && <span>Audio interview · 3D unavailable</span>}
    </div>
  );
}

