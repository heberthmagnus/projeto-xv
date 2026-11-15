import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { DatabaseUnavailableNotice } from "@/components/ui/DatabaseUnavailableNotice";
import { TeamFlag } from "@/components/championship/TeamFlag";
import { getChampionshipTeamPublicPageData } from "@/lib/championships";
import { executePrismaWithFallback } from "@/lib/prisma-safe";
import { getChampionshipTeamBasePath } from "@/lib/routes";
import { CampaoTeamHubHeader } from "@/app/campeonatos/interno-campao-2026/team-hub-header";
import { TeamSponsorPresentation } from "@/components/championship/TeamSponsorPresentation";
import { CampaoTeamPage } from "@/app/campeonatos/interno-campao-2026/team-page";

type Params = Promise<{
  slug: string;
  teamSlug: string;
}>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug, teamSlug } = await params;
  const { data: championship } = await executePrismaWithFallback(
    () => getChampionshipTeamPublicPageData(slug, teamSlug),
    null,
    `campeonatos:${slug}:team:${teamSlug}:metadata`,
  );

  if (!championship) {
    return {
      title: "Time não encontrado | Clube Quinze Veranistas",
    };
  }

  return {
    title: `${formatTeamDisplayName(championship.teamEntry.team.name, championship.teamEntry.team.icon)} | ${championship.name}`,
    description: `Elenco, jogos e acompanhamento público do ${formatTeamDisplayName(championship.teamEntry.team.name, championship.teamEntry.team.icon)} em ${championship.name}.`,
  };
}

