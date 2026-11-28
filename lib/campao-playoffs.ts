import type { Prisma } from "@prisma/client";

type Category = "ADULTO" | "MASTER";
const categories: Category[] = ["ADULTO", "MASTER"];

type TeamRow = { teamId: string; groupLabel: string | null; displayOrder: number | null };

function categoryOf(team: TeamRow): Category { return team.groupLabel === "MASTER" ? "MASTER" : "ADULTO"; }
function marker(category: Category, key: string) { return `CAMPAO_PLAYOFF:${category}:${key}`; }
function playoffDate(category: Category, key: string) {
  const local = category === "MASTER"
    ? { RESCUE_1: "2026-11-29T08:00", RESCUE_2: "2026-11-29T08:55", RESCUE_3: "2026-11-29T09:50", SEMI_B: "2026-12-06T08:00", SEMI_A: "2026-12-06T09:15", THIRD: "2026-12-12T14:00", FINAL: "2026-12-13T08:30" }
    : { RESCUE_1: "2026-11-28T13:15", RESCUE_2: "2026-11-28T14:10", RESCUE_3: "2026-11-28T15:05", SEMI_A: "2026-12-06T10:30", SEMI_B: "2026-12-06T11:45", THIRD: "2026-12-12T15:15", FINAL: "2026-12-13T09:45" };
  return new Date(`${local[key as keyof typeof local]}:00-03:00`);
}

function rank(rows: Array<{ id: string; order: number; points: number; wins: number; goalsFor: number; goalsAgainst: number }>) {
  return [...rows].sort((a, b) => b.points - a.points || b.wins - a.wins || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst) || b.goalsFor - a.goalsFor || a.order - b.order);
}

