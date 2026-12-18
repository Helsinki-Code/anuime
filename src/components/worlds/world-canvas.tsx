import { useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useMemo, Suspense, useLayoutEffect } from "react";
import { AnimationMixer, LoopOnce, LoopRepeat, MathUtils, SRGBColorSpace } from "three";
import type { AnimationAction, Group, Material, Mesh, PerspectiveCamera, Texture } from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

import {
  characterYawLimit,
  fitCharacterToSlot,
  framingCameraFor,
  getCharacterExtents,
  type FramingResult,
  type ScreenRect,
} from "@/lib/anuime/character-framing";
import { worlds, type CharacterCue } from "@/lib/anuime/worlds";
import type { WorldId, WorldTheme } from "@/lib/anuime/worlds";

export interface StageLayout {
  canvas: { width: number; height: number };
  slot: ScreenRect;
  compact: boolean;
}

interface CanvasProps {
  /** Runtime model URL chosen by the stage; null renders scenery only. */
  modelSrc: string | null;
  layout: StageLayout;
  cue: CharacterCue;
  pulse: number;
  onReady: () => void;
  worldId: WorldId;
  theme: WorldTheme;
  animate: boolean;
  quality: "low" | "high";
  onFailure: (reason: string) => void;
  onSlow: () => void;
}

const loopingCues = new Set<CharacterCue>(["idle", "loading"]);
const fadeSeconds = 0.28;

function GraphicsLifecycle({
  onFailure,
  onSlow,
  animate,
}: Pick<CanvasProps, "onFailure" | "onSlow" | "animate">) {
  const gl = useThree((state) => state.gl);
  const sample = useRef({ frames: 0, elapsed: 0, slowWindows: 0 });
  useEffect(() => {
    const lost = (event: Event) => {
      event.preventDefault();
      onFailure("webgl-context-lost");
    };
    gl.domElement.addEventListener("webglcontextlost", lost);
    return () => gl.domElement.removeEventListener("webglcontextlost", lost);
  }, [gl, onFailure]);
  useFrame((_, delta) => {
    if (!animate || delta > 0.5) return;
    const current = sample.current;
    current.frames++;
    current.elapsed += delta;
    if (current.elapsed < 3) return;
    current.slowWindows = current.frames / current.elapsed < 30 ? current.slowWindows + 1 : 0;
    if (current.slowWindows >= 2) onSlow();
    current.frames = 0;
    current.elapsed = 0;
  });
  return null;
}

/** Keeps the default camera in step with the stage's desktop or mobile composition. */
function CameraRig({ compact }: { compact: boolean }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    const settings = framingCameraFor(compact);
    camera.fov = settings.fov;
    camera.position.set(0, 0, settings.distance);
    camera.rotation.set(0, 0, 0);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, compact, invalidate]);
  return null;
}

function Block({
  position,
  scale,
  color,
}: {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
}) {
  return (
    <mesh position={position} scale={scale}>
      <boxGeometry />
      <meshStandardMaterial color={color} roughness={0.65} />
    </mesh>
  );
}

function textureOf(material: Material): Texture | null {
  return "map" in material ? ((material as Material & { map: Texture | null }).map ?? null) : null;
}

/** A model whose declared base-colour texture did not decode renders as a grey statue. */
export function findUntexturedMeshes(root: Group): string[] {
  const missing: string[] = [];
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      const map = textureOf(material);
      if (!map || !map.image) missing.push(mesh.name || material.name || "mesh");
    }
  });
  return missing;
}

