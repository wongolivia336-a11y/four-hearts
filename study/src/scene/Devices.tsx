import { Html, RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Matrix4, Mesh, MeshStandardMaterial } from "three";
import { phoneApps } from "../data/links";
import { Hotspot } from "../interaction/Hotspot";
import { useFocusedRoom } from "../interaction/studyStore";
import { useLanguage, type Language } from "../i18n";
import { DESK_TOP_Y, layout } from "./layout";
import { makeAppScreen, makeSiteScreen } from "./theme";
import { useLocalizedCanvasTexture } from "./useLocalizedCanvasTexture";
import { LaptopDesktop, SCREEN_HEIGHT, SCREEN_WIDTH } from "./LaptopDesktop";
import { eachChiselMaterial, useChiselModelNode } from "./chiselModelNodes";
import {
  makeChiselKeyboardTexture,
  makeMacintoshBadgeTexture,
} from "./chiselArtDirection";
import { disposeSurfaceMaps, makeAgedABS, makeSatinMetal } from "./textures";

const makePhoneScreen = (language: Language) => makeAppScreen(phoneApps, language);

// Drei mounts the interactive DOM next to the canvas. Keep its outer anchor
// at the canvas origin so only one transform projects the desktop.
const canvasOrigin = [0, 0];
const atOrigin = () => canvasOrigin;

// Some mobile compositors parse matrix3d but draw only its affine part.
// A horizontal perspective divide should halve the desktop's measured width.
function supportsPerspective(node: HTMLDivElement) {
  node.style.transform = `matrix3d(1,0,0,${1 / SCREEN_WIDTH},0,1,0,0,0,0,1,0,0,0,0,1)`;
  return Math.abs(node.getBoundingClientRect().width - SCREEN_WIDTH / 2) < 1;
}

function desktopTransform(projection: Matrix4, near: number, perspective: boolean) {
  const m = projection.elements;
  const w = m[15], dx = m[3] * SCREEN_WIDTH, dy = m[7] * SCREEN_HEIGHT;
  if (w + Math.min(0, dx) + Math.min(0, dy) <= near) return "scale(0)";
  if (perspective) {
    // Project a flat DOM plane, normalizing the top-left corner to w = 1.
    return `matrix3d(${m[0] / w},${m[1] / w},0,${m[3] / w},${m[4] / w},${m[5] / w},0,${m[7] / w},0,0,1,0,${m[12] / w},${m[13] / w},0,1)`;
  }

  // On a 2D compositor, anchor the desktop at the projected glass centre.
  // Using the farthest corner's depth for both axes moves every corner
  // inward along its ray to the centre, keeping every control on the glass.
  const x = SCREEN_WIDTH / 2, y = SCREEN_HEIGHT / 2;
  const center = w + (dx + dy) / 2;
  const far = w + Math.max(0, dx) + Math.max(0, dy);
  const cx = (m[0] * x + m[4] * y + m[12]) / center;
  const cy = (m[1] * x + m[5] * y + m[13]) / center;
  const a = (m[0] - cx * m[3]) / far, b = (m[1] - cy * m[3]) / far;
  const c = (m[4] - cx * m[7]) / far, d = (m[5] - cy * m[7]) / far;
  if (a * d <= b * c) return "scale(0)";
  return `matrix(${a},${b},${c},${d},${cx - a * x - c * y},${cy - b * x - d * y})`;
}

