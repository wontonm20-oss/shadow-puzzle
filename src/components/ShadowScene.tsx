'use client';

import { useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';

export type ObjectType =
  | 'cube'
  | 'sphere'
  | 'torus'
  | 'torusknot'
  | 'cone'
  | 'cylinder'
  | 'heart'
  | 'star'
  | 'chair'
  | 'fish';

interface ShadowSceneProps {
  objectType: ObjectType;
  onRotate?: () => void;
}

function createHeartShape(): THREE.Shape {
  const shape = new THREE.Shape();
  const x = 0, y = 0;
  shape.moveTo(x, y + 0.25);
  shape.bezierCurveTo(x, y + 0.25, x - 0.1, y + 0.5, x - 0.3, y + 0.5);
  shape.bezierCurveTo(x - 0.7, y + 0.5, x - 0.7, y, x - 0.7, y);
  shape.bezierCurveTo(x - 0.7, y - 0.3, x - 0.5, y - 0.55, x, y - 0.75);
  shape.bezierCurveTo(x + 0.5, y - 0.55, x + 0.7, y - 0.3, x + 0.7, y);
  shape.bezierCurveTo(x + 0.7, y, x + 0.7, y + 0.5, x + 0.3, y + 0.5);
  shape.bezierCurveTo(x + 0.1, y + 0.5, x, y + 0.25, x, y + 0.25);
  return shape;
}

function createStarShape(): THREE.Shape {
  const shape = new THREE.Shape();
  const outerRadius = 0.6;
  const innerRadius = 0.25;
  const spikes = 5;
  for (let i = 0; i < spikes * 2; i++) {
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function buildObject(type: ObjectType, scene: THREE.Scene): THREE.Object3D {
  const group = new THREE.Group();

  // Shadow-only material trick: render in depth pass (shadow) but invisible to camera
  // We use a custom material that writes to depth but discards color
  const invisibleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const addMesh = (geo: THREE.BufferGeometry, mat = invisibleMat) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    group.add(mesh);
    return mesh;
  };

  switch (type) {
    case 'cube': {
      addMesh(new THREE.BoxGeometry(1.2, 1.2, 1.2));
      break;
    }
    case 'sphere': {
      addMesh(new THREE.SphereGeometry(0.7, 32, 32));
      break;
    }
    case 'torus': {
      addMesh(new THREE.TorusGeometry(0.55, 0.22, 16, 48));
      break;
    }
    case 'torusknot': {
      addMesh(new THREE.TorusKnotGeometry(0.4, 0.14, 80, 16));
      break;
    }
    case 'cone': {
      addMesh(new THREE.ConeGeometry(0.7, 1.4, 4));
      break;
    }
    case 'cylinder': {
      addMesh(new THREE.CylinderGeometry(0.4, 0.4, 1.4, 32));
      break;
    }
    case 'heart': {
      const extrudeSettings = { depth: 0.4, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4 };
      addMesh(new THREE.ExtrudeGeometry(createHeartShape(), extrudeSettings));
      group.children[0].position.z = -0.2;
      break;
    }
    case 'star': {
      const starSettings = { depth: 0.35, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 };
      addMesh(new THREE.ExtrudeGeometry(createStarShape(), starSettings));
      group.children[0].position.z = -0.175;
      break;
    }
    case 'chair': {
      // Seat
      const seat = addMesh(new THREE.BoxGeometry(1.0, 0.1, 0.9));
      seat.position.set(0, 0.4, 0);
      // Back
      const back = addMesh(new THREE.BoxGeometry(1.0, 0.8, 0.1));
      back.position.set(0, 0.85, -0.4);
      // 4 Legs
      const legPositions = [[-0.4, -0.05, 0.35], [0.4, -0.05, 0.35], [-0.4, -0.05, -0.35], [0.4, -0.05, -0.35]] as const;
      for (const [lx, ly, lz] of legPositions) {
        const leg = addMesh(new THREE.BoxGeometry(0.1, 0.9, 0.1));
        leg.position.set(lx, ly, lz);
      }
      break;
    }
    case 'fish': {
      // Body (ellipsoid via scaled sphere)
      const body = addMesh(new THREE.SphereGeometry(0.5, 24, 16));
      body.scale.set(1.4, 0.7, 0.7);
      // Tail
      const tailGeo = new THREE.ConeGeometry(0.35, 0.5, 3);
      const tail = addMesh(tailGeo);
      tail.rotation.z = Math.PI / 2;
      tail.position.set(-0.8, 0, 0);
      // Fin
      const finGeo = new THREE.ConeGeometry(0.18, 0.35, 3);
      const fin = addMesh(finGeo);
      fin.rotation.z = Math.PI;
      fin.position.set(0.1, 0.4, 0);
      break;
    }
  }

  group.castShadow = true;
  scene.add(group);
  return group;
}

export default function ShadowScene({ objectType, onRotate }: ShadowSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    objectGroup: THREE.Object3D | null;
    animFrameId: number;
  } | null>(null);

  const isDragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });

  const handlePointerDown = useCallback((e: PointerEvent) => {
    isDragging.current = true;
    lastPos.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, []);

  const handlePointerMove = useCallback((e: PointerEvent) => {
    if (!isDragging.current || !sceneRef.current?.objectGroup) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    lastPos.current = { x: e.clientX, y: e.clientY };

    const group = sceneRef.current.objectGroup;
    group.rotation.y += dx * 0.012;
    group.rotation.x += dy * 0.012;
    onRotate?.();
  }, [onRotate]);

  const handlePointerUp = useCallback(() => {
    isDragging.current = false;
  }, []);

  useEffect(() => {
    if (!mountRef.current) return;

    const container = mountRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0d0d2b);

    // Gradient fog for depth
    scene.fog = new THREE.Fog(0x0d0d2b, 20, 40);

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 6, 8);
    camera.lookAt(0, 0, 0);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0x1a1a3e, 2.0);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 6);
    dirLight.position.set(2, 8, 3);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.1;
    dirLight.shadow.camera.far = 30;
    dirLight.shadow.camera.left = -5;
    dirLight.shadow.camera.right = 5;
    dirLight.shadow.camera.top = 5;
    dirLight.shadow.camera.bottom = -5;
    dirLight.shadow.bias = -0.001;
    dirLight.shadow.normalBias = 0.02;
    scene.add(dirLight);

    // Subtle fill light
    const fillLight = new THREE.PointLight(0x4040ff, 1.5, 20);
    fillLight.position.set(-4, 3, -2);
    scene.add(fillLight);

    // Ground plane
    const groundGeo = new THREE.PlaneGeometry(20, 20);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0a0a1e,
      roughness: 0.9,
      metalness: 0.1,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.5;
    ground.receiveShadow = true;
    scene.add(ground);

    // Grid lines on ground for visual depth cue
    const gridHelper = new THREE.GridHelper(20, 20, 0x1a1a4e, 0x1a1a4e);
    gridHelper.position.y = -1.49;
    scene.add(gridHelper);

    // Build the 3D object
    const objectGroup = buildObject(objectType, scene);
    objectGroup.position.y = 0;

    // Animate
    let animFrameId = 0;
    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      // Gentle auto-rotation when not dragging
      if (!isDragging.current && objectGroup) {
        objectGroup.rotation.y += 0.003;
      }
      renderer.render(scene, camera);
    };
    animate();

    sceneRef.current = { renderer, scene, camera, objectGroup, animFrameId };

    // Resize handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Pointer events
    const el = renderer.domElement;
    el.addEventListener('pointerdown', handlePointerDown);
    el.addEventListener('pointermove', handlePointerMove);
    el.addEventListener('pointerup', handlePointerUp);
    el.addEventListener('pointercancel', handlePointerUp);

    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', handleResize);
      el.removeEventListener('pointerdown', handlePointerDown);
      el.removeEventListener('pointermove', handlePointerMove);
      el.removeEventListener('pointerup', handlePointerUp);
      el.removeEventListener('pointercancel', handlePointerUp);
      renderer.dispose();
      if (container.contains(el)) container.removeChild(el);
      sceneRef.current = null;
    };
  }, [objectType, handlePointerDown, handlePointerMove, handlePointerUp]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full touch-none select-none cursor-grab active:cursor-grabbing"
      style={{ touchAction: 'none' }}
    />
  );
}
