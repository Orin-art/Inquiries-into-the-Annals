import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowUpRight, Layers, Sparkles, ThumbsUp } from 'lucide-react';
import type { EraProfile, EraQuestion } from '../types';
import { JOURNEY_ERAS } from '../journey/eraThemes';
import { createPalette, PALETTE_SWEEP_START } from '../journey/palette';
import { createAllEraTracks, TRACK_METRICS } from '../journey/tracks';
import { createAllEraVehicles } from '../journey/vehicles';

interface TimeJourneyViewProps {
  eras: EraProfile[];
  questions: EraQuestion[];
  onOpenEraQuestion: (eraId: string, questionId: string) => void;
  onSendToPrism: (questionTitle: string) => void;
}

const SMOOTH = (a: number, b: number, x: number): number => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export function TimeJourneyView({
  eras,
  questions,
  onOpenEraQuestion,
  onSendToPrism,
}: TimeJourneyViewProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<HTMLDivElement | null>(null);
  const cardWrapRef = useRef<HTMLDivElement | null>(null);
  const cardButtonRef = useRef<HTMLDivElement | null>(null);
  const islandWrapRef = useRef<HTMLDivElement | null>(null);
  const islandTitleRef = useRef<HTMLDivElement | null>(null);
  const beamPathRef = useRef<SVGPathElement | null>(null);
  const steamGroupRef = useRef<SVGGElement | null>(null);
  const steamRibbon1Ref = useRef<SVGPathElement | null>(null);
  const steamRibbon2Ref = useRef<SVGPathElement | null>(null);
  const steamPuff1Ref = useRef<SVGEllipseElement | null>(null);
  const steamPuff2Ref = useRef<SVGEllipseElement | null>(null);
  const steamPuff3Ref = useRef<SVGEllipseElement | null>(null);
  const stampSvgRef = useRef<SVGSVGElement | null>(null);
  const scrollHintRef = useRef<HTMLDivElement | null>(null);

  const [activeStopIndex, setActiveStopIndex] = useState(0);
  const [questionSlotByEra, setQuestionSlotByEra] = useState<Record<string, number>>({});
  const [sceneReady, setSceneReady] = useState(false);
  const [isExploded, setIsExploded] = useState(false);
  const [partSummary, setPartSummary] = useState('');
  const explodeTargetRef = useRef(0);

  const stopCount = JOURNEY_ERAS.length;
  const activeConfig = JOURNEY_ERAS[activeStopIndex] ?? JOURNEY_ERAS[0];

  const activeEra = useMemo(
    () => eras.find((e) => e.id === activeConfig.eraId) ?? eras[0],
    [eras, activeConfig.eraId]
  );

  const activeEraQuestions = useMemo(
    () => questions.filter((q) => q.eraId === activeConfig.eraId),
    [questions, activeConfig.eraId]
  );

  const selectedSlot = questionSlotByEra[activeConfig.eraId] ?? 0;
  const featuredQuestion =
    activeEraQuestions[selectedSlot] ?? activeEraQuestions[0] ?? null;
  const topAnswer = featuredQuestion?.answers[0] ?? null;

  // Smooth scroll to a specific era stop when user clicks the right-edge timeline
  function scrollToStop(stopIdx: number) {
    const range = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const targetRatio = stopIdx / Math.max(1, stopCount - 1);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: Math.round(targetRatio * range),
      behavior: reduced ? 'instant' : 'smooth',
    });
  }

  useEffect(() => {
    const stageEl = stageRef.current;
    const hostEl = worldRef.current;
    const trackEl = trackRef.current;
    if (!stageEl || !hostEl || !trackEl) return;
    const stageNode: HTMLDivElement = stageEl;
    const hostNode: HTMLDivElement = hostEl;
    const trackNode: HTMLDivElement = trackEl;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // 1. WebGL Renderer + Studio RoomEnvironment reflections + local clipping for diagonal era wipe
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.localClippingEnabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    hostEl.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);

    // 2. Scene & Orthographic Camera (matching Orin's 33° elevation framing)
    const scene = new THREE.Scene();
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.62;
    const camera = new THREE.OrthographicCamera(-13, 13, 10, -10, 0.1, 160);
    const originalElevation = Math.atan2(30, 28);
    const viewElevation = THREE.MathUtils.degToRad(33);
    const cameraDistance = Math.hypot(30, 28);
    const roadOffsetX = -11;

    camera.position.set(
      roadOffsetX,
      cameraDistance * Math.sin(viewElevation),
      cameraDistance * Math.cos(viewElevation)
    );
    camera.lookAt(roadOffsetX, 0, 0);

    // Lighting — warm archival gallery sunlight + soft sky hemisphere
    scene.add(new THREE.HemisphereLight('#fffdf8', '#7d8796', 2.05));
    const dirLight = new THREE.DirectionalLight('#fff4e8', 2.9);
    dirLight.position.set(-7, 19, 13);
    dirLight.castShadow = true;
    dirLight.shadow.camera.left = -30;
    dirLight.shadow.camera.right = 24;
    dirLight.shadow.camera.top = 26;
    dirLight.shadow.camera.bottom = -26;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.normalBias = 0.03;
    dirLight.shadow.radius = 2.5;
    scene.add(dirLight);

    // 3. Background Scroll-Driven Elliptical Color Wheel
    const palette = createPalette(
      stageEl,
      JOURNEY_ERAS.map((e) => e.accentColor),
      viewElevation
    );

    // 4. Shared Model Group (5 tracks + 5 vehicles scaled 1.5x around road center)
    const modelGroup = new THREE.Group();
    const tracks = createAllEraTracks();
    const vehicles = createAllEraVehicles();

    // Pre-collect materials per track for zero-allocation clipping-plane updates
    // Enable clipShadows so clipped-away sections of an era's track NEVER cast ghost shadows onto the adjacent era!
    const trackMaterials: THREE.Material[][] = tracks.map((tr) => {
      const mats = new Set<THREE.Material>();
      tr.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          const list = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of list) {
            if (m) {
              m.clipShadows = true;
              mats.add(m);
            }
          }
        }
      });
      return Array.from(mats);
    });

    const prevClipPlane = new THREE.Plane();
    const nextClipPlane = new THREE.Plane();
    // Also clip off the invisible left semicircle (x < roadOffsetX) during wipes so offscreen geometry never leaks shadows
    const rightHalfPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), -roadOffsetX + 0.05);
    const prevClipArr = [prevClipPlane, rightHalfPlane];
    const nextClipArr = [nextClipPlane, rightHalfPlane];
    const emptyClipArr: THREE.Plane[] = [];
    const ringWorldCenter = new THREE.Vector3(roadOffsetX, 0, 0);
    const clipNormalPrev = new THREE.Vector3();
    const clipNormalNext = new THREE.Vector3();

    function applyTrackClip(idx: number, planes: THREE.Plane[]) {
      const mats = trackMaterials[idx];
      for (let m = 0; m < mats.length; m++) {
        mats[m].clippingPlanes = planes;
      }
    }

    // Subtle luminous 3D radial frontier line sitting right along the diagonal wipe on the road
    const sweepSeamGroup = new THREE.Group();
    sweepSeamGroup.position.x = roadOffsetX;
    const seamMat = new THREE.MeshBasicMaterial({
      color: '#fffdf7',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const seamBar = new THREE.Mesh(
      new THREE.BoxGeometry(TRACK_METRICS.outerRadius - TRACK_METRICS.innerRadius + 0.5, 0.04, 0.14),
      seamMat
    );
    seamBar.position.set((TRACK_METRICS.innerRadius + TRACK_METRICS.outerRadius) * 0.5, 0.34, 0);
    sweepSeamGroup.add(seamBar);
    sweepSeamGroup.visible = false;

    tracks.forEach((tr, idx) => {
      tr.root.position.x = roadOffsetX;
      tr.root.visible = idx === 0;
      modelGroup.add(tr.root);
    });
    modelGroup.add(sweepSeamGroup);
    vehicles.forEach((v, idx) => {
      v.root.visible = idx === 0;
      modelGroup.add(v.root);
    });

    modelGroup.scale.setScalar(1.5);
    modelGroup.position.x = roadOffsetX * (1 - modelGroup.scale.x);
    scene.add(modelGroup);

    const laneRadius = TRACK_METRICS.laneRadii[1];
    const restAngle = -Math.atan2(0.92, laneRadius);

    let targetProgress = 0;
    let progress = 0;
    let currentIdx = -1;
    let lastTime = 0;
    let elapsedTotal = 0;
    let explodeAmount = 0;

    function updateScrollTarget() {
      const range = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      targetProgress = THREE.MathUtils.clamp(window.scrollY / range, 0, 1);
    }

    function handleResize() {
      if (!hostEl) return;
      const { width, height } = hostEl.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      renderer.setSize(width, height);
      const halfHeight = TRACK_METRICS.outerRadius * Math.sin(originalElevation) + 1.65;
      const halfWidth = (halfHeight * width) / height;
      camera.left = 0;
      camera.right = 2 * halfWidth;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.updateProjectionMatrix();
      palette.resize();
      updateScrollTarget();
    }

    function poseVehicle(idx: number, angle: number) {
      const entry = vehicles[idx];
      const rz = entry.rearPivotZ;
      entry.root.position.set(
        roadOffsetX + laneRadius * Math.cos(angle) + rz * Math.sin(angle),
        TRACK_METRICS.surfaceY + entry.yOffset,
        laneRadius * Math.sin(angle) - rz * Math.cos(angle)
      );
      entry.root.rotation.y = -angle;
      entry.animate(angle, restAngle, elapsedTotal, laneRadius);
    }

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    setSceneReady(true);

    const anchor = new THREE.Vector3();

    function renderLoop(time: number) {
      const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.1) : 0;
      lastTime = time;
      elapsedTotal += dt;

      const isReduced = reducedMotion.matches;
      progress = isReduced
        ? targetProgress
        : THREE.MathUtils.lerp(progress, targetProgress, 1 - Math.exp(-dt * 10));
      if (Math.abs(progress - targetProgress) < 0.0001) {
        progress = targetProgress;
      }

      // Continuous stage coordinate u in [0, stopCount - 1]
      const u = progress * (stopCount - 1);
      const nextIdx = THREE.MathUtils.clamp(Math.round(u), 0, stopCount - 1);

      if (currentIdx !== nextIdx) {
        currentIdx = nextIdx;
        setActiveStopIndex(nextIdx);
        setPartSummary(vehicles[nextIdx].partSummary);
        explodeTargetRef.current = 0;
        setIsExploded(false);
        stageNode.style.setProperty('--journey-accent', JOURNEY_ERAS[nextIdx].accentColor);
      }

      // Smoothly animate exploded-view disassembly for the active vehicle
      explodeAmount = isReduced
        ? explodeTargetRef.current
        : THREE.MathUtils.lerp(explodeAmount, explodeTargetRef.current, 1 - Math.exp(-dt * 7.5));
      if (Math.abs(explodeAmount - explodeTargetRef.current) < 0.001) {
        explodeAmount = explodeTargetRef.current;
      }
      vehicles[currentIdx].setExplode(explodeAmount);

      // Compute enter/exit offset d in [-0.5, 0.5] relative to active stop
      const d = u - currentIdx;
      let opacity = 1;
      let activeAngle = restAngle;

      if (!isReduced) {
        if (d < 0) {
          // Entering from behind as user scrolls down into this era
          const enterT = SMOOTH(-0.48, -0.1, d);
          activeAngle = restAngle - (1 - enterT) * 2.35;
          opacity = SMOOTH(-0.44, -0.1, d);
        } else if (d > 0) {
          // Exiting forward as user scrolls down toward next era
          const exitT = SMOOTH(0.12, 0.48, d);
          activeAngle = restAngle + exitT * 2.35;
          opacity = 1 - SMOOTH(0.12, 0.42, d);
        }
      }

      // Compute exact diagonal color-wheel sweep angle for this frame
      const seg = Math.min(Math.floor(u), stopCount - 2);
      const frac = u - seg;
      const localWheelT = (SMOOTH(0.12, 0.48, frac) + SMOOTH(0.52, 0.88, frac)) / 2;
      const wheelTravel = seg + localWheelT;
      const sweepEndAngle = PALETTE_SWEEP_START + Math.PI * 2 * localWheelT;
      const baseEraIdx = seg;
      const nextEraIdx = Math.min(seg + 1, stopCount - 1);

      // Reveal next era's 3D road right behind the diagonal sweep line across the visible right semicircle [-π/2, +π/2]
      for (let i = 0; i < stopCount; i++) {
        tracks[i].root.visible = false;
        tracks[i].root.position.y = 0;
        applyTrackClip(i, emptyClipArr);
        vehicles[i].root.visible = i === currentIdx;
        if (i === currentIdx) {
          poseVehicle(i, activeAngle);
        }
      }

      if (isReduced || baseEraIdx === nextEraIdx) {
        tracks[currentIdx].root.visible = true;
        tracks[currentIdx].animate(elapsedTotal);
        sweepSeamGroup.visible = false;
      } else if (sweepEndAngle <= -Math.PI / 2) {
        // Diagonal line hasn't entered 12 o'clock yet -> full previous track
        tracks[baseEraIdx].root.visible = true;
        tracks[baseEraIdx].animate(elapsedTotal);
        sweepSeamGroup.visible = false;
      } else if (sweepEndAngle >= Math.PI / 2) {
        // Diagonal line swept past 6 o'clock -> full next track
        tracks[nextEraIdx].root.visible = true;
        tracks[nextEraIdx].animate(elapsedTotal);
        sweepSeamGroup.visible = false;
      } else {
        // Active diagonal wipe across visible right semicircle:
        // Above/behind sweep line (theta < sweepEndAngle) = nextEraIdx
        // Below/ahead of sweep line (theta > sweepEndAngle) = baseEraIdx
        const sinA = Math.sin(sweepEndAngle);
        const cosA = Math.cos(sweepEndAngle);
        clipNormalNext.set(sinA, 0, -cosA);
        clipNormalPrev.set(-sinA, 0, cosA);
        nextClipPlane.setFromNormalAndCoplanarPoint(clipNormalNext, ringWorldCenter);
        prevClipPlane.setFromNormalAndCoplanarPoint(clipNormalPrev, ringWorldCenter);

        tracks[baseEraIdx].root.visible = true;
        tracks[nextEraIdx].root.visible = true;
        applyTrackClip(baseEraIdx, prevClipArr);
        applyTrackClip(nextEraIdx, nextClipArr);
        tracks[baseEraIdx].animate(elapsedTotal);
        tracks[nextEraIdx].animate(elapsedTotal);

        // Align glowing 3D seam bar directly with the diagonal sweep frontier
        sweepSeamGroup.visible = true;
        sweepSeamGroup.rotation.y = -sweepEndAngle;
        const edgeFade = Math.sin(((sweepEndAngle + Math.PI / 2) / Math.PI) * Math.PI);
        seamMat.opacity = 0.25 + edgeFade * 0.45;
      }

      // Update vintage travel stamp rotation & bottom scroll guide
      if (stampSvgRef.current) {
        stampSvgRef.current.style.transform = `rotate(${isReduced ? -12 : -12 + progress * 92}deg)`;
      }
      const hintOpacity = Math.max(0, 1 - progress * 16);
      if (scrollHintRef.current) {
        scrollHintRef.current.style.opacity = String(hintOpacity);
        scrollHintRef.current.style.pointerEvents = hintOpacity > 0.35 ? 'auto' : 'none';
      }

      // Smooth fade & lift for right preview postcard and left island lettering
      if (cardWrapRef.current) {
        cardWrapRef.current.style.opacity = String(opacity);
        cardWrapRef.current.style.transform = `translateY(${(1 - opacity) * 16}px)`;
        cardWrapRef.current.style.pointerEvents = opacity > 0.65 ? 'auto' : 'none';
      }
      if (islandTitleRef.current) {
        islandTitleRef.current.style.opacity = String(opacity);
        islandTitleRef.current.style.transform = `translateY(${(1 - opacity) * 14}px)`;
      }

      // Project 3D vehicle anchor onto 2D stage for beam / steam linkage
      scene.updateMatrixWorld();
      vehicles[currentIdx].projectionOrigin.getWorldPosition(anchor);
      anchor.project(camera);

      const hostRect = hostNode.getBoundingClientRect();
      const stageRect = stageNode.getBoundingClientRect();
      const cardRect = cardButtonRef.current?.getBoundingClientRect();

      // Position sculptural lettering inside the visible semicircle opening
      const openingRadius =
        (TRACK_METRICS.innerRadius * modelGroup.scale.x * hostRect.width) /
        Math.max(0.01, camera.right - camera.left);

      if (islandWrapRef.current) {
        islandWrapRef.current.style.left = `${hostRect.left - stageRect.left + openingRadius * 0.04}px`;
        islandWrapRef.current.style.top = `${hostRect.top - stageRect.top + hostRect.height / 2}px`;
        islandWrapRef.current.style.width = `${openingRadius * 0.86}px`;
        const titleLen = Math.max(3, JOURNEY_ERAS[currentIdx].islandTitle.length);
        const fontSize = Math.min(openingRadius * 0.21, (openingRadius * 0.82) / (titleLen * 1.06));
        islandWrapRef.current.style.setProperty('--art-size', `${Math.max(20, fontSize)}px`);
      }

      // Draw scroll-driven elliptical background color wheel
      const paletteRadius =
        (TRACK_METRICS.outerRadius * modelGroup.scale.x * hostRect.width) /
        Math.max(0.01, camera.right - camera.left);
      palette.draw(
        isReduced ? currentIdx : wheelTravel,
        hostRect.left - stageRect.left,
        hostRect.top - stageRect.top + hostRect.height / 2,
        paletteRadius,
        isReduced
      );

      // Update SVG projection beam OR London 1851 billowing steam plume
      const originX = hostRect.left - stageRect.left + ((anchor.x + 1) * hostRect.width) / 2;
      const originY = hostRect.top - stageRect.top + ((1 - anchor.y) * hostRect.height) / 2;

      if (cardRect) {
        const cardLeft = cardRect.left - stageRect.left;
        const cardTop = cardRect.top - stageRect.top;
        const cardBottom = cardRect.bottom - stageRect.top;
        const cardMidY = (cardTop + cardBottom) / 2;
        const isSteamEra = JOURNEY_ERAS[currentIdx].effectKind === 'steam';

        if (beamPathRef.current) {
          beamPathRef.current.setAttribute(
            'd',
            `M${originX},${originY - 7} L${cardLeft},${cardTop + 8} L${cardLeft},${cardBottom - 8} L${originX},${originY + 7} Z`
          );
          beamPathRef.current.style.opacity = isSteamEra
            ? String(opacity * 0.16)
            : String(opacity * 0.48);
        }

        if (steamGroupRef.current) {
          steamGroupRef.current.style.opacity = isSteamEra ? String(opacity * 0.92) : '0';
          if (isSteamEra) {
            const wave1 = Math.sin(elapsedTotal * 1.45) * 14;
            const wave2 = Math.cos(elapsedTotal * 1.15) * 18;
            const midX = originX + (cardLeft - originX) * 0.55;

            if (steamRibbon1Ref.current) {
              steamRibbon1Ref.current.setAttribute(
                'd',
                `M${originX},${originY} C${originX + 45},${originY - 58 + wave1} ${midX},${cardTop - 22 + wave2} ${cardLeft + 75},${cardTop + 42} L${cardLeft + 55},${cardBottom - 26} C${midX - 18},${cardBottom + 10 - wave1} ${originX + 32},${originY + 26} ${originX},${originY + 12} Z`
              );
            }
            if (steamRibbon2Ref.current) {
              steamRibbon2Ref.current.setAttribute(
                'd',
                `M${originX + 8},${originY - 6} C${originX + 70},${originY - 92 - wave2} ${midX + 20},${cardMidY - 70 + wave1} ${cardLeft + 140},${cardMidY - 12} C${midX + 10},${cardMidY + 65 - wave2} ${originX + 40},${originY + 35} ${originX + 8},${originY + 8} Z`
              );
            }
            if (steamPuff1Ref.current) {
              steamPuff1Ref.current.setAttribute('cx', String(originX + 48 + Math.sin(elapsedTotal) * 8));
              steamPuff1Ref.current.setAttribute('cy', String(originY - 26 + Math.cos(elapsedTotal * 1.3) * 7));
            }
            if (steamPuff2Ref.current) {
              steamPuff2Ref.current.setAttribute('cx', String(midX + Math.cos(elapsedTotal * 0.9) * 12));
              steamPuff2Ref.current.setAttribute('cy', String(cardMidY - 28 + Math.sin(elapsedTotal * 1.2) * 10));
            }
            if (steamPuff3Ref.current) {
              steamPuff3Ref.current.setAttribute('cx', String(cardLeft + 22 + Math.sin(elapsedTotal * 0.8) * 10));
              steamPuff3Ref.current.setAttribute('cy', String(cardMidY + 32 + Math.cos(elapsedTotal * 1.1) * 12));
            }
          }
        }
      }

      renderer.render(scene, camera);
    }

    renderer.setAnimationLoop(renderLoop);

    return () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', updateScrollTarget);
      palette.destroy();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === hostEl) {
        hostEl.removeChild(renderer.domElement);
      }
    };
  }, [stopCount]);

  const isSteamStop = activeConfig.effectKind === 'steam';

  return (
    <div
      ref={trackRef}
      className="journey-scroll-track relative"
      style={{ height: `${stopCount * 118}svh` }}
    >
      <div
        ref={stageRef}
        className="journey-stage sticky top-0 h-[100svh] min-h-[660px] overflow-hidden isolate"
        style={{ ['--journey-accent' as string]: activeConfig.accentColor }}
      >
        {/* Left Three.js Semicircular 3D Diorama World */}
        <div
          ref={worldRef}
          aria-label="向下滚动滚轮，从 2026 当代汽车穿越至 1851 伦敦蒸汽机车、1500 佛罗伦萨帆船、1082 北宋汴河灯舫与公元前 430 雅典广场"
          className="journey-world absolute left-0 top-[7%] w-full md:w-[60%] h-[44%] md:h-[91%] pointer-events-none z-[1]"
        />

        {/* Left Semicircle Sculptural Era Lettering */}
        <div
          ref={islandWrapRef}
          aria-hidden="true"
          className="hidden md:block absolute z-[2] -translate-y-1/2 pointer-events-none text-center"
        >
          <div ref={islandTitleRef} className="journey-island-title">
            <span className="inline-flex items-center gap-2 font-mono text-[10.5px] tracking-[0.22em] uppercase opacity-80 mb-2 text-[#5A4837]">
              <span className="w-3 h-[1px] bg-[#8D7759]/60" />
              <span>{activeConfig.islandSubtitle}</span>
              <span className="w-3 h-[1px] bg-[#8D7759]/60" />
            </span>
            <div className="block">
              <span className="journey-art-word">{activeConfig.islandTitle}</span>
            </div>
            <span className="inline-block text-[11px] tracking-[0.12em] text-[#6D5B49] mt-2.5 font-medium px-2.5 py-0.5 bg-[#F9F0DB]/55 border border-[#C8B494]/60">
              {activeConfig.vehicleLabel}
            </span>
          </div>
        </div>

        {/* SVG Projection Beam + Volumetric Steam Plume (London 1851) */}
        <svg
          aria-hidden="true"
          className="hidden md:block absolute inset-0 w-full h-full pointer-events-none z-[2]"
        >
          <defs>
            <linearGradient id="journey-beam-grad" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor={activeConfig.accentColor} stopOpacity="0.16" />
              <stop offset="100%" stopColor={activeConfig.accentColor} stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="london-steam-grad" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#FAF6EE" stopOpacity="0.72" />
              <stop offset="52%" stopColor="#EAE5DC" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#F5F0E6" stopOpacity="0.06" />
            </linearGradient>
            <filter id="london-steam-blur" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="16" />
            </filter>
          </defs>

          <path
            ref={beamPathRef}
            fill="url(#journey-beam-grad)"
            stroke={activeConfig.accentColor}
            strokeOpacity="0.2"
            strokeWidth="0.9"
          />

          {/* Volumetric Drifting Steam emerging from 1851 Locomotive Smokestack */}
          <g ref={steamGroupRef} filter="url(#london-steam-blur)" style={{ opacity: 0 }}>
            <path ref={steamRibbon1Ref} fill="url(#london-steam-grad)" />
            <path ref={steamRibbon2Ref} fill="url(#london-steam-grad)" />
            <ellipse ref={steamPuff1Ref} rx="64" ry="42" fill="#FBF8F1" fillOpacity="0.58" />
            <ellipse ref={steamPuff2Ref} rx="98" ry="62" fill="#F3EFE6" fillOpacity="0.46" />
            <ellipse ref={steamPuff3Ref} rx="124" ry="84" fill="#F8F4EC" fillOpacity="0.44" />
          </g>
        </svg>

        {/* Right Archival Postcard Preview Card (with Era Theme Q&A) */}
        <section
          aria-label="当前时代问答预览"
          className="journey-card-slot absolute left-[6%] right-[6%] bottom-[7%] md:bottom-auto md:left-[51%] lg:left-[53%] md:right-[7.5%] md:top-[52%] md:-translate-y-1/2 z-[3]"
        >
          <div ref={cardWrapRef} className="will-change-transform">
            <div
              ref={cardButtonRef}
              className={`journey-postcard relative overflow-hidden ${
                isSteamStop ? 'journey-postcard-steam' : ''
              }`}
            >
              {/* Era-tinted top archival spine bar */}
              <div
                aria-hidden="true"
                className="absolute top-0 left-0 right-0 h-[3px] transition-colors duration-300"
                style={{ backgroundColor: activeConfig.accentColor }}
              />

              {/* Era Visual Cover + Corner Registration Marks + Atmospheric Mist Overlay for 1851 London */}
              <div className="relative overflow-hidden border border-[#8D7657]/25 bg-[#E8DFCE]">
                <img
                  src={activeEra.imageUrl}
                  alt={`${activeEra.yearLabel} ${activeEra.name}`}
                  className={`w-full aspect-[16/8.6] object-cover block transition-all duration-700 ${
                    isSteamStop ? 'brightness-[0.96] contrast-[0.94] saturate-[0.88]' : ''
                  }`}
                />

                {/* Subtle bottom atmospheric vignette grounding the image into the paper mount */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#2B2219]/35 via-transparent to-transparent"
                />

                {/* Soft translucent steam veil rising across the 1851 London preview artwork */}
                {isSteamStop && (
                  <div
                    aria-hidden="true"
                    className="journey-steam-veil pointer-events-none absolute inset-0"
                  />
                )}

                {/* Delicate archival corner registration ticks */}
                <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t border-l border-[#F9F0DB]/70" />
                <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t border-r border-[#F9F0DB]/70" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b border-l border-[#F9F0DB]/70" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b border-r border-[#F9F0DB]/70" />

                {/* Top-left vintage era coordinate tag */}
                <div className="absolute top-3 left-3 px-2.5 py-1 bg-[#F9F0DB]/94 border border-[#BCA98A] text-[11px] font-mono text-[#382F28] tracking-wide flex items-center gap-2 shadow-sm">
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: activeConfig.accentColor }}
                  />
                  <span>{activeEra.yearLabel}</span>
                  <span aria-hidden="true" className="opacity-40">
                    ·
                  </span>
                  <span className="font-serif font-semibold">{activeEra.name}</span>
                </div>

                {/* Top-right compact stop index */}
                <div className="absolute top-3 right-3 px-2.5 py-1 bg-[#2D241E]/86 text-[#F9F0DB] font-mono text-[11px] tabular-nums tracking-wider">
                  {String(activeStopIndex + 1).padStart(2, '0')} /{' '}
                  {String(stopCount).padStart(2, '0')}
                </div>

                {/* Bottom-left subtle accession stamp */}
                {featuredQuestion && (
                  <div className="absolute bottom-2.5 left-3 font-mono text-[10px] tracking-[0.14em] text-[#F9F0DB]/90 drop-shadow-sm">
                    {featuredQuestion.accessionNo} · {featuredQuestion.topic}
                  </div>
                )}
              </div>

              {/* Postcard Lower Panel — Featured Theme Question & Top Answer */}
              <div className="px-4 sm:px-5 pt-4 pb-4 bg-[#F9F0DB]">
                <div className="flex items-center justify-between gap-3 text-[11px] text-[#7D664B]">
                  <span className="truncate font-medium">
                    {activeConfig.atmosphereHint}
                  </span>
                  {activeEraQuestions.length > 1 && (
                    <div className="inline-flex items-center gap-1 shrink-0">
                      {activeEraQuestions.slice(0, 2).map((q, qIdx) => {
                        const isQActive = qIdx === selectedSlot;
                        return (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() =>
                              setQuestionSlotByEra((prev) => ({
                                ...prev,
                                [activeConfig.eraId]: qIdx,
                              }))
                            }
                            className={`px-2 py-0.5 font-mono text-[10px] border transition-colors cursor-pointer ${
                              isQActive
                                ? 'bg-[#382F28] text-[#F9F0DB] border-[#382F28]'
                                : 'bg-[#F3E8CE]/70 text-[#6F5940] border-[#C9B697] hover:border-[#382F28]'
                            }`}
                          >
                            问 {qIdx + 1}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {featuredQuestion && (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenEraQuestion(activeEra.id, featuredQuestion.id)}
                      className="block w-full text-left mt-2.5 group cursor-pointer"
                    >
                      <h2 className="font-serif text-[17px] sm:text-[19px] font-bold text-[#261E18] leading-[1.45] group-hover:text-[var(--journey-accent)] transition-colors line-clamp-2">
                        {featuredQuestion.title}
                      </h2>
                    </button>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#7D664B]">
                      <span className="font-semibold text-[#453629]">
                        {featuredQuestion.askerName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate max-w-[260px]">
                        {featuredQuestion.askerIdentity}
                      </span>
                      {topAnswer && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#5B4938] tabular-nums">
                            <ThumbsUp className="w-3 h-3" />
                            {topAnswer.upvotes.toLocaleString('zh-CN')}
                          </span>
                        </>
                      )}
                    </div>

                    {topAnswer && (
                      <div className="mt-3 px-3.5 py-2.5 bg-[#F2E7CE]/75 border-l-2 border-[var(--journey-accent)]">
                        <p className="text-xs sm:text-[13px] text-[#4E4134] leading-[1.7] line-clamp-2">
                          <span className="font-semibold text-[#2E241C]">
                            {topAnswer.authorName}：
                          </span>
                          {topAnswer.content.replace(/\n+/g, ' ')}
                        </p>
                      </div>
                    )}

                    <div className="mt-4 pt-3 border-t border-[#DFD0B5] flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSendToPrism(featuredQuestion.title)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B5741] hover:text-[var(--journey-accent)] transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>用折光镜对比各时代</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenEraQuestion(activeEra.id, featuredQuestion.id)}
                        className="group/cta inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-[#F9F0DB] bg-[#382F28] hover:bg-[var(--journey-accent)] shadow-[2px_2px_0_#C4B18E] transition-all cursor-pointer whitespace-nowrap"
                      >
                        <span>进入时代问答志</span>
                        <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Right-Edge Interactive 5-Era Timeline Scrubber */}
        <nav
          aria-label="五时代时空巡游刻度"
          className="hidden md:flex flex-col items-end gap-3 fixed right-5 top-1/2 -translate-y-1/2 z-[4]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-[4.5px] top-2 bottom-2 w-[1px] bg-[#9E8B70]/35"
          />
          {JOURNEY_ERAS.map((item, idx) => {
            const isCurrent = idx === activeStopIndex;
            return (
              <button
                key={item.eraId}
                type="button"
                onClick={() => scrollToStop(idx)}
                className="group relative flex items-center gap-2.5 py-0.5 cursor-pointer"
                aria-label={`跳转到 ${item.shortYear} ${item.islandTitle}`}
              >
                <span
                  className={`font-mono text-[10px] tracking-wider px-1.5 py-0.5 transition-all ${
                    isCurrent
                      ? 'bg-[#F9F0DB]/92 border border-[#BCA98A] text-[#2D241E] font-bold shadow-xs'
                      : 'text-[#6D5B49] opacity-60 group-hover:opacity-100 group-hover:bg-[#F9F0DB]/75'
                  }`}
                >
                  {item.shortYear}
                </span>
                <span
                  className={`relative z-10 block rounded-full transition-all ${
                    isCurrent
                      ? 'w-2.5 h-2.5 bg-[var(--journey-accent)] ring-4 ring-[var(--journey-accent)]/25'
                      : 'w-2 h-2 bg-[#F9F0DB] border border-[#8E7A60] group-hover:bg-[#382F28] group-hover:border-[#382F28]'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Bottom-Left Exploded-View Assembly Toggle */}
        <div className="hidden md:flex items-center gap-3 fixed left-6 bottom-6 z-[4]">
          <button
            type="button"
            onClick={() => {
              const next = !isExploded;
              setIsExploded(next);
              explodeTargetRef.current = next ? 1 : 0;
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border transition-all cursor-pointer shadow-[0_3px_0_#C4B18E] active:translate-y-0.5 ${
              isExploded
                ? 'bg-[#382F28] text-[#F9F0DB] border-[#382F28]'
                : 'bg-[#F9F0DB]/92 text-[#382F28] border-[#BCA98A] hover:border-[#382F28]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{isExploded ? '合拢器物' : '拆解时代器物'}</span>
          </button>
          {isExploded && partSummary && (
            <span className="px-3 py-1.5 bg-[#F9F0DB]/94 border border-[#C8B494] text-[11px] font-mono text-[#5B4938] tracking-wide shadow-xs">
              {partSummary}
            </span>
          )}
        </div>

        {/* Bottom-Center 5-Era Interactive Scroll Guide Bar (visible on first screen, fades on scroll) */}
        <div
          ref={scrollHintRef}
          className="hidden md:flex items-center gap-3 fixed left-1/2 -translate-x-1/2 bottom-5 z-[4] px-4 py-2 bg-[#F9F0DB]/94 border border-[#BCA98A] shadow-[0_3px_0_#C4B18E] text-[11px] text-[#4C3D2F]"
        >
          <span
            aria-hidden="true"
            className="w-4 h-6 rounded-full border border-[#6D5B49] flex justify-center pt-1 shrink-0"
          >
            <span className="w-1 h-1.5 rounded-full bg-[#32589B] animate-bounce" />
          </span>
          <span className="font-medium whitespace-nowrap">向下滚轮穿越五个时代</span>
          <span aria-hidden="true" className="text-[#BCA98A]">
            |
          </span>
          <div className="flex items-center gap-1.5 font-mono text-[10.5px]">
            {JOURNEY_ERAS.map((eraItem, idx) => (
              <span key={eraItem.eraId} className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollToStop(idx)}
                  className={`hover:text-[#1E3A8A] transition-colors cursor-pointer whitespace-nowrap ${
                    idx === 0 ? 'font-bold text-[#32589B]' : 'text-[#6D5B49]'
                  }`}
                >
                  {eraItem.shortYear} {eraItem.islandTitle}
                </button>
                {idx < JOURNEY_ERAS.length - 1 && (
                  <span aria-hidden="true" className="text-[#BCA98A]">
                    →
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Bottom-Right Vintage Rotating Travel Postmark Stamp */}
        <div
          aria-hidden="true"
          className="journey-stamp hidden sm:block fixed right-5 bottom-5 w-[82px] h-[82px] z-[4] pointer-events-none"
          style={{
            color: `color-mix(in srgb, ${activeConfig.accentColor} 64%, #5B432C 36%)`,
          }}
        >
          <svg
            ref={stampSvgRef}
            viewBox="0 0 120 120"
            className="block w-full h-full overflow-visible"
            style={{
              transform: 'rotate(-12deg)',
              transformOrigin: 'center',
              fill: 'none',
              stroke: 'currentColor',
              strokeWidth: 1.35,
              strokeLinecap: 'round',
              strokeLinejoin: 'round',
            }}
          >
            <defs>
              <path
                id="wenji-stamp-ring"
                d="M60 60 m-43 0 a43 43 0 1 1 86 0 a43 43 0 1 1-86 0"
              />
            </defs>
            <circle cx="60" cy="60" r="56" />
            <circle cx="60" cy="60" r="52" strokeWidth="0.65" />
            <circle cx="60" cy="60" r="34" strokeWidth="0.85" />
            <text
              style={{
                fill: 'currentColor',
                stroke: 'none',
                fontFamily: 'var(--font-mono)',
                fontSize: '7.8px',
                fontWeight: 700,
              }}
            >
              <textPath href="#wenji-stamp-ring" textLength="266" lengthAdjust="spacing">
                WENJI · CHRONICLE OF QUESTIONS · 2026 - BC430 ·{' '}
              </textPath>
            </text>
            <path
              d="M40 80 C42 66 67 66 58 54 C53 47 55 43 60 38 M63 80 C64 68 80 62 69 52 C64 47 65 42 67 38"
              strokeWidth="1.65"
            />
            <path
              d="M51 78 C53 68 73 65 63 53 C59 47 61 43 63 39"
              strokeDasharray="3 4"
            />
            <path d="M78 41 v8 M74 45 h8" strokeWidth="0.9" />
          </svg>
        </div>

        {/* Initial WebGL Loading Cover */}
        {!sceneReady && (
          <div
            role="status"
            className="absolute inset-0 z-[10] bg-[#F7EFDA] grid place-items-center text-xs font-mono text-[#6D5B49]"
          >
            正在展开时空环道…
          </div>
        )}
      </div>
    </div>
  );
}
