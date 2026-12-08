import { DataTypes } from "sequelize"
import sequelize from "../src/db.js"

const TournamentMatch = sequelize.define(
	"TournamentMatch",
	{
		id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
		round: { type: DataTypes.INTEGER, allowNull: false },
		position: { type: DataTypes.INTEGER, allowNull: false },
		scoreA: { type: DataTypes.INTEGER, allowNull: true },
		scoreB: { type: DataTypes.INTEGER, allowNull: true },
		status: {
			type: DataTypes.ENUM("pending", "ready", "finished"),
			allowNull: false,
			defaultValue: "pending",
		},
	},
	{ tableName: "tournament_matches", timestamps: true }
)

export default TournamentMatch