function CharacterModel({
  src,
  fit,
  animate,
  onReady,
  onFailure,
  cue,
  pulse,
}: {
  src: string;
  fit: FramingResult;
  animate: boolean;
  onReady: () => void;
  onFailure: (reason: string) => void;
  cue: CharacterCue;
  pulse: number;
}) {
  const { scene, animations } = useGLTF(src, false, false);
  const invalidate = useThree((state) => state.invalidate);
  const model = useMemo(() => {
    const rig = clone(scene) as Group;
    rig.traverse((object) => {
      const mesh = object as Mesh;
      if (!mesh.isMesh) return;
      // Skinned bounds change every frame; the measured envelope already guards framing.
      mesh.frustumCulled = false;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        const map = textureOf(material);
        if (map) {
          map.colorSpace = SRGBColorSpace;
          map.anisotropy = 4;
          map.needsUpdate = true;
        }
      }
    });
    return { rig, mixer: new AnimationMixer(rig) };
  }, [scene]);

  useEffect(() => {
    const missing = findUntexturedMeshes(model.rig);
    if (missing.length) onFailure(`missing-texture:${missing.join(",")}`);
    else onReady();
  }, [model, onFailure, onReady]);

  const actor = useRef<Group>(null);
  const pointer = useRef(0);
  const current = useRef<AnimationAction | null>(null);
  useEffect(() => {
    if (!animate) return;
    const track = (event: PointerEvent) => {
      pointer.current = MathUtils.clamp(
        (event.clientX / window.innerWidth - 0.5) * 2 * characterYawLimit,
        -characterYawLimit,
        characterYawLimit,
      );
    };
    window.addEventListener("pointermove", track);
    return () => window.removeEventListener("pointermove", track);
  }, [animate]);

  useEffect(() => {
    const { mixer } = model;
    const clip = animations.find((item) => item.name === cue);
    const idleClip = animations.find((item) => item.name === "idle");
    if (!clip || !idleClip) return;
    const next = mixer.clipAction(clip);
    if (loopingCues.has(cue)) next.setLoop(LoopRepeat, Infinity);
    else {
      next.setLoop(LoopOnce, 1);
      next.clampWhenFinished = true;
    }
    const previous = current.current;
    next.reset().setEffectiveWeight(1).play();
    if (previous && previous !== next) previous.crossFadeTo(next, fadeSeconds, false);
    current.current = next;
    // Advance one tick so a paused stage still shows the cue's first pose, not the bind pose.
    mixer.update(0);
    invalidate();

    const rest = (event: { action: AnimationAction }) => {
      if (event.action !== next) return;
      const idle = mixer.clipAction(idleClip).setLoop(LoopRepeat, Infinity);
      idle.reset().play();
      next.crossFadeTo(idle, fadeSeconds, false);
      current.current = idle;
    };
    mixer.addEventListener("finished", rest);
    return () => mixer.removeEventListener("finished", rest);
  }, [animations, model, cue, pulse, invalidate]);

  useEffect(
    () => () => {
      model.mixer.stopAllAction();
    },
    [model],
  );

  useFrame((_, delta) => {
    if (!animate || !actor.current) return;
    model.mixer.update(Math.min(delta, 0.065));
    actor.current.rotation.y +=
      (pointer.current - actor.current.rotation.y) * Math.min(1, delta * 5);
  });

  return (
    <group ref={actor} position={fit.position as [number, number, number]} scale={fit.scale}>
      <primitive object={model.rig} />
    </group>
  );
}