function ProjectedDesktop({ display, language }: { display: Mesh; language: Language }) {
  const surface = useRef<HTMLDivElement>(null);
  const perspective = useRef<boolean | null>(null);
  const { local, projection, previous } = useMemo(() => {
    const geometry = display.geometry;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    // CSS pixels start at the top left. The CRT faces local +Z, with +Y up.
    const local = new Matrix4()
      .makeScale((max.x - min.x) / SCREEN_WIDTH, (min.y - max.y) / SCREEN_HEIGHT, 1)
      .setPosition(min.x, max.y, max.z);
    return { local, projection: new Matrix4(), previous: new Matrix4() };
  }, [display]);

  useFrame(({ camera, size }) => {
    const node = surface.current;
    if (!node || !size.width || !size.height) return;
    camera.updateMatrixWorld();
    display.updateWorldMatrix(true, false);
    // Compose the camera and screen in JS. Nested CSS perspective layers may
    // be flattened independently in mobile webviews, leaving the DOM behind.
    const x = size.width / 2, y = size.height / 2;
    projection.makeScale(x, -y, 1).setPosition(x, y, 0)
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
      .multiply(display.matrixWorld)
      .multiply(local);
    if (projection.equals(previous)) return;
    previous.copy(projection);

    perspective.current ??= supportsPerspective(node);
    node.style.transform = desktopTransform(projection, camera.near, perspective.current);
  });

  return (
    <Html ref={surface} calculatePosition={atOrigin} zIndexRange={[8, 8]}
      style={{ transformOrigin: "0 0", transform: "scale(0)", backfaceVisibility: "hidden" }}>
      <LaptopDesktop language={language} />
    </Html>
  );
}

export function Devices() {
  return (
    <>
      <Macintosh />
      <Phone />
    </>
  );
}

function Macintosh() {
  const { language } = useLanguage();
  const { focused } = useFocusedRoom();
  const screen = useLocalizedCanvasTexture(language, makeSiteScreen);
  const badge = useMemo(makeMacintoshBadgeTexture, []);
  const agedAbs = useMemo(makeAgedABS, []);
  const graphite = useMemo(() => makeSatinMetal(), []);
  const { pos, rotY } = layout.laptop;
  const mac = useChiselModelNode("INTERACTIVE_Macintosh_KEEP_LaptopDesktop");
  // The interactive desktop follows the actual display mesh, including future
  // model translations and rotations, rather than a separate world position.
  const display = useMemo(() => mac.getObjectByName("MAC_display_REPLACE_with_existing_React_Html"), [mac]);

  useEffect(() => () => {
    badge.dispose();
    disposeSurfaceMaps(agedAbs);
    disposeSurfaceMaps(graphite);
  }, [agedAbs, badge, graphite]);

  useEffect(() => {
    eachChiselMaterial(mac, (material) => {
      if (!(material instanceof MeshStandardMaterial)) return;
      const name = material.name.toLowerCase();

      if (name.includes("aged_beige_abs")) {
        material.color.set("#ffffff");
        material.map = agedAbs.map;
        material.bumpMap = null;
        material.normalMap = agedAbs.normalMap ?? null;
        material.normalScale.set(0.28, 0.28);
        material.roughnessMap = agedAbs.roughnessMap ?? null;
        material.metalnessMap = null;
        material.roughness = 0.9;
        material.metalness = 0;
        material.needsUpdate = true;
      } else if (name.includes("satin_graphite")) {
        material.color.set("#ffffff");
        material.map = graphite.map;
        material.bumpMap = null;
        material.normalMap = graphite.normalMap ?? null;
        material.normalScale.set(0.1, 0.1);
        material.roughnessMap = graphite.roughnessMap ?? null;
        material.metalnessMap = graphite.metalnessMap ?? null;
        material.roughness = 0.78;
        material.metalness = 0.7;
        material.needsUpdate = true;
      }
    });
  }, [agedAbs, graphite, mac]);

  useEffect(() => {
    if (!(display instanceof Mesh)) return;
    const materials = Array.isArray(display.material) ? display.material : [display.material];
    const screenMaterials = materials.filter((material): material is MeshStandardMaterial => material instanceof MeshStandardMaterial);
    if (!screenMaterials.length) return;

    screenMaterials.forEach((material) => {
      material.map = screen;
      material.emissiveMap = screen;
      material.emissive.set("#ffffff");
      material.emissiveIntensity = 1;
      material.color.set("#ffffff");
      material.needsUpdate = true;
    });

    return () => {
      screenMaterials.forEach((material) => {
        material.map = null;
        material.emissiveMap = null;
        material.emissive.set("#000000");
        material.needsUpdate = true;
      });
    };
  }, [display, screen]);

  const screenCenterY = 1.005;

  return (
    <Hotspot id="laptop" labelAt={[pos[0], screenCenterY + 0.21, pos[2]]}>
      <group position={[pos[0], 0, pos[2]]} rotation={[0, rotY, 0]}>
        <primitive object={mac} dispose={null} />
        <mesh position={[-0.126, 0.797, 0.1312]}>
          <planeGeometry args={[0.025, 0.027]} />
          <meshBasicMaterial map={badge} transparent toneMapped={false} depthWrite={false} />
        </mesh>
        <MacintoshAccessories origin={pos} parentRotation={rotY} />
        {focused === "laptop" && display instanceof Mesh && (
          <ProjectedDesktop display={display} language={language} />
        )}
      </group>
    </Hotspot>
  );
}

