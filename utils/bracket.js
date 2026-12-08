export function nextPow2(n) {
	let size = 2
	while (size < n) size *= 2
	return size
}

export function seedOrder(size) {
	let order = [1, 2]
	while (order.length < size) {
		const len = order.length * 2
		order = order.flatMap((s) => [s, len + 1 - s])
	}
	return order
}

export function shuffle(items) {
	const a = [...items]
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1))
		;[a[i], a[j]] = [a[j], a[i]]
	}
	return a
}

export function buildBracket(teamIds) {
	if (teamIds.length < 2) throw new Error("Need at least 2 teams")

	const size = nextPow2(teamIds.length)
	const rounds = Math.log2(size)
	const order = seedOrder(size)

	const matches = []
	for (let round = 1; round <= rounds; round++) {
		const count = size / 2 ** round
		for (let position = 0; position < count; position++) {
			matches.push({
				round,
				position,
				teamAId: null,
				teamBId: null,
				winnerId: null,
				scoreA: null,
				scoreB: null,
				status: "pending",
			})
		}
	}
	const find = (round, position) => matches.find((m) => m.round === round && m.position === position)

	for (const m of matches.filter((x) => x.round === 1)) {
		m.teamAId = teamIds[order[m.position * 2] - 1] ?? null
		m.teamBId = teamIds[order[m.position * 2 + 1] - 1] ?? null
	}

	for (const m of matches.filter((x) => x.round === 1)) {
		if (!m.teamAId !== !m.teamBId) {
			m.winnerId = m.teamAId || m.teamBId
			m.status = "finished"
			const next = find(2, Math.floor(m.position / 2))
			if (next) next[m.position % 2 === 0 ? "teamAId" : "teamBId"] = m.winnerId
		}
	}

	for (const m of matches) {
		if (m.status !== "finished" && m.teamAId && m.teamBId) m.status = "ready"
	}
	return matches
}