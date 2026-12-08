import { sequelize, Team, TeamMember, Tournament, TournamentTeam, TournamentMatch, Users } from "../models/index.js"
import { buildBracket, shuffle } from "../utils/bracket.js"

export const TOURNAMENT_MIN_MEMBERS = 1

function parseId(value) {
	const id = Number(value)
	return Number.isInteger(id) && id > 0 ? id : null
}

function serverError(res, err) {
	console.error(err)
	res.status(500).json({ message: "Internal server error" })
}

export async function isAdmin(userId) {
	const user = await Users.findByPk(userId, { attributes: ["id", "role"] })
	return user?.role === "admin"
}

async function loadTournament(req, res) {
	const id = parseId(req.params.id)
	if (!id) {
		res.status(400).json({ message: "Invalid tournament id" })
		return null
	}
	const tournament = await Tournament.findByPk(id)
	if (!tournament) {
		res.status(404).json({ message: "Tournament not found" })
		return null
	}
	return tournament
}

async function loadMyTeamAsCaptain(req, res) {
	const membership = await TeamMember.findOne({ where: { userId: req.userId } })
	const team = membership ? await Team.findByPk(membership.teamId) : null
	if (!team) {
		res.status(400).json({ message: "You are not in a team" })
		return null
	}
	if (team.captainId !== req.userId) {
		res.status(403).json({ message: "Only the team captain can do this" })
		return null
	}
	return team
}

export const createTournament = async (req, res) => {
	try {
		if (!(await isAdmin(req.userId))) return res.status(403).json({ message: "Admin only" })
		const tournament = await Tournament.create({
			name: req.body.name,
			maxTeams: req.body.maxTeams,
			format: "single_elimination",
			status: "registration",
		})
		res.status(201).json({ message: "Tournament created", tournament })
	} catch (err) {
		serverError(res, err)
	}
}

export const deleteTournament = async (req, res) => {
	try {
		if (!(await isAdmin(req.userId))) return res.status(403).json({ message: "Admin only" })
		const tournament = await loadTournament(req, res)
		if (!tournament) return

		await sequelize.transaction(async (transaction) => {
			await TournamentMatch.destroy({ where: { tournamentId: tournament.id }, transaction })
			await TournamentTeam.destroy({ where: { tournamentId: tournament.id }, transaction })
			await tournament.destroy({ transaction })
		})
		res.json({ message: "Tournament deleted" })
	} catch (err) {
		serverError(res, err)
	}
}

export const registerTeam = async (req, res) => {
	try {
		const tournament = await loadTournament(req, res)
		if (!tournament) return
		const team = await loadMyTeamAsCaptain(req, res)
		if (!team) return

		if (tournament.status !== "registration") {
			return res.status(409).json({ message: "Registration is closed" })
		}
		const already = await TournamentTeam.findOne({
			where: { tournamentId: tournament.id, teamId: team.id },
		})
		if (already) return res.status(409).json({ message: "Your team is already registered" })

		const members = await TeamMember.count({ where: { teamId: team.id } })
		if (members < TOURNAMENT_MIN_MEMBERS) {
			return res.status(400).json({ message: `Team needs at least ${TOURNAMENT_MIN_MEMBERS} players` })
		}

		const registered = await TournamentTeam.count({ where: { tournamentId: tournament.id } })
		if (registered >= tournament.maxTeams) {
			return res.status(409).json({ message: "Tournament is full" })
		}

		await TournamentTeam.create({ tournamentId: tournament.id, teamId: team.id })
		res.status(201).json({ message: "Team registered" })
	} catch (err) {
		serverError(res, err)
	}
}

export const unregisterTeam = async (req, res) => {
	try {
		const tournament = await loadTournament(req, res)
		if (!tournament) return
		const team = await loadMyTeamAsCaptain(req, res)
		if (!team) return

		if (tournament.status !== "registration") {
			return res.status(409).json({ message: "Registration is closed" })
		}
		const removed = await TournamentTeam.destroy({
			where: { tournamentId: tournament.id, teamId: team.id },
		})
		if (!removed) return res.status(404).json({ message: "Your team is not registered" })
		res.json({ message: "Team unregistered" })
	} catch (err) {
		serverError(res, err)
	}
}

export const startTournament = async (req, res) => {
	try {
		if (!(await isAdmin(req.userId))) return res.status(403).json({ message: "Admin only" })
		const tournament = await loadTournament(req, res)
		if (!tournament) return

		if (tournament.status !== "registration") {
			return res.status(409).json({ message: "Tournament already started" })
		}

		const entries = await TournamentTeam.findAll({ where: { tournamentId: tournament.id } })
		if (entries.length < 2) {
			return res.status(400).json({ message: "At least 2 teams are required" })
		}

		await sequelize.transaction(async (transaction) => {
			const ordered = shuffle(entries) 
			for (let i = 0; i < ordered.length; i++) {
				await ordered[i].update({ seed: i + 1 }, { transaction })
			}

			const bracket = buildBracket(ordered.map((e) => e.teamId))
			await TournamentMatch.bulkCreate(
				bracket.map((m) => ({ ...m, tournamentId: tournament.id })),
				{ transaction }
			)
			await tournament.update({ status: "ongoing" }, { transaction })
		})

		res.json({ message: "Tournament started" })
	} catch (err) {
		serverError(res, err)
	}
}

export const reportMatchResult = async (req, res) => {
	try {
		if (!(await isAdmin(req.userId))) return res.status(403).json({ message: "Admin only" })
		const tournament = await loadTournament(req, res)
		if (!tournament) return

		const matchId = parseId(req.params.matchId)
		if (!matchId) return res.status(400).json({ message: "Invalid match id" })

		const { scoreA, scoreB } = req.body
		if (scoreA === scoreB) return res.status(400).json({ message: "Draws are not allowed" })

		await sequelize.transaction(async (transaction) => {
			const match = await TournamentMatch.findOne({
				where: { id: matchId, tournamentId: tournament.id },
				transaction,
				lock: transaction.LOCK.UPDATE,
			})
			if (!match) throw Object.assign(new Error("Match not found"), { status: 404 })
			if (tournament.status !== "ongoing") {
				throw Object.assign(new Error("Tournament is not running"), { status: 409 })
			}
			if (match.status !== "ready") {
				throw Object.assign(new Error("Match is not ready or already finished"), { status: 409 })
			}

			const winnerId = scoreA > scoreB ? match.teamAId : match.teamBId
			const loserId = scoreA > scoreB ? match.teamBId : match.teamAId

			await match.update({ scoreA, scoreB, winnerId, status: "finished" }, { transaction })
			await TournamentTeam.update(
				{ eliminatedRound: match.round },
				{ where: { tournamentId: tournament.id, teamId: loserId }, transaction }
			)

			const next = await TournamentMatch.findOne({
				where: { tournamentId: tournament.id, round: match.round + 1, position: Math.floor(match.position / 2) },
				transaction,
			})

			if (next) {
				const slot = match.position % 2 === 0 ? "teamAId" : "teamBId"
				const other = slot === "teamAId" ? next.teamBId : next.teamAId
				await next.update({ [slot]: winnerId, status: other ? "ready" : "pending" }, { transaction })
			} else {
				// это был финал
				await tournament.update({ status: "finished" }, { transaction })
			}
		})

		res.json({ message: "Result saved" })
	} catch (err) {
		if (err.status) return res.status(err.status).json({ message: err.message })
		serverError(res, err)
	}
}