export default async function ChampionshipTeamPublicPage({
  params,
}: {
  params: Params;
}) {
  await connection();

  const { slug, teamSlug } = await params;
  const { data: championship, databaseUnavailable } = await executePrismaWithFallback(
    () => getChampionshipTeamPublicPageData(slug, teamSlug),
    null,
    `campeonatos:${slug}:team:${teamSlug}`,
  );

  if (databaseUnavailable) {
    return (
      <main className="xv-page-shell-soft">
        <div className="xv-page-container xv-page-container-medium">
          <DatabaseUnavailableNotice description="A página pública do time não pôde buscar os dados mais recentes agora. Tente novamente em alguns instantes." />
        </div>
      </main>
    );
  }

  if (!championship) {
    notFound();
  }

  const team = championship.teamEntry.team;
  const standing = championship.currentStanding;
  const isCampao = slug === "interno-campao-2026";
  const completedMatches = championship.teamMatches.filter((match) =>
    match.status === "FINALIZADO" && match.teamScore !== null && match.opponentScore !== null,
  );
  const recentResults = completedMatches.slice(-5).reverse().map((match) =>
    match.teamScore! > match.opponentScore! ? "V" : match.teamScore === match.opponentScore ? "E" : "D",
  );
  const scorers = new Map<string, number>();
  const cards = { yellow: 0, blue: 0, red: 0 };
  for (const match of championship.matches) {
    if (match.homeTeam.id !== team.id && match.awayTeam.id !== team.id) continue;
    for (const item of match.participations) {
      if (item.teamId !== team.id) continue;
      const name = item.player.nickname || item.player.fullName;
      if (item.goals) scorers.set(name, (scorers.get(name) ?? 0) + item.goals);
      cards.yellow += item.yellowCards;
      cards.red += item.redCards;
    }
    cards.blue += match.events.filter((event) => event.teamId === team.id).reduce((total, event) => total + event.quantity, 0);
  }
  const topScorers = [...scorers].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"));

  if (isCampao) return <CampaoTeamPage championship={championship} now={new Date().getTime()} />;

  return (
    <main className="xv-page-shell-soft">
      <div className="xv-page-container xv-page-container-medium">
        {isCampao ? <CampaoTeamHubHeader category={championship.teamEntry.groupLabel === "MASTER" ? "MASTER" : "ADULTO"} /> : null}
        <TeamSponsorPresentation sponsor={championship.teamEntry.sponsors[0]?.sponsor} shirtImageUrl={championship.teamEntry.shirtImageUrl} />
        <section className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
          <article id="elenco" className="xv-card overflow-hidden scroll-mt-28">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex rounded-full bg-[#F6E8BD] px-3 py-1 text-[0.72rem] font-bold uppercase tracking-[0.16em] text-[#8B6914]">
                  Elenco atual
                </span>
                <h2 className="mt-3 text-[1.55rem] font-black tracking-tight text-[#101010]">
                  Jogadores do time
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#4B5563]">
                  Base publica montada em cima do que ja existe em{" "}
                  <strong>ChampionshipPlayer</strong> e nas inscricoes do campeonato.
                </p>
              </div>
              <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-right">
                <div className="text-[0.72rem] font-bold uppercase tracking-[0.16em] text-[#8B6914]">
                  Jogadores
                </div>
                <div className="text-xl font-black text-[#101010]">{team.players.length}</div>
              </div>
            </div>

            {team.players.length === 0 ? (
              <EmptyPanel
                title="Elenco em montagem"
                description="Os times placeholder ja podem existir publicamente, e o elenco real entra depois da divisao final do campeonato."
              />
            ) : (
              <>
                <div className="xv-mobile-card-grid md:hidden">
                  {team.players.map((player) => (
                    <article
                      key={`${player.id}-mobile`}
                      className="rounded-[18px] border border-[#E5E7EB] bg-[#FCFCFC] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-lg font-black text-[#101010]">
                            {player.registration.nickname || player.registration.fullName}
                          </div>
                          {player.registration.nickname ? (
                            <div className="mt-1 text-sm text-[#6B7280]">
                              {player.registration.fullName}
                            </div>
                          ) : null}
                        </div>
                        <div className="rounded-2xl bg-[#171717] px-3 py-2 text-center text-white">
                          <div className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-white/60">
                            Camisa
                          </div>
                          <div className="text-lg font-black">{player.squadNumber ?? "-"}</div>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-2">
                        <MobilePlayerStat
                          label="Posição"
                          value={getPositionLabel(player.registration.preferredPosition)}
                        />
                      </div>
                    </article>
                  ))}
                </div>

                <div className="hidden md:block xv-table-scroll">
                  <table className="min-w-full border-separate border-spacing-0 text-sm">
                    <thead>
                      <tr className="text-left text-[0.74rem] uppercase tracking-[0.14em] text-[#6B7280]">
                        <th className="border-b border-[#E5E7EB] px-3 py-3">Camisa</th>
                        <th className="border-b border-[#E5E7EB] px-3 py-3">Jogador</th>
                        <th className="border-b border-[#E5E7EB] px-3 py-3">Posicao</th>
                      </tr>
                    </thead>
                    <tbody>
                      {team.players.map((player) => (
                        <tr key={player.id} className="bg-white even:bg-[#FCFCFC]">
                          <td className="border-b border-[#F1F5F9] px-3 py-3 font-black text-[#101010]">
                            {player.squadNumber ?? "-"}
                          </td>
                          <td className="border-b border-[#F1F5F9] px-3 py-3">
                            <div className="font-bold text-[#101010]">
                              {player.registration.nickname || player.registration.fullName}
                            </div>
                            {player.registration.nickname ? (
                              <div className="mt-0.5 text-xs text-[#6B7280]">
                                {player.registration.fullName}
                              </div>
                            ) : null}
                          </td>
                          <td className="border-b border-[#F1F5F9] px-3 py-3 text-[#374151]">
                            {getPositionLabel(player.registration.preferredPosition)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </article>

          <div className="grid gap-4">
            <article className="xv-card">
              <span className="inline-flex rounded-full bg-[#E9EEF9] px-3 py-1 text-[0.72rem] font-bold uppercase tracking-[0.16em] text-[#3450A1]">
                Momento atual
              </span>
              <h2 className="mt-3 text-[1.35rem] font-black tracking-tight text-[#101010]">
                Resumo do time
              </h2>
              <div className="mt-4 grid gap-3">
                <StatCard label="Posicao" value={standing?.rank ? `${standing.rank}º` : "-"} />
                <StatCard label="Pontos" value={String(standing?.points ?? 0)} />
                <StatCard
                  label="Saldo"
                  value={String(standing?.goalDifference ?? 0)}
                />
                <StatCard label="Gols pro" value={String(standing?.goalsFor ?? 0)} />
              </div>
            </article>

            <article className="xv-card">
              <span className="inline-flex rounded-full bg-[#F3F4F6] px-3 py-1 text-[0.72rem] font-bold uppercase tracking-[0.16em] text-[#4B5563]">
                Campanha e disciplina
              </span>
              <h2 className="mt-3 text-[1.35rem] font-black tracking-tight text-[#101010]">
                Estatísticas do time
              </h2>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  ["Jogos", standing?.gamesPlayed ?? completedMatches.length],
                  ["Vitórias", standing?.wins ?? 0],
                  ["Empates", standing?.draws ?? 0],
                  ["Derrotas", standing?.losses ?? 0],
                  ["Gols feitos", standing?.goalsFor ?? 0],
                  ["Gols sofridos", standing?.goalsAgainst ?? 0],
                ].map(([label, value]) => <div key={label} className="rounded-xl bg-[#F8F7F4] p-3 text-center"><div className="text-xs font-semibold text-[#6B7280]">{label}</div><div className="mt-1 text-xl font-black">{value}</div></div>)}
              </div>
              <div className="mt-4 rounded-xl border border-[#E5E7EB] p-3"><h3 className="text-sm font-black">Últimos resultados</h3><p className="mt-2 text-sm text-[#4B5563]">{recentResults.length ? recentResults.join(" · ") + " (V vitória, E empate, D derrota)" : "Nenhum jogo finalizado."}</p></div>
              <div className="mt-3 rounded-xl border border-[#E5E7EB] p-3"><h3 className="text-sm font-black">Artilheiros do time</h3>{topScorers.length ? <ol className="mt-2 space-y-1 text-sm">{topScorers.map(([name, goals]) => <li key={name} className="flex justify-between gap-3"><span>{name}</span><strong>{goals} {goals === 1 ? "gol" : "gols"}</strong></li>)}</ol> : <p className="mt-2 text-sm text-[#6B7280]">Nenhum gol atribuído a jogador.</p>}</div>
              <div className="mt-3 rounded-xl border border-[#E5E7EB] p-3"><h3 className="text-sm font-black">Cartões registrados</h3><p className="mt-2 text-sm text-[#4B5563]">Amarelos: {cards.yellow} · Azuis: {cards.blue} · Vermelhos: {cards.red}</p></div>
            </article>
          </div>
        </section>

        {isCampao ? <CampaoTeamMatchesPanel team={team} matches={championship.teamMatches} championshipSlug={championship.slug} /> : <section id="jogos" className="xv-card scroll-mt-28">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex rounded-full bg-[#E9EEF9] px-3 py-1 text-[0.72rem] font-bold uppercase tracking-[0.16em] text-[#3450A1]">
                Agenda e resultados
              </span>
              <h2 className="mt-3 text-[1.55rem] font-black tracking-tight text-[#101010]">
                Jogos do time
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#4B5563]">
                Lista unica montada a partir dos jogos em que o time aparece como
                mandante ou visitante, sem criar regra paralela.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-right">
              <div className="text-[0.72rem] font-bold uppercase tracking-[0.16em] text-[#3450A1]">
                Partidas
              </div>
              <div className="text-xl font-black text-[#101010]">
                {championship.teamMatches.length}
              </div>
            </div>
          </div>

          {championship.teamMatches.length === 0 ? (
            <EmptyPanel
              title="Agenda ainda vazia"
              description="Quando a tabela do campeonato existir para este time, os confrontos aparecem aqui automaticamente."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {championship.teamMatches.map((match) => (
                <article
                  key={match.id}
                  className="rounded-[22px] border border-[#E5E7EB] bg-[#FCFCFC] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-[#3450A1]">
                        {getStageLabel(match.stage?.name, match.round)}
                      </div>
                      <div className="mt-2 text-lg font-black text-[#101010]">
                        {match.isHome ? "vs" : "@"}{" "}
                        {match.opponent.slug ? (
                          <Link
                            href={getChampionshipTeamBasePath(
                              championship.slug,
                              match.opponent.slug,
                            )}
                            className="transition hover:text-[#8B6914]"
                          ><span className="inline-flex items-center gap-2"><TeamFlag icon={match.opponent.icon} className="w-6" />{match.opponent.shortName || match.opponent.name}</span></Link>
                        ) : (
                          <span className="inline-flex items-center gap-2"><TeamFlag icon={match.opponent.icon} className="w-6" />{match.opponent.shortName || match.opponent.name}</span>
                        )}
                      </div>
                    </div>

                    <MatchStatusBadge status={match.status} />
                  </div>

                  <div className="mt-4 grid gap-3 text-sm text-[#4B5563] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                    <div className="grid gap-2">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        <span>
                          <strong className="text-[#101010]">Fase/Rodada:</strong>{" "}
                          {getStageRoundLabel(match.stage?.name, match.round, match.roundNumber)}
                        </span>
                        <span>
                          <strong className="text-[#101010]">Mando:</strong>{" "}
                          {match.isHome ? "Mandante" : "Visitante"}
                        </span>
                      </div>
                      <div>
                        <strong className="text-[#101010]">Data:</strong>{" "}
                        {formatMatchDateTime(match.scheduledAt)}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 text-center">
                      <div className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-[#6B7280]">
                        Placar
                      </div>
                      <div className="mt-1 text-xl font-black text-[#101010]">
                        {getScoreLabel(match.status, match.teamScore, match.opponentScore)}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>}
      </div>
    </main>
  );
}

function CampaoTeamMatchesPanel({ team, matches, championshipSlug }: { team: { name: string; shortName: string | null; slug: string | null; icon: string | null }; championshipSlug: string; matches: Array<{ id: string; scheduledAt: Date | null; isHome: boolean; opponent: { name: string; shortName: string | null; slug: string | null; icon: string | null } }> }) {
  return <section id="jogos" className="xv-card scroll-mt-28"><div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#8B6914]">Jogos de {team.shortName || team.name}</p><h2 className="mt-1 text-2xl font-black tracking-tight">Calendário</h2></div><span className="rounded-xl border border-[#D4D4D8] px-4 py-2 text-sm font-bold">{matches.length} partidas</span></div><div className="divide-y divide-[#E5E7EB]">{matches.map((match) => { const home = match.isHome ? team : match.opponent; const away = match.isHome ? match.opponent : team; return <article key={match.id} className="py-8 text-center"><p className="text-base font-bold text-[#57534E]">{formatCampaoMatchDateTime(match.scheduledAt)}</p><div className="mt-3 grid grid-cols-[minmax(0,1fr)_2rem_1.25rem_2rem_minmax(0,1fr)] items-center gap-2 text-xl"><span className="truncate text-right font-semibold">{home.shortName || home.name}</span><TeamFlag icon={home.icon} className="w-7 justify-self-center" /><strong className="text-center text-[#A3A3A3]">×</strong><TeamFlag icon={away.icon} className="w-7 justify-self-center" /><span className="truncate text-left font-semibold">{away.slug ? <Link href={getChampionshipTeamBasePath(championshipSlug, away.slug)} className="hover:text-[#8B6914] hover:underline">{away.shortName || away.name}</Link> : away.shortName || away.name}</span></div></article>})}</div></section>;
}

function formatCampaoMatchDateTime(date: Date | null) { return date ? new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(date) : "Data a definir"; }

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-[#FCFCFC] p-4">
      <div className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-[#6B7280]">
        {label}
      </div>
      <div className="mt-1 text-2xl font-black text-[#101010]">{value}</div>
    </div>
  );
}

function MobilePlayerStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white px-3 py-3">
      <div className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-[#6B7280]">
        {label}
      </div>
      <div className="mt-1 text-sm font-black text-[#101010]">{value}</div>
    </div>
  );
}

function MatchStatusBadge({
  status,
}: {
  status: "AGENDADO" | "EM_ANDAMENTO" | "FINALIZADO" | "CANCELADO";
}) {
  const tone =
    status === "FINALIZADO"
      ? "border-[#D1FAE5] bg-[#ECFDF5] text-[#047857]"
      : status === "EM_ANDAMENTO"
        ? "border-[#DBEAFE] bg-[#EFF6FF] text-[#1D4ED8]"
        : status === "CANCELADO"
          ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
          : "border-[#E5E7EB] bg-[#F9FAFB] text-[#4B5563]";

  return (
    <div className={`rounded-full border px-3 py-1 text-[0.72rem] font-bold uppercase tracking-[0.12em] ${tone}`}>
      {getStatusLabel(status)}
    </div>
  );
}

function EmptyPanel({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D1D5DB] bg-[#FAFAFA] px-4 py-5">
      <div className="text-base font-bold text-[#101010]">{title}</div>
      <div className="mt-1 text-sm leading-6 text-[#4B5563]">{description}</div>
    </div>
  );
}

function getPositionLabel(position: string) {
  switch (position) {
    case "GOLEIRO":
      return "Goleiro";
    case "LATERAL":
      return "Lateral";
    case "ZAGUEIRO":
      return "Zagueiro";
    case "VOLANTE":
      return "Volante";
    case "MEIA":
      return "Meia";
    case "ATACANTE":
      return "Atacante";
    default:
      return position;
  }
}

function getStageLabel(stageName: string | undefined, round: number) {
  return stageName || `Rodada ${round}`;
}

function getStageRoundLabel(
  stageName: string | undefined,
  round: number,
  roundNumber: number | null,
) {
  const base = getStageLabel(stageName, round);

  if (!roundNumber) {
    return base;
  }

  return `${base} • Jogo ${roundNumber}`;
}

function getStatusLabel(status: string) {
  switch (status) {
    case "AGENDADO":
      return "Agendado";
    case "EM_ANDAMENTO":
      return "Em andamento";
    case "FINALIZADO":
      return "Finalizado";
    case "CANCELADO":
      return "Cancelado";
    default:
      return status;
  }
}

function getScoreLabel(status: string, teamScore: number | null, opponentScore: number | null) {
  if (status === "AGENDADO" || teamScore === null || opponentScore === null) {
    return "-";
  }

  return `${teamScore} x ${opponentScore}`;
}

function formatTeamDisplayName(name: string, icon?: string | null) {
  return icon ? `${icon} ${name}` : name;
}

function formatMatchDateTime(date: Date | null) {
  if (!date) {
    return "Data a definir";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(date);
}
