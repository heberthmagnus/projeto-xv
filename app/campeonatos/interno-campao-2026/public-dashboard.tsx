"use client";

import { type Dispatch, type ReactNode, type SetStateAction, useMemo, useState } from "react";
import Link from "next/link";
import { TeamFlag } from "@/components/championship/TeamFlag";
import { safeExternalUrl } from "@/lib/sponsor-links";
import { RulesModule } from "./regulation-module";
import { RoundPoster } from "./round-poster";

type Category = "ADULTO" | "MASTER";
type Tab = "CLASSIFICACAO" | "FASES_FINAIS" | "SIMULADOR" | "ESTATISTICAS" | "ELENCOS" | "REGULAMENTO" | "FOLDER";

type Team = { category: Category; order: number; name: string; slug: string | null; icon: string | null; players: string[]; shirtImageUrl?: string | null; sponsor?: { name: string; logoUrl: string } | null };
export type Game = {
  id: string;
  category: Category;
  round: number;
  order: number;
  stage: { order: number; stageType: string; name: string } | null;
  scheduledAt: string | null;
  status: "AGENDADO" | "EM_ANDAMENTO" | "FINALIZADO" | "CANCELADO";
  homeScore: number | null;
  awayScore: number | null;
  home: string;
  homeSlug: string | null;
  homeIcon: string | null;
  away: string;
  awaySlug: string | null;
  awayIcon: string | null;
  scorers: Array<{ name: string; team: string; icon: string | null; quantity: number }>;
  cards: Array<{
    playerId: string | null;
    teamId: string | null;
    name: string;
    team: string;
    teamIcon: string | null;
    quantity: number;
    type: "AMARELO" | "AZUL" | "VERMELHO";
    matchId: string;
    matchLabel: string;
    round: number;
    stage: Game["stage"];
  }>;
};

export type Suspension = { playerId: string; name: string; reason: string; team: string; icon: string | null; nextGame: string; category: Category };
type Props = { teams: Team[]; matches: Game[]; suspensions: Suspension[]; initialRounds: Record<Category, number>; initialFolderRound?: number };

const tabs: Array<{ id: Tab; label: string }> = [
  { id: "CLASSIFICACAO", label: "Classificação" },
  { id: "FASES_FINAIS", label: "Fases finais" },
  { id: "SIMULADOR", label: "Simulador" },
  { id: "ESTATISTICAS", label: "Estatísticas" },
  { id: "ELENCOS", label: "Elencos" },
  { id: "REGULAMENTO", label: "Regulamento" },
  { id: "FOLDER", label: "Folder da rodada" },
];

