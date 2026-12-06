'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * 히어로의 젤리 마크 자리. 처음에는 **정지 그림(mark.webp)** 을 보여 주고, 3D 가 준비되면
 * 그 자리에 정확히 겹친 3D 젤리로 바꾼다(jelly-scene.ts).
 *
 * 그림이 기본값인 이유: 3D 는 덤이다. 스크립트가 죽거나, WebGL 이 없거나, 데이터 절약 모드이거나,
 * 화면이 3D 를 받기 전이어도 이 자리에는 같은 젤리가 서 있다. 그래서 3D 가 늦게 와도 화면이 비지 않고,
 * 3D 가 나타나는 순간에도 구도가 그대로라 튀지 않는다.
 *
 * ⚠ 이 요소에 `position`(relative 등)을 주지 말 것. 캔버스는 `absolute inset-0` 으로 **히어로 전체**를
 * 덮어야 하는데(유리 굴절에 배경이 필요하다 — jelly-scene.ts 주석), 이 요소가 위치 기준이 되면
 * 캔버스가 무대 크기로 쪼그라든다. 히어로(`data-jelly-host`)가 위치 기준이다.
 */
export function JellyStage({ className = '' }: { className?: string }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const host = stage?.closest<HTMLElement>('[data-jelly-host]');
    if (!stage || !canvas || !host) return;

    // 데이터 절약 모드면 170KB 를 더 받지 않는다. (실험적 API 라 타입에 없다.)
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cancelled = false;
    let dispose: (() => void) | undefined;

    const load = async () => {
      try {
        const [{ createJellyScene }, { parseJellyOutlines }, outlines] = await Promise.all([
          import('./jelly-scene'),
          import('./jelly-mesh'),
          fetch('/landing/jelly-outlines.json').then((r) => {
            if (!r.ok) throw new Error(`jelly-outlines.json ${r.status}`);
            return r.json() as Promise<unknown>;
          }),
        ]);
        if (cancelled) return;
        const scene = createJellyScene({
          canvas,
          host,
          stage,
          outlines: parseJellyOutlines(outlines),
          // 움직임 줄이기: 3D 는 보여 주되 한 장으로 멈춰 둔다.
          animate: !reduced,
          onReady: () => {
            if (!cancelled) setReady(true);
          },
          onFail: () => {
            if (!cancelled) setReady(false);
          },
        });
        dispose = scene.dispose;
      } catch (err) {
        // WebGL 이 없거나 파일을 못 받았다 — 정지 그림이 그대로 남는다. 장식이라 사용자에게 알릴 일은 아니다.
        console.warn('[jelly] 3D 를 띄우지 못해 정지 그림을 둡니다:', err);
      }
    };

    // 첫 화면(제목·지원 버튼)이 먼저 그려지게, 브라우저가 한가할 때 시작한다.
    // (사파리에는 requestIdleCallback 이 없다.)
    const hasIdle = 'requestIdleCallback' in window;
    const idle = hasIdle
      ? window.requestIdleCallback(() => void load(), { timeout: 1500 })
      : window.setTimeout(() => void load(), 300);

    return () => {
      cancelled = true;
      if (hasIdle) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      dispose?.();
    };
  }, []);

  return (
    <div ref={stageRef} aria-hidden="true" className={className}>
      {/* 마우스가 닿지 않게 한다 — 이미지 위에 버튼을 띄우는 브라우저 확장이 투명해진 그림 위에도 띄운다.
          3D 로 바뀐 뒤에는 visibility 까지 걷어 아예 없는 것으로 친다(WebGL 이 죽으면 되살아난다). */}
      <img
        src="/mark.webp"
        alt=""
        width={640}
        height={399}
        decoding="async"
        draggable={false}
        // visibility 는 보이다→숨김으로 갈 때 전환이 **끝나는 순간** 바뀐다 — 서서히 사라진 뒤에 걷힌다.
        className={`pointer-events-none h-full w-full select-none object-contain transition-[opacity,visibility] duration-700 ${
          ready ? 'invisible opacity-0' : 'visible opacity-100'
        }`}
      />
      <canvas
        ref={canvasRef}
        className={`pointer-events-none absolute inset-0 -z-10 h-full w-full transition-opacity duration-700 ${
          ready ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
