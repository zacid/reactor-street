import * as THREE from 'three/webgpu';
export const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, lerp = (a, b, k) => a + (b - a) * k;
export const rand = (a, b) => a + Math.random() * (b - a), pick = (l) => l[(Math.random() * l.length) | 0], near = (dt, k) => 1 - Math.exp(-dt * k), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(1), Y = V(0, 1), Z = V(0, 0, 1), turn = (axis, a) => new THREE.Quaternion().setFromAxisAngle(axis, a);
