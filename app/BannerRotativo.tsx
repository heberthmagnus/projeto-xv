"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { TeamFlag } from "@/components/championship/TeamFlag";
import type { PosterGame } from "./campeonatos/interno-campao-2026/round-poster";

type BannerGame = PosterGame;

type PeladaBannerType = "CAMPAO" | "CAMPINHO" | null;

type BannerRotativoProps = {
  nextPeladaType: PeladaBannerType;
  nextRound: { matches: BannerGame[] } | null;
};

type BannerItem = {
  title: string;
  ctaLabel: string;
  href: string;
  image: string;
};

const ROTATION_INTERVAL_MS = 7000;
const TOUCH_RESUME_DELAY_MS = 7000;
export function BannerRotativo({ nextPeladaType, nextRound }: BannerRotativoProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchResumeTimeoutRef = useRef<number | null>(null);

  const banners: BannerItem[] = [
    {
      title: "🏆 Campeonato Interno XV Campão 2026",
      ctaLabel: "Acessar campeonato",
      href: "/campeonatos/interno-campao-2026",
      image: nextRound ? "/banners/folder-rodada-estadio.png" : "/banners/banner-tio-hugo-2026.webp",
    },
    {
      title: "⚽ Próxima pelada",
      ctaLabel: "Ver pelada",
      href: "/peladas",
      image:
        nextPeladaType === "CAMPAO"
          ? "/banners/banner-pelada-campao.webp"
          : "/banners/banner-pelada-campinho.webp",
    },
    {
      title: "📅 Calendário XV",
      ctaLabel: "Ver calendário",
      href: "/calendario",
      image: "/banners/banner-calendarioXV.webp",
    },
  ];

  useEffect(() => {
    if (isPaused) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((currentIndex) => (currentIndex + 1) % banners.length);
    }, ROTATION_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [banners.length, isPaused]);

  useEffect(() => {
    return () => {
      if (touchResumeTimeoutRef.current) {
        window.clearTimeout(touchResumeTimeoutRef.current);
      }
    };
  }, []);

  const scheduleResume = () => {
    if (touchResumeTimeoutRef.current) {
      window.clearTimeout(touchResumeTimeoutRef.current);
    }

    touchResumeTimeoutRef.current = window.setTimeout(() => {
      setIsPaused(false);
      touchResumeTimeoutRef.current = null;
    }, TOUCH_RESUME_DELAY_MS);
  };

  const handleIndicatorClick = (index: number) => {
    setActiveIndex(index);
    setIsPaused(true);
    scheduleResume();
  };

  const handleTouchStart = () => {
    setIsPaused(true);
  };

  const handleTouchEnd = () => {
    scheduleResume();
  };

  const activeBanner = banners[activeIndex];
  const heroCopy = getHeroCopy(activeBanner.href);
  const showRound = activeIndex === 0 && nextRound;
  // O próximo bloco tem sete jogos enquanto houver a partida atrasada do Master:
  // 1 pendente, 3 da repescagem Adulto e 3 da repescagem Master.
  const roundGames = showRound ? [...nextRound.matches].sort((a, b) => (a.scheduledAt ? new Date(a.scheduledAt).getTime() : Infinity) - (b.scheduledAt ? new Date(b.scheduledAt).getTime() : Infinity) || a.order - b.order) : [];
  const pendingGames = roundGames.filter((game) => game.round <= 10);
  const rescueGames = roundGames.filter((game) => game.round === 11);
  const laterGames = roundGames.filter((game) => game.round > 11);
  const adultRescueGames = rescueGames.filter((game) => game.category === "ADULTO");
  const masterRescueGames = rescueGames.filter((game) => game.category === "MASTER");
  const gameSections = [
    { key: "pending", title: "Jogo pendente · 1ª fase", games: pendingGames },
    { key: "rescue", title: "Repescagem", games: rescueGames },
    { key: "next", title: "Próxima fase", games: laterGames },
  ].filter((section) => section.games.length);

  return (
    <section className="w-full px-0 py-0">
      <div className="w-full overflow-hidden border-y border-black/20">
        <div
          className={`relative overflow-hidden bg-black ${showRound ? "min-h-[390px] md:min-h-[340px] lg:min-h-[370px]" : "h-[260px] md:h-[300px] lg:h-[360px]"}`}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="absolute inset-0">
            <Image
              src={activeBanner.image}
              alt={activeBanner.title}
              fill
              priority={activeIndex === 0}
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>

          <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/75 to-black/55" />

          <div className={`relative z-10 mx-auto flex h-full w-full max-w-6xl px-4 sm:px-6 md:px-12 lg:px-16 ${showRound ? "flex-col gap-4 pb-8 pt-8 md:min-h-[340px] md:flex-row md:items-center md:gap-8 md:py-9 lg:min-h-[370px]" : "items-center py-6 sm:py-8 md:py-12"}`}>
            <div className={`w-full ${showRound ? "md:w-[42%]" : "max-w-[600px]"}`}>
              <p className="text-[11px] font-bold uppercase tracking-widest text-yellow-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] md:text-xs">
                {activeBanner.title}
              </p>
              <h2 className="xv-fluid-text mt-2 text-[1.65rem] font-black leading-tight tracking-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)] md:mt-3 md:text-3xl lg:text-4xl">
                {heroCopy.heading}
              </h2>
              <p className="mt-2 max-w-[32rem] text-xs leading-5 text-white/90 drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] md:text-sm md:leading-6 lg:text-base">
                {heroCopy.description}
              </p>
              <Link
                href={activeBanner.href}
                className="mt-3 inline-flex min-h-10 items-center justify-center rounded-full border border-[#E8C866] bg-gradient-to-b from-[#C49B25] to-[#8B6914] px-5 py-2 text-sm font-bold text-white shadow-[0_4px_0_rgba(73,54,9,0.75),0_12px_22px_rgba(0,0,0,0.24)] transition hover:from-[#D3AB35] hover:to-[#9A7618] md:mt-5 md:text-base"
              >
                {activeBanner.ctaLabel}
              </Link>
            </div>
            {showRound ? <Link href="/campeonatos/interno-campao-2026" aria-label="Ver próximos jogos do campeonato" className="block min-w-0 flex-1 rounded-2xl border border-[#f1ca67]/40 bg-black/55 p-3 shadow-[0_16px_45px_rgba(0,0,0,0.35)] backdrop-blur-sm sm:p-4"><div className="mb-3 flex items-center justify-between gap-3"><span className="text-[10px] font-black uppercase tracking-[.15em] text-[#f4d575] sm:text-xs">Próximos confrontos</span><span className="text-[10px] font-bold text-white/70 sm:text-xs">Adulto + Master</span></div><div className="grid gap-3">{pendingGames.length ? <section><p className="mb-1.5 text-[9px] font-black uppercase tracking-[.14em] text-[#eac873] sm:text-[10px]">Jogo pendente · 1ª fase</p><div className="grid gap-1.5">{pendingGames.map((game) => <BannerGameCard key={game.id} game={game}/>)}</div></section> : null}{rescueGames.length ? <section><p className="mb-1.5 text-[9px] font-black uppercase tracking-[.14em] text-[#eac873] sm:text-[10px]">Repescagem</p><div className="grid gap-3 sm:grid-cols-2"><div className="grid content-start gap-1.5"><p className="text-[9px] font-black uppercase tracking-[.12em] text-white/65">Adulto</p>{adultRescueGames.map((game) => <BannerGameCard key={game.id} game={game}/>)}</div><div className="grid content-start gap-1.5"><p className="text-[9px] font-black uppercase tracking-[.12em] text-white/65">Master</p>{masterRescueGames.map((game) => <BannerGameCard key={game.id} game={game}/>)}</div></div></section> : null}{gameSections.filter((section) => section.key === "next").map((section) => <section key={section.key}><p className="mb-1.5 text-[9px] font-black uppercase tracking-[.14em] text-[#eac873] sm:text-[10px]">{section.title}</p><div className="grid gap-1.5 sm:grid-cols-2">{section.games.map((game) => <BannerGameCard key={game.id} game={game}/>)}</div></section>)}</div></Link> : null}
          </div>

          <div className="absolute right-4 top-3 z-10 flex items-center gap-2 sm:bottom-4 sm:left-6 sm:right-auto sm:top-auto md:bottom-6 md:left-12 lg:left-16">
            {banners.map((banner, index) => {
              const isActive = index === activeIndex;

              return (
                <button
                  key={banner.href}
                  type="button"
                  aria-label={`Ir para banner ${index + 1}`}
                  aria-pressed={isActive}
                  onClick={() => handleIndicatorClick(index)}
                  className={`h-2.5 rounded-full border border-white/20 transition ${
                    isActive
                      ? "w-7 bg-[#F2C76B]"
                      : "w-2.5 bg-white/60 hover:bg-white/80"
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function BannerGameCard({ game }: { game: BannerGame }) {
  return <div className="min-w-0 rounded-lg border border-white/10 bg-white/[0.08] px-2 py-1.5 sm:px-3 sm:py-2"><div className="text-[10px] font-bold uppercase tracking-wide text-[#eac873]">{formatBannerDate(game.scheduledAt)} · {game.category === "MASTER" ? "Master" : "Adulto"}</div><div className="mt-1 flex min-w-0 items-center gap-1 text-[11px] font-bold text-white sm:text-sm"><TeamFlag icon={game.homeIcon} className="w-4 shrink-0 sm:w-5" /><span className="min-w-0 truncate">{game.home}</span><span className="mx-0.5 text-[#eac873]">×</span><TeamFlag icon={game.awayIcon} className="w-4 shrink-0 sm:w-5" /><span className="min-w-0 truncate">{game.away}</span></div></div>;
}

function getHeroCopy(href: string) {
  if (href.startsWith("/campeonatos/interno-campao-2026")) {
    return {
      heading: "Acompanhe o Campeonato Interno XV Campão 2026",
      description:
        "Veja a tabela, os jogos e as atualizações do Campeonato Interno XV Campão 2026.",
    };
  }

  if (href === "/peladas") {
    return {
      heading: "Organize sua presença no futebol do dia sem perder tempo",
      description:
        "Veja a próxima pelada, confirme presença e acompanhe o movimento da rodada com clareza e rapidez.",
    };
  }

  return {
    heading: "Acompanhe o que vem por aí no clube com mais organização",
    description:
      "Consulte os próximos eventos, datas importantes e a agenda esportiva do XV em um só lugar.",
  };
}

function formatBannerDate(value: string | null) {
  if (!value) return "Data a definir";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Data a definir";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(date).replace(",", " ·");
}
