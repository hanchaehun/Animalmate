'use client';

import { useEffect, useState } from 'react';

/**
 * 첫 화면 오른쪽 아래의 "아래로 더 있어요" 화살표. 누르면 소개 섹션으로 내려간다.
 *
 * - **서버는 숨긴 채로 그린다.** 새로고침으로 페이지 중간에서 다시 열리면 스크롤 위치가 복원되는데,
 *   보이는 상태로 그리면 화살표가 한 번 떴다가 사라진다. 스크립트가 맨 위인 것을 확인한 뒤에 띄운다
 *   (본문이 아니라 안내라서, 스크립트가 꺼지면 안 보여도 잃는 것이 없다).
 * - 조금이라도 내리면 사라지고 맨 위로 돌아오면 다시 뜬다 — 스크롤을 시작한 사람에게는 할 일을 다 했다.
 * - 첫 화면이 그려지고 잠깐 뒤에 나타난다. 히어로 제목·버튼과 동시에 뜨면 시선을 나눠 갖는다.
 * - 움직임 줄이기를 켠 사람에게는 까딱이는 움직임 없이 화살표만 두고, 누르면 부드럽게가 아니라 바로 내려간다.
 * - 색은 공용 보조 버튼(흰 바탕·ink 글씨)과 같은 계열이다. 지원 버튼의 코랄과 시선을 다투지 않게 한다.
 */
export function ScrollHint({ targetId }: { targetId: string }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setShown(window.scrollY < 48);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const timer = window.setTimeout(() => {
      update();
      window.addEventListener('scroll', onScroll, { passive: true });
    }, 900);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const go = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(targetId)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <button
      type="button"
      onClick={go}
      aria-label="아래로 스크롤"
      // 숨었을 때는 누를 수도, 탭으로 닿을 수도 없게 한다(보이지 않는 버튼에 포커스가 가면 길을 잃는다).
      tabIndex={shown ? 0 : -1}
      aria-hidden={!shown}
      className={`fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-30 grid h-11 w-11 place-items-center rounded-full border border-cream-200 bg-white/85 text-ink-700 shadow-raised backdrop-blur-sm transition-[opacity,transform,color] duration-500 ease-out hover:text-ink-900 sm:bottom-8 sm:right-8 ${
        shown ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
      }`}
    >
      <svg
        width={20}
        height={20}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="animate-[scroll-hint_1.8s_ease-in-out_infinite] motion-reduce:animate-none"
      >
        <path d="M12 5v13" />
        <path d="m6 12 6 6 6-6" />
      </svg>
    </button>
  );
}