export function CampaoPublicDashboard({ teams, matches, suspensions, initialRounds, initialFolderRound }: Props) {
  const [category, setCategory] = useState<Category>("ADULTO");
  const [tab, setTab] = useState<Tab>(initialFolderRound ? "FOLDER" : "CLASSIFICACAO");
  const [round, setRound] = useState(() => initialRounds.ADULTO);
  const categoryTeams = useMemo(
    () => teams.filter((team) => team.category === category).sort((a, b) => a.order - b.order),
    [teams, category],
  );
  const categoryMatches = useMemo(
    () => matches.filter((match) => match.category === category),
    [matches, category],
  );
  const classificationMatches = useMemo(
    () => categoryMatches.filter((match) => !match.stage || match.stage.stageType === "RODADA"),
    [categoryMatches],
  );
  const rounds = useMemo(
    () => [...new Set(classificationMatches.map((match) => match.round))].sort((a, b) => a - b),
    [classificationMatches],
  );
  const selectedRound = rounds.includes(round) ? round : (rounds[0] ?? 1);
  const games = classificationMatches
    .filter((match) => match.round === selectedRound)
    .sort((a, b) => a.order - b.order);
  const label = category === "ADULTO" ? "Adulto" : "Master";

  function switchCategory(nextCategory: Category) {
    setCategory(nextCategory);
    setRound(initialRounds[nextCategory]);
  }

  return (
    <div className="grid gap-3 py-1.5 md:py-2">
      <section className="xv-card p-3">
        <p className="text-[0.68rem] font-bold uppercase tracking-[.16em] text-[#8B6914]">
          Campeonato Interno XV Campão 2026
        </p>
        <div className="mt-0.5 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="text-xl font-black">Central do campeonato</h1>
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center lg:justify-end">
            <div className="flex shrink-0 gap-1.5" aria-label="Categoria">
              {(["ADULTO", "MASTER"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => switchCategory(item)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-bold transition ${category === item ? "bg-[#B89020] text-white" : "border border-[#E5E7EB] bg-white text-[#303030]"}`}
                >
                  {item === "ADULTO" ? "Adulto" : "Master"}
                </button>
              ))}
            </div>
            <nav aria-label="Módulos do campeonato" className="flex min-w-0 gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
              {tabs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-bold transition ${tab === item.id ? "bg-[#1A1A1A] text-white" : "bg-[#F4F4F5] text-[#52525B] hover:bg-[#E5E7EB]"}`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </section>

      {tab === "CLASSIFICACAO" ? (
        <section className="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,0.8fr)]">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7D5A0] bg-[#FFFCF2] px-4 py-3 xl:col-span-2"><p className="text-sm font-semibold text-[#52525B]">A classificação considera somente os jogos da primeira fase.</p><button type="button" onClick={() => setTab("FASES_FINAIS")} className="rounded-xl bg-[#1A1A1A] px-4 py-2 text-sm font-black text-white hover:bg-[#303030]">Ver repescagem, semifinal e final →</button></div>
          <div className="grid content-start gap-3">
            <StandingsTable label={label} teams={categoryTeams} matches={classificationMatches} />
            <ChampionshipHighlights label={label} teams={categoryTeams} matches={classificationMatches} />
          </div>
          <RoundPanel label={label} games={games} round={selectedRound} rounds={rounds} onRoundChange={setRound} />
        </section>
      ) : null}

      {tab === "FASES_FINAIS" ? <FinalStages label={label} teams={categoryTeams} matches={categoryMatches} /> : null}

      {tab === "SIMULADOR" ? <PlayoffSimulator label={label} teams={categoryTeams} matches={categoryMatches} /> : null}
      {tab === "FOLDER" ? <RoundPoster matches={matches} initialRound={initialFolderRound ?? selectedRound} /> : null}
      {tab === "ESTATISTICAS" ? <StatisticsAndDiscipline label={label} matches={categoryMatches} suspensions={suspensions} /> : null}
      {tab === "ELENCOS" ? <RosterModule teams={categoryTeams} label={label} /> : null}
      {tab === "REGULAMENTO" ? <RulesModule /> : null}
      {tab === "CLASSIFICACAO" ? <SponsorsShowcase teams={categoryTeams} /> : null}
    </div>
  );
}

function SponsorsShowcase({ teams }: { teams: Team[] }) {
  const sponsoredTeams = teams.filter((team) => team.sponsor && safeExternalUrl(team.sponsor.logoUrl));
  if (!sponsoredTeams.length) return null;
  return <section className="xv-card"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#8B6914]">Apoio aos times</p><h2 className="mt-1 text-2xl font-black">Patrocinadores dos Times</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{sponsoredTeams.map((team) => { const sponsor = team.sponsor!; const logo = safeExternalUrl(sponsor.logoUrl)!; const shirt = safeExternalUrl(team.shirtImageUrl); return <Link key={team.name} href={team.slug ? `/campeonatos/interno-campao-2026/times/${team.slug}` : "#"} className="rounded-2xl border border-[#E5E7EB] bg-[#FCFCFC] p-4 no-underline transition hover:border-[#D4B051]"><div className="flex items-center gap-2 font-black text-[#101010]"><CountryFlag icon={team.icon} name={team.name} className="text-xl"/>{team.name}</div>{shirt ? <img src={shirt} alt={`Camisa ${team.name}`} className="mt-3 h-32 w-full rounded-xl border border-[#E5E7EB] bg-white object-contain"/> : null}<p className="mt-3 text-xs font-bold uppercase tracking-[.14em] text-[#8B6914]">Patrocínio</p><img src={logo} alt={`Logotipo ${sponsor.name}`} className="mt-2 h-14 w-28 rounded-xl border border-[#E5E7EB] bg-white object-contain p-2"/><p className="mt-2 font-bold text-[#101010]">{sponsor.name}</p></Link>; })}</div></section>;
}

type StandingEntry = { team: Team; points: number; games: number; wins: number; draws: number; losses: number; goalsFor: number; goalsAgainst: number; yellowCards: number; blueCards: number; redCards: number };
type SimulatedScore = { home?: number; away?: number };
type SimulatedScores = Record<string, SimulatedScore>;

function buildStandings(teams: Team[], matches: Game[], simulatedScores: SimulatedScores = {}) {
  const table = new Map(teams.map((team) => [team.name, { team, points: 0, games: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, yellowCards: 0, blueCards: 0, redCards: 0 }]));
  for (const match of matches) {
    const simulated = match.status === "FINALIZADO" ? null : simulatedScores[match.id];
    const homeScore = match.status === "FINALIZADO" ? match.homeScore : simulated?.home;
    const awayScore = match.status === "FINALIZADO" ? match.awayScore : simulated?.away;
    if (homeScore === null || homeScore === undefined || awayScore === null || awayScore === undefined) continue;
    const home = table.get(match.home); const away = table.get(match.away);
    if (!home || !away) continue;
    home.games += 1; away.games += 1;
    home.goalsFor += homeScore; home.goalsAgainst += awayScore;
    away.goalsFor += awayScore; away.goalsAgainst += homeScore;
    // Cartões só existem em jogos já realizados; placares simulados não podem
    // interferir nos critérios disciplinares de desempate.
    if (match.status === "FINALIZADO") {
      for (const card of match.cards) {
        const entry = table.get(card.team);
        if (!entry) continue;
        if (card.type === "VERMELHO") entry.redCards += card.quantity;
        else if (card.type === "AZUL") entry.blueCards += card.quantity;
        else entry.yellowCards += card.quantity;
      }
    }
    if (homeScore > awayScore) { home.wins += 1; home.points += 3; away.losses += 1; }
    else if (homeScore < awayScore) { away.wins += 1; away.points += 3; home.losses += 1; }
    else { home.draws += 1; away.draws += 1; home.points += 1; away.points += 1; }
  }
  return Array.from(table.values()).sort((left, right) =>
    right.points - left.points
    || right.wins - left.wins
    || (right.goalsFor - right.goalsAgainst) - (left.goalsFor - left.goalsAgainst)
    || right.goalsFor - left.goalsFor
    || left.redCards - right.redCards
    || left.blueCards - right.blueCards
    || left.yellowCards - right.yellowCards
    || left.team.order - right.team.order,
  );
}

function buildScorers(matches: Game[]) {
  const totals = new Map<string, { name: string; team: string; icon: string | null; goals: number }>();
  matches.flatMap((match) => match.scorers).forEach((item) => { const key = `${item.name}:${item.team}`; const current = totals.get(key) || { ...item, goals: 0 }; current.goals += item.quantity; totals.set(key, current); });
  return Array.from(totals.values()).sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name, "pt-BR"));
}

function ChampionshipHighlights({ label, teams, matches }: { label: string; teams: Team[]; matches: Game[] }) {
  const standings = useMemo(() => buildStandings(teams, matches), [teams, matches]);
  const scorers = useMemo(() => buildScorers(matches), [matches]);
  const teamsWithGames = standings.filter((entry) => entry.games > 0);
  const highestGoals = Math.max(...teamsWithGames.map((entry) => entry.goalsFor), 0);
  const lowestGoalsAgainst = teamsWithGames.length ? Math.min(...teamsWithGames.map((entry) => entry.goalsAgainst)) : 0;
  const bestAttack = teamsWithGames.filter((entry) => entry.goalsFor === highestGoals);
  const bestDefense = teamsWithGames.filter((entry) => entry.goalsAgainst === lowestGoalsAgainst);
  const highestScorerGoals = Math.max(...scorers.map((entry) => entry.goals), 0);
  const topScorers = scorers.filter((entry) => entry.goals === highestScorerGoals);

  return <section className="grid gap-3 sm:grid-cols-3" aria-label={`Destaques da categoria ${label}`}>
    <HighlightCard label="Melhor ataque" value={teamsWithGames.length ? `${highestGoals} gol${highestGoals === 1 ? "" : "s"}` : "Sem jogos"} tone="gold">
      {bestAttack.length ? <TeamLeaders teams={bestAttack} /> : null}
    </HighlightCard>
    <HighlightCard label="Melhor defesa" value={teamsWithGames.length ? `${lowestGoalsAgainst} gol${lowestGoalsAgainst === 1 ? " sofrido" : "s sofridos"}` : "Sem jogos"} tone="blue">
      {bestDefense.length ? <TeamLeaders teams={bestDefense} /> : null}
    </HighlightCard>
    <HighlightCard label="Artilharia" value={topScorers.length ? `${highestScorerGoals} gol${highestScorerGoals === 1 ? "" : "s"}` : "Sem gols"} tone="neutral">
      {topScorers.length ? <div className="grid gap-1.5">{topScorers.map((scorer) => <span key={`${scorer.name}:${scorer.team}`} className="inline-flex min-w-0 items-center gap-1.5 text-sm font-bold text-[#303030]"><CountryFlag icon={scorer.icon} name={scorer.team} className="text-lg"/><span className="truncate">{scorer.name}</span><span className="truncate font-medium text-[#6B7280]">· {scorer.team}</span></span>)}</div> : null}
    </HighlightCard>
  </section>;
}

function HighlightCard({ label, value, tone, children }: { label: string; value: string; tone: "gold" | "blue" | "neutral"; children: ReactNode }) {
  const toneClass = tone === "gold" ? "border-[#E8D193] bg-[#FFFCF2]" : tone === "blue" ? "border-[#C7DAF8] bg-[#F6FAFF]" : "border-[#E5E7EB] bg-white";
  const textClass = "text-[#101010]";
  const detailClass = "text-[#4B5563]";
  return <article className={`rounded-2xl border p-4 shadow-[0_8px_20px_rgba(15,23,42,0.04)] ${toneClass}`}><p className="text-[0.72rem] font-bold uppercase tracking-[.16em] text-[#8B6914]">{label}</p><p className={`mt-2 text-2xl font-black ${textClass}`}>{value}</p><div className={`mt-3 min-h-5 ${detailClass}`}>{children}</div></article>;
}

function TeamLeaders({ teams }: { teams: StandingEntry[] }) { return <div className="grid gap-1.5">{teams.map((entry) => <Link key={entry.team.name} href={entry.team.slug ? `/campeonatos/interno-campao-2026/times/${entry.team.slug}` : "#"} className="inline-flex min-w-0 items-center gap-1.5 text-sm font-bold text-[#303030] hover:text-[#8B6914]"><CountryFlag icon={entry.team.icon} name={entry.team.name} className="text-lg"/><span className="truncate">{entry.team.name}</span></Link>)}</div>; }

function StandingsTable({ label, teams, matches, simulatedScores, title = "Tabela", description }: { label: string; teams: Team[]; matches: Game[]; simulatedScores?: SimulatedScores; title?: string; description?: string }) {
  const standings = useMemo(() => buildStandings(teams, matches, simulatedScores), [teams, matches, simulatedScores]);
  return (
    <section className="xv-card overflow-hidden">
      <div className="border-b border-[#E5E7EB] pb-3">
        <p className="text-xs font-bold uppercase tracking-[.16em] text-[#8B6914]">Categoria {label}</p>
        <h2 className="mt-1 text-2xl font-black tracking-tight">{title}</h2>
        {description ? <p className="mt-1 text-sm text-[#6B7280]">{description}</p> : null}
      </div>
      <div className="xv-table-scroll">
        <table className="min-w-[760px] w-full border-collapse text-base">
          <thead>
            <tr className="border-b border-[#D4D4D8] text-left text-xs font-medium uppercase text-[#A1A1AA]">
              <th className="py-3 pr-3">Classificação</th>
              <th className="bg-[#F4F4F5] px-4 py-3 text-center">P</th>
              <th className="px-4 py-3 text-center">J</th>
              <th className="bg-[#F4F4F5] px-4 py-3 text-center">V</th>
              <th className="px-4 py-3 text-center">E</th>
              <th className="bg-[#F4F4F5] px-4 py-3 text-center">D</th>
              <th className="px-4 py-3 text-center">GP</th>
              <th className="bg-[#F4F4F5] px-4 py-3 text-center">GC</th>
              <th className="px-4 py-3 text-center">SG</th>
              <th className="bg-[#F4F4F5] px-4 py-3 text-center">%</th>
            </tr>
          </thead>
          <tbody>
            {standings.map((entry, index) => {
              const { team } = entry; const goalDifference = entry.goalsFor - entry.goalsAgainst;
              const winRate = entry.games ? Math.round((entry.points / (entry.games * 3)) * 100) : 0;
              return <tr key={team.name} className="border-b border-[#E5E7EB] text-[#444]">
                <td className="py-3 pr-3 text-lg font-medium text-[#303030]">
                  <span className="inline-flex items-center">
                    <span className={`w-9 shrink-0 font-normal ${index < 3 ? "text-[#1267E8]" : index < 6 ? "text-[#B89020]" : "text-[#159447]"}`}>{index + 1}</span>
                    <CountryFlag icon={team.icon} name={team.name} className="mr-2 w-7 shrink-0" />
                    {team.slug ? <Link href={`/campeonatos/interno-campao-2026/times/${team.slug}`} className="hover:text-[#8B6914] hover:underline">{team.name}</Link> : <span>{team.name}</span>}
                    {index < 3 ? <span className="ml-2 rounded-full bg-[#EAF2FF] px-2 py-0.5 text-[0.62rem] font-black uppercase tracking-wide text-[#1267E8]">Semifinal</span> : null}
                    {index >= 3 && index < 6 ? <span className="ml-2 rounded-full bg-[#FFF4D6] px-2 py-0.5 text-[0.62rem] font-black uppercase tracking-wide text-[#8B6914]">Repescagem</span> : null}
                  </span>
                </td>
                <td className="bg-[#F4F4F5] px-4 py-3 text-center text-lg font-black">{entry.points}</td>
                <td className="px-4 py-3 text-center">{entry.games}</td>
                <td className="bg-[#F4F4F5] px-4 py-3 text-center">{entry.wins}</td>
                <td className="px-4 py-3 text-center">{entry.draws}</td>
                <td className="bg-[#F4F4F5] px-4 py-3 text-center">{entry.losses}</td>
                <td className="px-4 py-3 text-center">{entry.goalsFor}</td>
                <td className="bg-[#F4F4F5] px-4 py-3 text-center">{entry.goalsAgainst}</td>
                <td className="px-4 py-3 text-center">{goalDifference}</td>
                <td className="bg-[#F4F4F5] px-4 py-3 text-center">{winRate}</td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FinalStages({ label, teams, matches }: { label: string; teams: Team[]; matches: Game[] }) {
  const classificationMatches = useMemo(() => matches.filter((match) => !match.stage || match.stage.stageType === "RODADA"), [matches]);
  const standings = useMemo(() => buildStandings(teams, classificationMatches), [teams, classificationMatches]);
  const [first, second, third, fourth, fifth, sixth] = standings;
  const hasSixTeams = standings.length >= 6;
  const classificationComplete = classificationMatches.length > 0 && classificationMatches.every((match) => ["FINALIZADO", "CANCELADO"].includes(match.status));
  if (!hasSixTeams) return <section className="xv-card"><h2 className="text-2xl font-black">Fases finais</h2><p className="mt-2 text-sm text-[#6B7280]">A repescagem deste regulamento é exibida quando a categoria tiver ao menos seis equipes classificadas.</p></section>;
  const team = (entry: StandingEntry | undefined, fallback: string) => entry?.team.name ?? fallback;
  const rescueGames = matches.filter((match) => match.round === 11 && match.status !== "CANCELADO");
  const rescueTeams = [{ entry: fourth, seed: 4, bonus: 1, points: 1, wins: 0, goalsFor: 0, goalsAgainst: 0 }, { entry: fifth, seed: 5, bonus: 0, points: 0, wins: 0, goalsFor: 0, goalsAgainst: 0 }, { entry: sixth, seed: 6, bonus: 0, points: 0, wins: 0, goalsFor: 0, goalsAgainst: 0 }];
  for (const game of rescueGames) {
    if (game.status !== "FINALIZADO" || game.homeScore === null || game.awayScore === null) continue;
    const home = rescueTeams.find((row) => row.entry?.team.name === game.home);
    const away = rescueTeams.find((row) => row.entry?.team.name === game.away);
    if (!home || !away) continue;
    home.goalsFor += game.homeScore; home.goalsAgainst += game.awayScore;
    away.goalsFor += game.awayScore; away.goalsAgainst += game.homeScore;
    if (game.homeScore > game.awayScore) { home.points += 3; home.wins++; }
    else if (game.awayScore > game.homeScore) { away.points += 3; away.wins++; }
    else { home.points++; away.points++; }
  }
  rescueTeams.sort((a, b) => b.points - a.points || b.wins - a.wins || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst) || b.goalsFor - a.goalsFor || (a.entry?.team.order ?? 0) - (b.entry?.team.order ?? 0));
  const rescueFixtures: Array<[StandingEntry | undefined, StandingEntry | undefined, string]> = [[fourth, sixth, "A"], [fifth, sixth, "B"], [fourth, fifth, "C"]];
  const rescueDate = label === "Master" ? "Domingo, 29/11/2026" : "Sábado, 28/11/2026";
  const rescueTimes = rescueFixtures.map((_, index) => rescueStartTime(label === "Master" ? "08:00" : "13:15", index));
  const semifinalTimes = label === "Master" ? { A: "Domingo, 06/12 · 09:15", B: "Domingo, 06/12 · 08:00" } : { A: "Domingo, 06/12 · 10:30", B: "Domingo, 06/12 · 11:45" };
  const thirdPlaceSchedule = label === "Master" ? "Sábado, 12/12 · 14:00" : "Sábado, 12/12 · 15:15";
  const finalSchedule = label === "Master" ? "Domingo, 13/12 · 08:30" : "Domingo, 13/12 · 09:45";
  const thirdPlaceMatch = matches.find((match) => match.stage?.stageType === "FINAL" && match.order === 2);
  const semifinals = matches.filter((match) => match.stage?.stageType === "SEMIFINAL");
  const semifinalA = semifinals.find((match) => match.order === 1);
  const semifinalLoser = (order: number) => {
    const game = semifinals.find((match) => match.order === order);
    if (!game || game.status !== "FINALIZADO" || game.homeScore === null || game.awayScore === null) return null;
    return game.homeScore >= game.awayScore
      ? { name: game.away, icon: game.awayIcon, slug: game.awaySlug }
      : { name: game.home, icon: game.homeIcon, slug: game.homeSlug };
  };
  const thirdHome = thirdPlaceMatch ? { name: thirdPlaceMatch.home, icon: thirdPlaceMatch.homeIcon, slug: thirdPlaceMatch.homeSlug } : semifinalLoser(1);
  const thirdAway = thirdPlaceMatch ? { name: thirdPlaceMatch.away, icon: thirdPlaceMatch.awayIcon, slug: thirdPlaceMatch.awaySlug } : semifinalLoser(2);
  return <section className="grid gap-4">
    <section className="overflow-hidden rounded-[24px] bg-[#121212] text-white shadow-[0_14px_32px_rgba(16,16,16,0.18)]">
      <div className="relative overflow-hidden px-5 py-6 sm:px-7"><div className="absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(circle_at_center,rgba(184,144,32,0.38),transparent_67%)]"/><div className="relative"><p className="text-[0.7rem] font-black uppercase tracking-[.22em] text-[#E8D193]">Campeonato Interno XV · {label}</p><div className="mt-2 flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-3xl font-black tracking-tight sm:text-4xl">Rota para a taça</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">Repescagem, semifinal e final em uma única transmissão. Os confrontos acompanham a classificação oficial.</p></div><span className={`rounded-full border px-3 py-1.5 text-xs font-black uppercase tracking-wide ${classificationComplete ? "border-[#C9A94A] bg-[#B89020] text-white" : "border-white/20 bg-white/10 text-[#F7EBC6]"}`}>{classificationComplete ? "Classificados confirmados" : "Projeção ao vivo"}</span></div></div></div>
    </section>
    <section className="grid gap-4 xl:grid-cols-[minmax(18rem,0.6fr)_minmax(0,1.4fr)]">
      <article className="xv-card overflow-hidden"><div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] pb-3"><div><p className="text-xs font-black uppercase tracking-[.16em] text-[#8B6914]">Fase 2</p><h3 className="mt-1 text-2xl font-black">Repescagem</h3></div><span className="grid h-10 w-10 place-items-center rounded-full bg-[#FFF4D6] text-lg">⚽</span></div><p className="mt-3 text-sm leading-6 text-[#6B7280]">O 4º entra com vantagem de um ponto. Os critérios de desempate são os mesmos da primeira fase.</p><div className="mt-4 overflow-hidden rounded-2xl border border-[#E5E7EB]"><div className="grid grid-cols-[1fr_3rem_3rem] bg-[#1A1A1A] px-3 py-2 text-[0.65rem] font-black uppercase tracking-[.14em] text-white/75"><span>Time</span><span className="text-center">Bônus</span><span className="text-center">Pts</span></div>{rescueTeams.map(({ entry, seed, bonus, points }) => <div key={seed} className={`grid grid-cols-[1fr_3rem_3rem] items-center border-t border-[#E5E7EB] px-3 py-3 ${seed === 4 ? "bg-[#FFFCF2]" : "bg-white"}`}><span className="flex min-w-0 items-center gap-2 font-black text-[#303030]"><span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs ${seed === 4 ? "bg-[#B89020] text-white" : "bg-[#F4F4F5] text-[#52525B]"}`}>{seed}º</span><CountryFlag icon={entry?.team.icon ?? null} name={team(entry, "A definir")} className="w-7 shrink-0"/><span className="truncate">{team(entry, "A definir")}</span></span><span className="text-center text-sm font-black text-[#8B6914]">{bonus ? "+1" : "–"}</span><span className="text-center text-lg font-black tabular-nums">{points}</span></div>)}</div><div className="mt-4 overflow-hidden rounded-2xl border border-[#E5E7EB]"><div className="bg-[#1A1A1A] px-4 py-3 text-white"><p className="text-xs font-black uppercase tracking-[.14em] text-[#E8D193]">{rescueDate}</p><p className="mt-1 text-sm font-semibold">Todos os times devem estar presentes desde {rescueTimes[0]}.</p></div><div className="divide-y divide-[#E5E7EB]">{rescueFixtures.map(([home, away, game], index) => { const actual = rescueGames.find((match) => match.order === index + 1); return <div key={game} className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-3 bg-white px-3 py-3"><time className="rounded-lg bg-[#FFF4D6] px-2 py-2 text-center text-sm font-black tabular-nums text-[#8B6914]">{rescueTimes[index]}</time><div><p className="text-[0.65rem] font-black uppercase tracking-[.14em] text-[#8B6914]">Repescagem {game}</p><div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm font-bold text-[#303030]"><span className="inline-flex items-center gap-1"><CountryFlag icon={actual?.homeIcon ?? home?.team.icon ?? null} name={actual?.home ?? team(home, "A definir")} className="w-6"/>{actual?.home ?? team(home, "A definir")}</span><span className="text-[#B89020]">{actual?.status === "FINALIZADO" && actual.homeScore !== null && actual.awayScore !== null ? `${actual.homeScore} × ${actual.awayScore}` : "×"}</span><span className="inline-flex items-center gap-1"><CountryFlag icon={actual?.awayIcon ?? away?.team.icon ?? null} name={actual?.away ?? team(away, "A definir")} className="w-6"/>{actual?.away ?? team(away, "A definir")}</span></div></div></div>; })}</div></div></article>
      <article className="xv-card overflow-hidden !border-[#B89020] !bg-[#10100F] !p-0 text-[#F5E7C6]">
        <div className="border-b border-[#B89020]/50 px-5 py-5 text-center">
          <p className="text-[0.65rem] font-black uppercase tracking-[.28em] text-[#D9B757]">Mata-mata · {label}</p>
          <h3 className="mt-1 text-2xl font-black uppercase tracking-wide text-[#F5E7C6]">Caminho até a final</h3>
        </div>
        <div className="xv-table-scroll px-4 py-8">
          <div className="grid min-w-[760px] grid-cols-[minmax(12rem,1fr)_2rem_minmax(16rem,1.2fr)_2rem_minmax(12rem,1fr)] items-center gap-1">
            <BracketMatch title="Semifinal A" schedule={semifinalTimes.A} home={`${team(first, "1º colocado")} · 1º`} homeIcon={first?.team.icon} away={semifinalA?.away ?? "Vencedor da repescagem"} awayIcon={semifinalA?.awayIcon} advantage="Empate favorece o 1º"/>
            <span aria-hidden="true" className="flex items-center text-[#D9B757]"><span className="h-px w-full bg-[#D9B757]"/>›</span>
            <BracketMatch featured showChampion title="Final" schedule={finalSchedule} home="Vencedor da semifinal A" away="Vencedor da semifinal B" advantage="Empate: prorrogação e pênaltis"/>
            <span aria-hidden="true" className="flex items-center text-[#D9B757]">‹<span className="h-px w-full bg-[#D9B757]"/></span>
            <BracketMatch title="Semifinal B" schedule={semifinalTimes.B} home={`${team(second, "2º colocado")} · 2º`} homeIcon={second?.team.icon} away={`${team(third, "3º colocado")} · 3º`} awayIcon={third?.team.icon} advantage="Empate favorece o 2º"/>
          </div>
          <div className="mx-auto mt-7 max-w-2xl border-t border-[#B89020]/50 pt-5 text-center" aria-label="Disputa do terceiro lugar">
            <p className="text-[0.65rem] font-black uppercase tracking-[.22em] text-[#D9B757]">Disputa pelo 3º lugar</p>
            <p className="mt-1 text-xs text-[#D9CBA7]">{thirdPlaceMatch?.scheduledAt ? formatGameDateTime(thirdPlaceMatch.scheduledAt) : thirdPlaceSchedule}</p>
            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_2rem_3.75rem_2rem_minmax(0,1fr)] items-center gap-2 rounded-xl border border-[#B89020] bg-[#1B1A16] px-3 py-4 text-sm font-bold text-[#F5E7C6]">
              <span className="min-w-0 text-right" title={thirdHome?.name ?? "Perdedor da semifinal A"}>{thirdHome?.slug ? <Link className="hover:underline" href={`/campeonatos/interno-campao-2026/times/${thirdHome.slug}`}>{thirdHome.name}</Link> : thirdHome?.name ?? "Perdedor da semifinal A"}</span>
              <span>{thirdHome?.icon ? <CountryFlag icon={thirdHome.icon} name={thirdHome.name} className="w-6"/> : <span aria-hidden="true" className="opacity-40">🏳️</span>}</span>
              {thirdPlaceMatch ? <Link href={`/campeonatos/interno-campao-2026/jogos/${thirdPlaceMatch.id}`} className="whitespace-nowrap text-center text-[#D9B757] hover:underline" aria-label="Ver resultado e súmula da disputa do terceiro lugar">{thirdPlaceMatch.status === "FINALIZADO" ? `${thirdPlaceMatch.homeScore} × ${thirdPlaceMatch.awayScore}` : "×"}</Link> : <span className="text-center text-[#D9B757]">×</span>}
              <span>{thirdAway?.icon ? <CountryFlag icon={thirdAway.icon} name={thirdAway.name} className="w-6"/> : <span aria-hidden="true" className="opacity-40">🏳️</span>}</span>
              <span className="min-w-0 text-left" title={thirdAway?.name ?? "Perdedor da semifinal B"}>{thirdAway?.slug ? <Link className="hover:underline" href={`/campeonatos/interno-campao-2026/times/${thirdAway.slug}`}>{thirdAway.name}</Link> : thirdAway?.name ?? "Perdedor da semifinal B"}</span>
            </div>
            <p className="mt-2 text-xs text-[#D9CBA7]">Empate: prorrogação e pênaltis</p>
          </div>
        </div>
      </article>
    </section>
  </section>;
}

function rescueStartTime(firstGame: string, index: number) {
  const [hours, minutes] = firstGame.split(":").map(Number);
  const gameMinutes = 15 + 10 + 15;
  const turnaroundMinutes = 15;
  const total = hours * 60 + minutes + index * (gameMinutes + turnaroundMinutes);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function BracketMatch({ title, schedule, home, away, homeIcon, awayIcon, advantage, featured = false, showChampion = false }: { title: string; schedule: string; home: string; away: string; homeIcon?: string | null; awayIcon?: string | null; advantage: string; featured?: boolean; showChampion?: boolean }) {
  return <div className={`min-w-0 ${featured ? "rounded-2xl border border-[#D9B757] bg-[#1B1A16] p-4 text-center" : "p-1"}`}>
    <p className="text-[0.65rem] font-black uppercase tracking-[.18em] text-[#D9B757]">{title}</p>
    <p className="mt-1 text-[0.68rem] font-bold text-[#D9CBA7]">{schedule}</p>
    {featured ? <div className="my-3 text-4xl" aria-hidden="true">🏆</div> : null}
    <div className="mt-3 overflow-hidden rounded-lg border border-[#B89020] bg-[#1B1A16] text-sm font-bold text-[#F5E7C6]">
      <p className="flex min-h-11 items-center gap-2 border-b border-[#B89020]/50 px-2.5 py-2"><span className="shrink-0">{homeIcon ? <CountryFlag icon={homeIcon} name={home} className="w-6"/> : <span aria-hidden="true" className="opacity-40">🏳️</span>}</span><span>{home}</span></p>
      <p className="flex min-h-11 items-center gap-2 px-2.5 py-2"><span className="shrink-0">{awayIcon ? <CountryFlag icon={awayIcon} name={away} className="w-6"/> : <span aria-hidden="true" className="opacity-40">🏳️</span>}</span><span>{away}</span></p>
    </div>
    <p className="mt-2 text-xs text-[#D9CBA7]">{advantage}</p>
    {showChampion ? <div className="mt-4 border-t border-[#B89020]/50 pt-3"><p className="text-[0.65rem] font-black uppercase tracking-[.18em] text-[#D9B757]">Campeão 2026</p><p className="mt-1 font-black text-[#F5E7C6]">A definir</p></div> : null}
  </div>;
}

type PlayoffScore = { home?: number; away?: number };

function PlayoffSimulator({ label, teams, matches }: { label: string; teams: Team[]; matches: Game[] }) {
  const [scores, setScores] = useState<Record<string, PlayoffScore>>({});
  const [tieWinners, setTieWinners] = useState<Record<string, string>>({});
  const classification = useMemo(() => buildStandings(teams, matches.filter((match) => !match.stage || match.stage.stageType === "RODADA")), [teams, matches]);
  const [first, second, third, fourth, fifth, sixth] = classification;
  const rescueEntries = [fourth, fifth, sixth].filter(Boolean) as StandingEntry[];
  const rescueGames = [["rescue-a", fourth, sixth, "Repescagem A"], ["rescue-b", fifth, sixth, "Repescagem B"], ["rescue-c", fourth, fifth, "Repescagem C"]] as const;
  const rescueTable = rescueEntries.map((entry) => ({ entry, points: entry === fourth ? 1 : 0, goalsFor: 0, goalsAgainst: 0, wins: 0 }));
  for (const [key, home, away] of rescueGames) {
    const score = scores[key];
    if (!home || !away || score?.home === undefined || score?.away === undefined) continue;
    const homeRow = rescueTable.find((row) => row.entry.team.name === home.team.name)!;
    const awayRow = rescueTable.find((row) => row.entry.team.name === away.team.name)!;
    homeRow.goalsFor += score.home; homeRow.goalsAgainst += score.away; awayRow.goalsFor += score.away; awayRow.goalsAgainst += score.home;
    if (score.home > score.away) { homeRow.points += 3; homeRow.wins += 1; } else if (score.away > score.home) { awayRow.points += 3; awayRow.wins += 1; } else { homeRow.points += 1; awayRow.points += 1; }
  }
  rescueTable.sort((a, b) => b.points - a.points || b.wins - a.wins || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst) || b.goalsFor - a.goalsFor || a.entry.team.order - b.entry.team.order);
  const rescueComplete = rescueGames.every(([key, home, away]) => Boolean(home && away && scores[key]?.home !== undefined && scores[key]?.away !== undefined));
  const rescueWinner = rescueComplete ? rescueTable[0]?.entry : undefined;
  const semiAHome = first; const semiAAway = rescueWinner; const semiBHome = second; const semiBAway = third;
  const semiAWinner = knockoutWinner("semi-a", semiAHome, semiAAway, true, scores, tieWinners);
  const semiBWinner = knockoutWinner("semi-b", semiBHome, semiBAway, true, scores, tieWinners);
  const semiALoser = knockoutLoser("semi-a", semiAHome, semiAAway, true, scores, tieWinners);
  const semiBLoser = knockoutLoser("semi-b", semiBHome, semiBAway, true, scores, tieWinners);
  const finalWinner = knockoutWinner("final", semiAWinner, semiBWinner, false, scores, tieWinners);
  const thirdWinner = knockoutWinner("third", semiALoser, semiBLoser, false, scores, tieWinners);

  function setScore(key: string, side: "home" | "away", value: string) {
    const number = value === "" ? undefined : Number(value);
    setScores((current) => ({ ...current, [key]: { ...current[key], [side]: Number.isInteger(number) && number! >= 0 ? number : undefined } }));
  }
  function clear() { setScores({}); setTieWinners({}); }

  return <section className="grid gap-4"><header className="xv-card"><p className="text-xs font-black uppercase tracking-[.16em] text-[#8B6914]">Categoria {label}</p><h2 className="mt-1 text-2xl font-black">Simular fases finais</h2><p className="mt-1 text-sm text-[#6B7280]">Faça seus cenários para a repescagem e o mata-mata. Nada aqui altera os resultados oficiais.</p></header><div className="grid items-start gap-4 xl:grid-cols-[minmax(20rem,.78fr)_minmax(0,1.22fr)]"><section className="xv-card"><div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3"><div><p className="text-xs font-black uppercase tracking-[.16em] text-[#8B6914]">Fase 2</p><h3 className="mt-1 text-xl font-black">Repescagem</h3></div><button type="button" onClick={clear} className="text-sm font-bold text-[#8B6914] hover:underline">Limpar</button></div><p className="mt-3 text-sm text-[#6B7280]">O 4º começa com um ponto. Preencha os três confrontos para projetar o classificado.</p><div className="mt-4 grid gap-3">{rescueGames.map(([key, home, away, title]) => <SimulationMatch key={key} gameKey={key} title={title} home={home} away={away} score={scores[key]} onChange={setScore}/>)}</div><div className="mt-4 overflow-hidden rounded-xl border border-[#E5E7EB]"><p className="bg-[#1A1A1A] px-3 py-2 text-xs font-black uppercase tracking-[.14em] text-white">Projeção da repescagem</p>{rescueTable.map((row, index) => <div key={row.entry.team.name} className={`flex items-center justify-between border-t border-[#E5E7EB] px-3 py-2 text-sm ${rescueComplete && index === 0 ? "bg-[#FFFCF2] font-black" : "bg-white"}`}><span className="inline-flex items-center gap-2"><CountryFlag icon={row.entry.team.icon} name={row.entry.team.name} className="w-6"/>{row.entry.team.name}</span><span>{row.points} pts</span></div>)}</div></section><section className="xv-card"><p className="text-xs font-black uppercase tracking-[.16em] text-[#8B6914]">Mata-mata</p><h3 className="mt-1 text-xl font-black">Seu caminho até a taça</h3><div className="mt-4 grid gap-4 lg:grid-cols-2"><SimulationMatch title="Semifinal A" home={semiAHome} away={semiAAway} score={scores["semi-a"]} onChange={setScore} gameKey="semi-a" tieMessage="Empate classifica o 1º colocado"/><SimulationMatch title="Semifinal B" home={semiBHome} away={semiBAway} score={scores["semi-b"]} onChange={setScore} gameKey="semi-b" tieMessage="Empate classifica o 2º colocado"/><SimulationMatch title="Disputa do 3º lugar" home={semiALoser} away={semiBLoser} score={scores.third} onChange={setScore} gameKey="third" tieWinner={tieWinners.third} onTieWinner={setTieWinners}/><SimulationMatch title="Final" home={semiAWinner} away={semiBWinner} score={scores.final} onChange={setScore} gameKey="final" tieWinner={tieWinners.final} onTieWinner={setTieWinners}/></div><div className="mt-5 rounded-2xl border border-[#E8D193] bg-[#FFFCF2] p-4 text-center"><p className="text-3xl">🏆</p><p className="mt-1 text-xs font-black uppercase tracking-[.18em] text-[#8B6914]">Campeão projetado</p><p className="mt-1 text-xl font-black">{finalWinner?.team.name ?? "A definir"}</p>{thirdWinner ? <p className="mt-2 text-sm font-semibold text-[#6B7280]">🥉 3º lugar: {thirdWinner.team.name}</p> : null}</div></section></div></section>;
}

function knockoutWinner(key: string, home: StandingEntry | undefined, away: StandingEntry | undefined, homeHasDrawAdvantage: boolean, scores: Record<string, PlayoffScore>, tieWinners: Record<string, string>) { const score = scores[key]; if (!home || !away || score?.home === undefined || score?.away === undefined) return undefined; if (score.home > score.away) return home; if (score.away > score.home) return away; return homeHasDrawAdvantage ? home : [home, away].find((entry) => entry.team.name === tieWinners[key]); }
function knockoutLoser(key: string, home: StandingEntry | undefined, away: StandingEntry | undefined, homeHasDrawAdvantage: boolean, scores: Record<string, PlayoffScore>, tieWinners: Record<string, string>) { const winner = knockoutWinner(key, home, away, homeHasDrawAdvantage, scores, tieWinners); return winner?.team.name === home?.team.name ? away : winner?.team.name === away?.team.name ? home : undefined; }

function SimulationMatch({ title, home, away, score, onChange, gameKey, tieMessage, tieWinner, onTieWinner }: { title: string; home: StandingEntry | undefined; away: StandingEntry | undefined; score?: PlayoffScore; onChange: (key: string, side: "home" | "away", value: string) => void; gameKey?: string; tieMessage?: string; tieWinner?: string; onTieWinner?: Dispatch<SetStateAction<Record<string, string>>> }) { const key = gameKey ?? title; const draw = score?.home !== undefined && score.home === score.away; return <article className="rounded-xl border border-[#E5E7EB] bg-[#FCFCFC] p-3"><p className="text-xs font-black uppercase tracking-[.14em] text-[#8B6914]">{title}</p><div className="mt-3 grid grid-cols-[minmax(0,1fr)_2rem_2.5rem_1rem_2.5rem_2rem_minmax(0,1fr)] items-center gap-1"><span className="justify-self-end">{home?.team.icon ? <CountryFlag icon={home.team.icon} name={home.team.name} className="w-6"/> : null}</span><span className="truncate text-right text-sm font-bold">{home?.team.name ?? "A definir"}</span><input type="number" min="0" inputMode="numeric" value={score?.home ?? ""} onChange={(event) => onChange(key, "home", event.target.value)} className="h-9 rounded-lg border border-[#D4D4D8] bg-white text-center font-black" aria-label={`Placar de ${home?.team.name ?? "casa"}`}/><span className="text-center text-[#8B6914]">×</span><input type="number" min="0" inputMode="numeric" value={score?.away ?? ""} onChange={(event) => onChange(key, "away", event.target.value)} className="h-9 rounded-lg border border-[#D4D4D8] bg-white text-center font-black" aria-label={`Placar de ${away?.team.name ?? "visitante"}`}/><span>{away?.team.icon ? <CountryFlag icon={away.team.icon} name={away.team.name} className="w-6"/> : null}</span><span className="truncate text-left text-sm font-bold">{away?.team.name ?? "A definir"}</span></div>{tieMessage ? <p className="mt-2 text-xs text-[#6B7280]">{tieMessage}</p> : null}{draw && onTieWinner && home && away ? <div className="mt-3"><p className="text-xs font-semibold text-[#6B7280]">Quem vence na prorrogação/pênaltis?</p><div className="mt-2 flex flex-wrap gap-2"><button type="button" onClick={() => onTieWinner((current) => ({ ...current, [key]: home.team.name }))} className={`rounded-lg px-2 py-1 text-xs font-bold ${tieWinner === home.team.name ? "bg-[#B89020] text-white" : "border border-[#D4D4D8]"}`}>{home.team.name}</button><button type="button" onClick={() => onTieWinner((current) => ({ ...current, [key]: away.team.name }))} className={`rounded-lg px-2 py-1 text-xs font-bold ${tieWinner === away.team.name ? "bg-[#B89020] text-white" : "border border-[#D4D4D8]"}`}>{away.team.name}</button></div></div> : null}</article>; }

function RoundPanel({ label, games, round, rounds, onRoundChange }: { label: string; games: Game[]; round: number; rounds: number[]; onRoundChange: (round: number) => void }) {
  const phaseName = getPhaseName(round, games);
  return (
    <section className="xv-card">
      <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[#8B6914]">Categoria {label}</p>
          <h2 className="mt-1 text-2xl font-black tracking-tight">{phaseName}</h2>
        </div>
        <select value={round} onChange={(event) => onRoundChange(Number(event.target.value))} className="rounded-xl border border-[#D4D4D8] bg-white px-3 py-2 text-sm font-bold">
          {rounds.map((item) => <option key={item} value={item}>{getPhaseName(item, item === round ? games : [])}</option>)}
        </select>
      </div>
      <div className="divide-y divide-[#E5E7EB]">
        {games.map((game) => <article key={game.id} className="py-5 text-center"><p className="text-sm font-bold text-[#57534E]">{formatGameDateTime(game.scheduledAt)}</p><div className="mt-2 grid grid-cols-[minmax(0,1fr)_2rem_3.75rem_2rem_minmax(0,1fr)] items-center gap-2 text-lg"><span className="truncate text-right font-semibold">{game.homeSlug ? <Link className="hover:text-[#8B6914] hover:underline" href={`/campeonatos/interno-campao-2026/times/${game.homeSlug}`}>{game.home}</Link> : game.home}</span><CountryFlag icon={game.homeIcon} name={game.home} className="text-xl"/><Link href={`/campeonatos/interno-campao-2026/jogos/${game.id}`} className="whitespace-nowrap text-center font-black text-[#8B6914] hover:underline" aria-label={`Ver resultado e súmula de ${game.home} x ${game.away}`}>{game.status === "FINALIZADO" ? `${game.homeScore} × ${game.awayScore}` : "×"}</Link><CountryFlag icon={game.awayIcon} name={game.away} className="text-xl"/><span className="truncate text-left font-semibold">{game.awaySlug ? <Link className="hover:text-[#8B6914] hover:underline" href={`/campeonatos/interno-campao-2026/times/${game.awaySlug}`}>{game.away}</Link> : game.away}</span></div><Link href={`/campeonatos/interno-campao-2026/jogos/${game.id}`} className="mt-2 inline-block text-sm font-bold text-[#8B6914] hover:underline">Ver resultado e súmula</Link></article>)}
      </div>
    </section>
  );
}

function getPhaseName(round: number, games: Game[]) {
  const stage = games[0]?.stage;
  if (stage?.name) return stage.name;
  if (round === 11) return "Repescagem";
  if (round === 12) return "Semifinais";
  if (round === 13) return "Finais e disputa de 3º lugar";
  return `${round}ª rodada`;
}

function StatisticsAndDiscipline({ label, matches, suspensions }: { label: string; matches: Game[]; suspensions: Suspension[] }) {
  return <section className="grid gap-3"><div className="xv-card py-3"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#8B6914]">Categoria {label}</p><h2 className="mt-1 text-2xl font-black">Estatísticas e disciplina</h2><p className="mt-1 text-sm text-[#6B7280]">Artilharia e situação disciplinar da categoria em uma única visão.</p></div><div className="grid items-start gap-3 xl:grid-cols-2"><ScorersModule label={label} matches={matches} /><CardsModule label={label} matches={matches} suspensions={suspensions} /></div></section>;
}

export function ScorersModule({ label, matches, teamName }: { label: string; matches: Game[]; teamName?: string }) {
  const scorers = useMemo(() => buildScorers(matches), [matches]);
  return <StatsModule title="Artilharia" description={teamName ? `Jogadores de ${teamName} com gols no campeonato.` : `Todos os jogadores com gol no ${label}.`} empty="Nenhum gol lançado ainda." rows={scorers.map((item) => ({ label: <span className="inline-flex items-center gap-2"><CountryFlag icon={item.icon} name={item.team} className="text-xl" />{item.name}</span>, value: `⚽ ${item.goals}` }))} />;
}

export function CardsModule({ label, matches, suspensions }: { label: string; matches: Game[]; suspensions: Suspension[] }) {
  const category: Category = label === "Adulto" ? "ADULTO" : "MASTER";
  const categorySuspensions = suspensions.filter((item) => item.category === category);
  const players = useMemo(() => {
    type CardType = Game["cards"][number]["type"];
    type GameCards = { label: string; round: number; stage: Game["stage"]; totals: Record<CardType, number> };
    type PlayerCards = { playerId: string | null; name: string; team: string; icon: string | null; totals: Record<CardType, number>; yellowBalance: number; games: Map<string, GameCards> };
    const emptyTotals = (): Record<CardType, number> => ({ AMARELO: 0, AZUL: 0, VERMELHO: 0 });
    const grouped = new Map<string, PlayerCards>();

    for (const item of matches.flatMap((match) => match.cards || [])) {
      if (!item?.name || !item?.type || item.quantity < 1) continue;
      const fallbackKey = `${item.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR")}:${item.team}`;
      const key = item.playerId && item.teamId ? `profile:${item.teamId}:${item.playerId}` : `legacy:${fallbackKey}`;
      const player = grouped.get(key) || { playerId: item.playerId, name: item.name, team: item.team, icon: item.teamIcon, totals: emptyTotals(), yellowBalance: 0, games: new Map<string, GameCards>() };
      const game = player.games.get(item.matchId) || { label: item.matchLabel, round: item.round, stage: item.stage, totals: emptyTotals() };
      game.totals[item.type] += item.quantity;
      player.games.set(item.matchId, game);
      grouped.set(key, player);
    }

    for (const player of grouped.values()) {
      player.totals = emptyTotals();
      player.yellowBalance = 0;
      let leftClassificationStage = false;
      for (const game of Array.from(player.games.values()).sort((a, b) => (a.stage?.order ?? 0) - (b.stage?.order ?? 0) || a.round - b.round || a.label.localeCompare(b.label, "pt-BR"))) {
        const isClassification = !game.stage || game.stage.stageType === "RODADA";
        // Art. 15: os amarelos da fase classificatória não seguem para as fases finais.
        if (!isClassification && !leftClassificationStage) {
          player.yellowBalance = 0;
          leftClassificationStage = true;
        }
        // O histórico precisa reproduzir exatamente o que foi lançado na súmula.
        // Para a regra disciplinar, porém, vermelho anula amarelo/azul no mesmo
        // jogo e azul ocupa a mesma posição de um amarelo no acumulado.
        const yellowForAccumulation = game.totals.VERMELHO > 0
          ? 0
          : game.totals.AMARELO > 0 || game.totals.AZUL > 0
            ? 1
            : 0;
        player.yellowBalance = (player.yellowBalance + yellowForAccumulation) % 3;
        for (const type of ["AMARELO", "AZUL", "VERMELHO"] as const) player.totals[type] += game.totals[type];
      }
    }

    return Array.from(grouped.values()).sort((a, b) => {
      const totalA = a.totals.AMARELO + a.totals.AZUL + a.totals.VERMELHO;
      const totalB = b.totals.AMARELO + b.totals.AZUL + b.totals.VERMELHO;
      return totalB - totalA || a.name.localeCompare(b.name, "pt-BR");
    });
  }, [matches]);
  const pendingPlayers = players.filter((player) => player.yellowBalance === 2 && !categorySuspensions.some((item) => item.playerId === player.playerId && item.team === player.team));

  return (
    <section className="xv-card">
      <div className="border-b border-[#E5E7EB] pb-3">
        <p className="text-xs font-bold uppercase tracking-[.16em] text-[#8B6914]">Categoria {label}</p>
        <h2 className="mt-1 text-2xl font-black">Disciplina</h2>
        <p className="mt-1 text-sm text-[#6B7280]">Suspensões, pendurados e histórico de cartões.</p>
      </div>
      {categorySuspensions.length || pendingPlayers.length ? <div className="mt-4 grid gap-3 lg:grid-cols-2">{categorySuspensions.length ? <div className="rounded-2xl border border-[#F0C6C2] bg-[#FFF5F4] p-4"><p className="text-xs font-black uppercase tracking-[.14em] text-[#B42318]">Suspensos na próxima partida</p><ul className="mt-2 grid gap-2 text-sm">{categorySuspensions.map((item) => <li key={`${item.playerId}:${item.team}`}><span className="inline-flex items-center gap-1.5"><CountryFlag icon={item.icon} name={item.team} className="text-lg"/><strong>{item.name}</strong> · {item.team} · {item.reason}</span><span className="block text-[#6B7280]">{item.nextGame}</span></li>)}</ul></div> : null}{pendingPlayers.length ? <div className="rounded-2xl border border-[#F2D38A] bg-[#FFFBEB] p-4"><p className="text-xs font-black uppercase tracking-[.14em] text-[#855D00]">Pendurado(s) para a próxima rodada</p><p className="mt-1 text-sm text-[#6B7280]">Com 2 cartões no saldo vigente; o próximo amarelo ou azul gera suspensão automática.</p><ul className="mt-2 grid gap-2 text-sm">{pendingPlayers.map((player) => <li key={`${player.playerId}:${player.team}`} className="flex flex-wrap items-center gap-1.5"><CountryFlag icon={player.icon} name={player.team} className="text-lg"/><strong>{player.name}</strong> · {player.team} <YellowCard count={2} compact /></li>)}</ul></div> : null}</div> : null}
      {players.length ? (
        <div className="mt-3 grid gap-2">
          {players.map((player) => {
            const suspension = categorySuspensions.find((item) => item.playerId === player.playerId && item.team === player.team);
            return (
            <article key={`${player.name}:${player.team}`} className="rounded-xl border border-[#E5E7EB] bg-[#FCFCFC] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><h3 className="flex items-center gap-1.5 font-black text-[#303030]"><CountryFlag icon={player.icon} name={player.team} className="text-lg"/>{player.name}</h3><p className="text-sm text-[#6B7280]">{player.team}</p><p className={`mt-1 flex w-fit items-center gap-1 rounded-full px-2 py-1 text-xs font-bold ${player.yellowBalance === 2 ? "bg-[#FFF0B8] text-[#855D00]" : "bg-[#F4F4F5] text-[#52525B]"}`}>Saldo vigente: <YellowCard count={player.yellowBalance} compact /></p>{suspension ? <p className="mt-1 w-fit rounded-full bg-[#FFF0F0] px-2 py-1 text-xs font-bold text-[#B42318]">Suspenso · {suspension.reason} · {suspension.nextGame}</p> : null}</div>
                <CardTotals totals={player.totals} />
              </div>
              <ul className="mt-2 divide-y divide-[#E5E7EB] border-t border-[#E5E7EB]">
                {Array.from(player.games.values()).map((game) => (
                  <li key={game.label} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                    <span className="font-semibold text-[#4B5563]">{game.label}</span>
                    <CardTotals totals={game.totals} compact />
                  </li>
                ))}
              </ul>
            </article>
            );
          })}
        </div>
      ) : <p className="py-10 text-center text-[#6B7280]">Nenhum cartão lançado ainda.</p>}
    </section>
  );
}

function CardTotals({ totals, compact = false }: { totals: { AMARELO: number; AZUL: number; VERMELHO: number }; compact?: boolean }) {
  const entries = [
    ["AMARELO", "bg-[#FFF7D6] text-[#855D00]"],
    ["AZUL", "bg-[#E9F1FF] text-[#1952A6]"],
    ["VERMELHO", "bg-[#FFF0F0] text-[#B42318]"],
  ] as const;
  return <span className="flex items-center gap-1.5" aria-label="Cartões"><span className="sr-only">Cartões: </span>{entries.filter(([type]) => totals[type] > 0).map(([type, color]) => <span key={type} className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 font-bold ${compact ? "text-xs" : "text-sm"} ${color}`}><span aria-hidden className={`inline-block h-4 w-3 rounded-sm border border-black/10 ${type === "AMARELO" ? "bg-[#FACC15]" : type === "AZUL" ? "bg-[#60A5FA]" : "bg-[#EF4444]"}`}/>{totals[type]}</span>)}</span>;
}

function YellowCard({ count, compact = false }: { count: number; compact?: boolean }) {
  return <span className={`inline-flex items-center gap-1 ${compact ? "text-xs" : "text-sm"}`}><span aria-hidden className="inline-block h-3.5 w-2.5 rounded-sm border border-[#D9A900] bg-[#FACC15]"/>{count}</span>;
}

function StatsModule({ title, description, empty, rows }: { title: string; description: string; empty: string; rows: Array<{ label: ReactNode; value: string }> }) {
  return <section className="xv-card"><div className="border-b border-[#E5E7EB] pb-2"><h2 className="text-2xl font-black">{title}</h2><p className="mt-1 text-sm text-[#6B7280]">{description}</p></div>{rows.length ? <div className="mt-2 divide-y divide-[#E5E7EB]">{rows.map((row, index) => <div key={`${row.label}-${index}`} className="flex items-center justify-between gap-4 px-2 py-2.5"><span className="font-semibold text-[#303030]">{row.label}</span><strong>{row.value}</strong></div>)}</div> : <p className="py-8 text-center text-[#6B7280]">{empty}</p>}</section>;
}

function RosterModule({ teams, label }: { teams: Team[]; label: string }) {
  return <section className="xv-card"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#8B6914]">Categoria {label}</p><h2 className="mt-1 text-2xl font-black">Elencos</h2><div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{teams.map((team) => <article key={team.name} className="rounded-2xl border border-[#E5E7EB] bg-[#FCFCFC] p-4"><h3 className="flex items-center gap-2 font-black"><CountryFlag icon={team.icon} name={team.name} className="text-xl"/>{team.slug ? <Link className="hover:text-[#8B6914] hover:underline" href={`/campeonatos/interno-campao-2026/times/${team.slug}`}>{team.name}</Link> : team.name}</h3><ol className="mt-3 grid gap-1.5 text-sm text-[#374151]">{team.players.map((player, index) => <li key={`${team.name}-${player}`}><span className="mr-2 text-[#8B6914]">{index + 1}.</span>{player}</li>)}</ol></article>)}</div></section>;
}

function CountryFlag({ icon, className = "" }: { icon: string | null; name: string; className?: string }) {
  return <TeamFlag icon={icon} className={className} />;
}

function formatGameDateTime(value: string | null) {
  if (!value) return "Data a definir";
  return new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(value));
}
