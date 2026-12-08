import Joi from "joi"

export const createTournamentSchema = Joi.object({
	name: Joi.string().trim().min(3).max(40).required(),
	maxTeams: Joi.number().valid(4, 8, 16).required(),
})

export const matchResultSchema = Joi.object({
	scoreA: Joi.number().integer().min(0).max(99).required(),
	scoreB: Joi.number().integer().min(0).max(99).required(),
})