export async function syncCampaoPlayoffs(tx: Prisma.TransactionClient, championshipId: string) {
  const [teams, matches, stages] = await Promise.all([
    tx.championshipTeam.findMany({ where: { championshipId }, select: { teamId: true, groupLabel: true, displayOrder: true } }),
    tx.match.findMany({ where: { championshipId }, select: { id: true, homeTeamId: true, awayTeamId: true, homeScore: true, awayScore: true, status: true, round: true, roundNumber: true, notes: true, stage: { select: { id: true, name: true, stageType: true } } } }),
    tx.championshipStage.findMany({ where: { championshipId }, select: { id: true, name: true, stageType: true, order: true } }),
  ]);
  const ensureStage = async (name: string, stageType: "OUTRO" | "SEMIFINAL" | "FINAL") => {
    const existing = stages.find((stage) => stage.name === name);
    if (existing) return existing;
    const created = await tx.championshipStage.create({ data: { championshipId, name, stageType, order: Math.max(0, ...stages.map((stage) => stage.order)) + 1 }, select: { id: true, name: true, stageType: true, order: true } });
    stages.push(created);
    return created;
  };
  const createIfMissing = async (data: { category: Category; key: string; stageId: string; round: number; roundNumber: number; homeTeamId: string; awayTeamId: string }) => {
    const note = marker(data.category, data.key);
    const scheduledAt = playoffDate(data.category, data.key);
    const existing = matches.find((match) => match.notes?.includes(note));
    if (existing) {
      // Antes do apito inicial, a projeção acompanha a classificação atual.
      // Depois de finalizado/cancelado, nunca substituímos participantes ou horário.
      if (existing.status !== "FINALIZADO" && existing.status !== "CANCELADO") {
        await tx.match.update({ where: { id: existing.id }, data: { scheduledAt, round: data.round, roundNumber: data.roundNumber, homeTeamId: data.homeTeamId, awayTeamId: data.awayTeamId } });
        await tx.matchSlot.updateMany({ where: { matchId: existing.id, side: "HOME" }, data: { resolvedTeamId: data.homeTeamId } });
        await tx.matchSlot.updateMany({ where: { matchId: existing.id, side: "AWAY" }, data: { resolvedTeamId: data.awayTeamId } });
      }
      return;
    }
    const created = await tx.match.create({ data: { championshipId, stageId: data.stageId, round: data.round, roundNumber: data.roundNumber, homeTeamId: data.homeTeamId, awayTeamId: data.awayTeamId, scheduledAt, notes: note } });
    matches.push({ ...created, stage: null });
  };

  for (const category of categories) {
    const categoryTeams = teams.filter((team) => categoryOf(team) === category);
    if (categoryTeams.length < 6) continue;
    const ids = new Set(categoryTeams.map((team) => team.teamId));
    const classification = matches.filter((match) => ids.has(match.homeTeamId) && ids.has(match.awayTeamId) && (!match.stage || match.stage.stageType === "RODADA"));
    const unfinishedClassification = classification.filter((match) => match.status !== "FINALIZADO" || match.homeScore === null || match.awayScore === null);
    const classificationComplete = classification.length > 0 && unfinishedClassification.length === 0;
    // No Master há somente Argentina × Senegal pendente. França, México e Senegal
    // já estão assegurados entre os três últimos; criamos a grade como projeção
    // para comunicação e Bolão, atualizando-a ao lançar o resultado pendente.
    const allowMasterRescueProjection = category === "MASTER" && unfinishedClassification.length === 1;
    if (!classification.length || (!classificationComplete && !allowMasterRescueProjection)) continue;
    const table = new Map(categoryTeams.map((team) => [team.teamId, { id: team.teamId, order: team.displayOrder ?? 0, points: 0, wins: 0, goalsFor: 0, goalsAgainst: 0 }]));
    for (const match of classification) { const home = table.get(match.homeTeamId)!; const away = table.get(match.awayTeamId)!; const hs = match.homeScore!; const as = match.awayScore!; home.goalsFor += hs; home.goalsAgainst += as; away.goalsFor += as; away.goalsAgainst += hs; if (hs > as) { home.points += 3; home.wins++; } else if (as > hs) { away.points += 3; away.wins++; } else { home.points++; away.points++; } }
    const seeds = rank([...table.values()]);
    const [first, second, third, fourth, fifth, sixth] = seeds;
    if (!sixth) continue;
    const maxClassificationRound = Math.max(0, ...classification.map((match) => match.round));
    const rescueStage = await ensureStage("Repescagem", "OUTRO");
    await createIfMissing({ category, key: "RESCUE_1", stageId: rescueStage.id, round: maxClassificationRound + 1, roundNumber: 1, homeTeamId: fourth.id, awayTeamId: sixth.id });
    await createIfMissing({ category, key: "RESCUE_2", stageId: rescueStage.id, round: maxClassificationRound + 1, roundNumber: 2, homeTeamId: sixth.id, awayTeamId: fifth.id });
    await createIfMissing({ category, key: "RESCUE_3", stageId: rescueStage.id, round: maxClassificationRound + 1, roundNumber: 3, homeTeamId: fifth.id, awayTeamId: fourth.id });
    if (!classificationComplete) continue;
    const semiStage = await ensureStage("Semifinais", "SEMIFINAL");
    await createIfMissing({ category, key: "SEMI_B", stageId: semiStage.id, round: maxClassificationRound + 2, roundNumber: 2, homeTeamId: second.id, awayTeamId: third.id });
    const rescue = matches.filter((match) => match.notes?.includes(marker(category, "RESCUE_")));
    if (rescue.length !== 3 || !rescue.every((match) => match.status === "FINALIZADO" && match.homeScore !== null && match.awayScore !== null)) continue;
    const rescueTable = new Map([fourth, fifth, sixth].map((team) => [team.id, { ...team, points: team.id === fourth.id ? 1 : 0, wins: 0, goalsFor: 0, goalsAgainst: 0 }]));
    for (const match of rescue) { const home = rescueTable.get(match.homeTeamId)!; const away = rescueTable.get(match.awayTeamId)!; const hs = match.homeScore!; const as = match.awayScore!; home.goalsFor += hs; home.goalsAgainst += as; away.goalsFor += as; away.goalsAgainst += hs; if (hs > as) { home.points += 3; home.wins++; } else if (as > hs) { away.points += 3; away.wins++; } else { home.points++; away.points++; } }
    const winner = rank([...rescueTable.values()])[0];
    await createIfMissing({ category, key: "SEMI_A", stageId: semiStage.id, round: maxClassificationRound + 2, roundNumber: 1, homeTeamId: first.id, awayTeamId: winner.id });
    const semifinals = matches.filter((match) => match.notes?.includes(marker(category, "SEMI_")));
    if (!semifinals.every((match) => match.status === "FINALIZADO" && match.homeScore !== null && match.awayScore !== null)) continue;
    const finalists = semifinals.map((match) => ({ match, winner: match.homeScore! >= match.awayScore! ? match.homeTeamId : match.awayTeamId, loser: match.homeScore! >= match.awayScore! ? match.awayTeamId : match.homeTeamId }));
    const finalStage = await ensureStage("Finais", "FINAL");
    await createIfMissing({ category, key: "FINAL", stageId: finalStage.id, round: maxClassificationRound + 3, roundNumber: 1, homeTeamId: finalists[0].winner, awayTeamId: finalists[1].winner });
    await createIfMissing({ category, key: "THIRD", stageId: finalStage.id, round: maxClassificationRound + 3, roundNumber: 2, homeTeamId: finalists[0].loser, awayTeamId: finalists[1].loser });
  }
}
