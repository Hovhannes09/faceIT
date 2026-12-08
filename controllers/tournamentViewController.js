import { Team, TeamMember, Tournament, TournamentTeam, TournamentMatch, Users } from "../models/index.js"

async function currentUserWithRole(req) {
	// роль берём свежую из базы
	return (await Users.findByPk(req.currentUser.id)) || req.currentUser
}

// GET /tournaments
export const renderTournaments = async (req, res) => {
	try {
		const me = await currentUserWithRole(req)
		const tournaments = await Tournament.findAll({ order: [["createdAt", "DESC"]], limit: 50 })

		const counts = new Map()
		const entries = await TournamentTeam.findAll({ attributes: ["tournamentId"] })
		for (const e of entries) counts.set(e.tournamentId, (counts.get(e.tournamentId) || 0) + 1)

		res.render("tournaments", {
			currentUser: me,
			isAdmin: me.role === "admin",
			tournaments: tournaments.map((t) => ({
				id: t.id,
				name: t.name,
				status: t.status,
				maxTeams: t.maxTeams,
				registered: counts.get(t.id) || 0,
			})),
			token: req.cookies.token,
		})
	} catch (err) {
		console.error(err)
		res.status(500).send("Server error")
	}
}

// GET /tournaments/:id
export const renderTournament = async (req, res) => {
	try {
		const me = await currentUserWithRole(req)
		const id = Number(req.params.id)
		if (!Number.isInteger(id) || id < 1) return res.redirect("/tournaments")

		const tournament = await Tournament.findByPk(id)
		if (!tournament) return res.redirect("/tournaments")

		const entries = await TournamentTeam.findAll({ where: { tournamentId: id }, order: [["seed", "ASC"], ["id", "ASC"]] })
		const rawMatches = await TournamentMatch.findAll({
			where: { tournamentId: id },
			order: [["round", "ASC"], ["position", "ASC"]],
		})

		const teamIds = [...new Set(entries.map((e) => e.teamId))]
		const teams = teamIds.length ? await Team.findAll({ where: { id: teamIds } }) : []
		const nameOf = new Map(teams.map((t) => [t.id, t.name]))
		const name = (teamId) => (teamId ? nameOf.get(teamId) || "—" : null)

		// команда текущего пользователя, если он капитан
		const membership = await TeamMember.findOne({ where: { userId: me.id } })
		const myTeam = membership ? await Team.findByPk(membership.teamId) : null
		const isCaptain = Boolean(myTeam && myTeam.captainId === me.id)
		const isRegistered = Boolean(myTeam && entries.some((e) => e.teamId === myTeam.id))

		// сетка по раундам
		const totalRounds = rawMatches.length ? Math.max(...rawMatches.map((m) => m.round)) : 0
		const rounds = []
		for (let r = 1; r <= totalRounds; r++) {
			rounds.push({
				round: r,
				fromEnd: totalRounds - r, // 0 финал, 1 полуфинал, 2 четвертьфинал
				matches: rawMatches
					.filter((m) => m.round === r)
					.map((m) => ({
						id: m.id,
						status: m.status,
						teamAId: m.teamAId,
						teamBId: m.teamBId,
						teamA: name(m.teamAId),
						teamB: name(m.teamBId),
						scoreA: m.scoreA,
						scoreB: m.scoreB,
						winnerId: m.winnerId,
						isBye: m.status === "finished" && m.scoreA === null,
					})),
			})
		}

		const final = rawMatches.find((m) => m.round === totalRounds)
		const champion = tournament.status === "finished" && final?.winnerId ? name(final.winnerId) : null

		res.render("tournament", {
			currentUser: me,
			isAdmin: me.role === "admin",
			tournament,
			entries: entries.map((e) => ({ teamId: e.teamId, name: name(e.teamId), seed: e.seed, eliminatedRound: e.eliminatedRound })),
			rounds,
			champion,
			myTeam,
			isCaptain,
			isRegistered,
			isFull: entries.length >= tournament.maxTeams,
			token: req.cookies.token,
		})
	} catch (err) {
		console.error(err)
		res.status(500).send("Server error")
	}
}