/** Modular environment blocking. Detailed art assets are a separate production gate. */
function Environment({
  worldId,
  theme,
  animate,
  floorY,
}: Pick<CanvasProps, "worldId" | "theme" | "animate"> & { floorY: number }) {
  const world = worlds[worldId];
  const colors = world.palettes[theme];
  const lighting = world.lighting[theme];
  const moving = useRef<Group>(null);
  const phase = useRef(0);
  useFrame((_, delta) => {
    if (!animate || !moving.current) return;
    phase.current += Math.min(delta, 0.05);
    moving.current.rotation.y = Math.sin(phase.current * 0.12) * 0.035;
  });
  return (
    <>
      <color attach="background" args={[colors.sky]} />
      <fog attach="fog" args={[colors.sky, 14, 40]} />
      <hemisphereLight args={[lighting.key, colors.structure, lighting.ambient + 0.6]} />
      <ambientLight intensity={0.35} />
      {/* Three-point rig: key from the upper front, a soft fill from the camera side and an
          accent rim so faces stay readable and the silhouette separates from the scenery. */}
      <directionalLight position={[3, 6, 10]} color={lighting.key} intensity={2.6} />
      <directionalLight position={[-5, 2, 8]} color="#ffffff" intensity={1.1} />
      <directionalLight position={[-2, 5, -6]} color={colors.accent} intensity={2} />
      {/* Environment blocking was authored for a floor at y = -2.5; follow the character's feet. */}
      <group position={[0, floorY + 2.5, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.5, 0]}>
          <planeGeometry args={[70, 70]} />
          <meshStandardMaterial color={colors.surface} roughness={0.45} metalness={0.2} />
        </mesh>
        {worldId === "kira" && (
          <>
            {Array.from({ length: 19 }, (_, i) => {
              const height = 2 + ((i * 7) % 9);
              return (
                <group key={i}>
                  <Block
                    position={[(i - 9) * 1.65, height / 2 - 2.5, -12 - (i % 3) * 2]}
                    scale={[1.2, height, 1.4]}
                    color={i % 2 ? colors.structure : colors.surface}
                  />
                  <Block
                    position={[(i - 9) * 1.65, height / 2, -11.25 - (i % 3) * 2]}
                    scale={[0.05, height * 0.6, 0.025]}
                    color={colors.secondary}
                  />
                </group>
              );
            })}
            <Block position={[0, -1.1, -3]} scale={[26, 0.08, 0.08]} color={colors.structure} />
            {[-10, -6, -2, 2, 6, 10].map((x) => (
              <Block
                key={x}
                position={[x, -1.8, -3]}
                scale={[0.08, 1.4, 0.08]}
                color={colors.structure}
              />
            ))}
          </>
        )}
        {worldId === "mochi" && (
          <>
            <mesh position={[5, 4, -13]}>
              <sphereGeometry args={[2, 32, 24]} />
              <meshBasicMaterial color={colors.secondary} />
            </mesh>
            <mesh position={[3, 0.3, -5]}>
              <torusGeometry args={[3.4, 0.18, 12, 48, Math.PI]} />
              <meshStandardMaterial color={colors.structure} />
            </mesh>
            {[-0.4, 6.4].map((x) => (
              <Block
                key={x}
                position={[x, -1.1, -5]}
                scale={[0.36, 2.8, 0.36]}
                color={colors.structure}
              />
            ))}
            <Block position={[-5, -1.1, -2]} scale={[5, 0.18, 2]} color={colors.structure} />
            <group ref={moving}>
              {[0, 1, 2, 3, 4].map((i) => (
                <mesh key={i} position={[i * 2 - 4, 2.5 + Math.sin(i), -5]}>
                  <octahedronGeometry args={[0.16, 0]} />
                  <meshStandardMaterial color={colors.accent} />
                </mesh>
              ))}
            </group>
          </>
        )}
        {worldId === "atlas" && (
          <>
            {[-9, -4, 1, 6, 11].map((x) => (
              <group key={x}>
                <Block position={[x, 1.7, -8]} scale={[0.3, 8.4, 0.5]} color={colors.structure} />
                <Block
                  position={[x + 2.4, 5.8, -8]}
                  scale={[5, 0.3, 0.5]}
                  color={colors.structure}
                />
                <Block position={[x + 2.4, 1, -11]} scale={[3.5, 3, 2]} color={colors.surface} />
                <Block
                  position={[x + 2.4, 1.8, -9.95]}
                  scale={[2.8, 0.08, 0.03]}
                  color={colors.accent}
                />
              </group>
            ))}
            <group ref={moving} position={[5, 0, -4]}>
              <mesh>
                <torusGeometry args={[1.5, 0.24, 8, 24]} />
                <meshStandardMaterial color={colors.structure} metalness={0.6} roughness={0.4} />
              </mesh>
            </group>
          </>
        )}
      </group>
    </>
  );
}

function Scene(props: CanvasProps) {
  const { layout, modelSrc } = props;
  const extents = modelSrc ? getCharacterExtents(modelSrc) : null;
  const fit = useMemo(() => {
    if (!extents) return null;
    return fitCharacterToSlot({
      extents,
      canvas: layout.canvas,
      slot: layout.slot,
      camera: framingCameraFor(layout.compact),
    });
  }, [extents, layout]);
  // Without a measured model the floor sits just below the slot.
  const floorY =
    fit?.floorY ??
    (() => {
      const camera = framingCameraFor(layout.compact);
      const half = camera.distance * Math.tan((camera.fov * Math.PI) / 360);
      const bottom = layout.slot.top + layout.slot.height;
      return (1 - (2 * bottom) / layout.canvas.height) * half;
    })();
  return (
    <>
      <CameraRig compact={layout.compact} />
      <GraphicsLifecycle
        onFailure={props.onFailure}
        onSlow={props.onSlow}
        animate={props.animate}
      />
      <Environment
        worldId={props.worldId}
        theme={props.theme}
        animate={props.animate}
        floorY={floorY}
      />
      {modelSrc && fit ? (
        <Suspense fallback={null}>
          <CharacterModel
            src={modelSrc}
            fit={fit}
            animate={props.animate}
            onReady={props.onReady}
            onFailure={props.onFailure}
            cue={props.cue}
            pulse={props.pulse}
          />
        </Suspense>
      ) : null}
    </>
  );
}

export default function WorldCanvas(props: CanvasProps) {
  const camera = framingCameraFor(props.layout.compact);
  return (
    <Canvas
      camera={{ position: [0, 0, camera.distance], fov: camera.fov, near: 0.1, far: 80 }}
      dpr={props.quality === "low" ? 1 : [1, 1.5]}
      frameloop={props.animate ? "always" : "demand"}
      gl={{ alpha: false, antialias: props.quality === "high", powerPreference: "low-power" }}
      fallback={null}
    >
      <Scene {...props} />
    </Canvas>
  );
}
