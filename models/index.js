import sequelize from '../src/db.js'
import Match from './Match.js'
import MatchPlayer from './MatchPlayer.js'
import Team from './Team.js'
import TeamMember from './TeamMember.js'
import Tournament from './Tournament.js'
import TournamentTeam from './TournamentTeam.js'
import TeamInvite from './TeamInvite.js'
import Users from './Users.js'
import TournamentMatch from './TournamentMatch.js'

// ---- User <-> Team -- TeamMember ----
Users.belongsToMany(Team, { through: TeamMember, foreignKey: 'userId' })
Team.belongsToMany(Users, { through: TeamMember, foreignKey: 'teamId' })

TeamMember.belongsTo(Users, { foreignKey: 'userId' })
TeamMember.belongsTo(Team, { foreignKey: 'teamId' })

// ---- Team.captainId -> User.id ----
Team.belongsTo(Users, { as: 'captain', foreignKey: 'captainId' })

// ---- User <-> Match -- MatchPlayer ----
Users.belongsToMany(Match, { through: MatchPlayer, foreignKey: 'userId' })
Match.belongsToMany(Users, { through: MatchPlayer, foreignKey: 'matchId' })

MatchPlayer.belongsTo(Users, { foreignKey: 'userId' })
MatchPlayer.belongsTo(Match, { foreignKey: 'matchId' })

// ---- Team <-> Tournament -- TournamentTeam ----
Team.belongsToMany(Tournament, { through: TournamentTeam, foreignKey: 'teamId' })
Tournament.belongsToMany(Team, { through: TournamentTeam, foreignKey: 'tournamentId' })

// ---- TeamInvite relationships ----

TournamentTeam.belongsTo(Team, { foreignKey: 'teamId' })
TournamentTeam.belongsTo(Tournament, { foreignKey: 'tournamentId' })

TeamInvite.belongsTo(Team, { foreignKey: 'teamId' })
TeamInvite.belongsTo(Users, { as: 'invitee', foreignKey: 'inviteeId' })
TeamInvite.belongsTo(Users, { as: 'inviter', foreignKey: 'inviterId' })

// ---- TournamentMatch relationships ----	

Tournament.hasMany(TournamentMatch, { foreignKey: 'tournamentId' })
TournamentMatch.belongsTo(Tournament, { foreignKey: 'tournamentId' })
TournamentMatch.belongsTo(Team, { as: 'teamA', foreignKey: 'teamAId' })
TournamentMatch.belongsTo(Team, { as: 'teamB', foreignKey: 'teamBId' })
TournamentMatch.belongsTo(Team, { as: 'winner', foreignKey: 'winnerId' })

export {
	Match,
	MatchPlayer, sequelize, Team,
	TeamMember, Tournament,
	TournamentTeam, Users,
	TeamInvite, TournamentMatch
}