function MacintoshAccessories({
  origin,
  parentRotation,
}: {
  origin: readonly [number, number, number];
  parentRotation: number;
}) {
  const keycaps = useMemo(makeChiselKeyboardTexture, []);
  const keyboard = layout.keyboard;
  const mouse = layout.mouse;
  const keyboardPosition = localDeskPosition(keyboard.pos, origin, parentRotation, 0.013);
  const mousePosition = localDeskPosition(mouse.pos, origin, parentRotation, 0.018);

  useEffect(() => () => keycaps.dispose(), [keycaps]);

  return (
    <group>
      <group
        position={keyboardPosition}
        rotation={[0, keyboard.rotY - parentRotation, 0]}
      >
        <RoundedBox
          args={[0.46, 0.026, 0.15]}
          radius={0.006}
          smoothness={3}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color="#ebe9e1"
            roughness={0.62}
            clearcoat={0.12}
            clearcoatRoughness={0.58}
          />
        </RoundedBox>
        <mesh position={[0, 0.0134, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.438, 0.128]} />
          <meshBasicMaterial map={keycaps} transparent toneMapped={false} />
        </mesh>
      </group>
      <group
        position={mousePosition}
        rotation={[0, mouse.rotY - parentRotation, 0]}
      >
        <mesh scale={[0.032, 0.018, 0.047]} castShadow receiveShadow>
          <sphereGeometry args={[1, 24, 16]} />
          <meshPhysicalMaterial
            color="#f3f1e9"
            roughness={0.38}
            clearcoat={0.16}
            clearcoatRoughness={0.52}
          />
        </mesh>
        <mesh position={[0, 0.0176, -0.006]}>
          <boxGeometry args={[0.0015, 0.001, 0.018]} />
          <meshStandardMaterial color="#8e948e" roughness={0.56} />
        </mesh>
        <mesh position={[0, 0.0177, -0.012]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.003, 0.003, 0.002, 12]} />
          <meshStandardMaterial color="#747c77" roughness={0.46} />
        </mesh>
      </group>
    </group>
  );
}

function localDeskPosition(
  position: readonly [number, number, number],
  origin: readonly [number, number, number],
  parentRotation: number,
  lift: number,
): [number, number, number] {
  const dx = position[0] - origin[0];
  const dz = position[2] - origin[2];
  const cosine = Math.cos(parentRotation);
  const sine = Math.sin(parentRotation);
  return [
    cosine * dx - sine * dz,
    position[1] + lift,
    sine * dx + cosine * dz,
  ];
}

function Phone() {
  const { language } = useLanguage();
  const screen = useLocalizedCanvasTexture(language, makePhoneScreen);
  const { focused } = useFocusedRoom();
  const lit = focused === "phone";

  const { pos, rotY } = layout.phone;
  const phone = useChiselModelNode("PROP_phone");

  return (
    <Hotspot id="phone" labelAt={[pos[0], DESK_TOP_Y + 0.2, pos[2]]}>
      <group position={[pos[0], pos[1] + 0.004, pos[2]]} rotation={[0, rotY, 0]}>
        <primitive object={phone} dispose={null} />
        <mesh position={[0, 0.0045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.066, 0.141]} />
          <meshStandardMaterial
            map={screen}
            emissiveMap={screen}
            emissive="#ffffff"
            emissiveIntensity={lit ? 1.0 : 0.72}
            roughness={0.18}
            metalness={0}
          />
        </mesh>
      </group>
    </Hotspot>
  );
}
