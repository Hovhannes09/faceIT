// Страницы /tournaments и /tournaments/:id (один скрипт на обе)
const T = window.I18N
const $ = (id) => document.getElementById(id)
const AUTH = { Authorization: `Bearer ${window.APP_TOKEN}` }

function notify(el, message, ok = false) {
	if (!el) return
	el.textContent = message
	el.className = el.className.replace(/\b(err|ok)\b/g, '').trim() + ' ' + (ok ? 'ok' : 'err')
	el.hidden = false
}
function clear(el) {
	if (!el) return
	el.hidden = true
	el.textContent = ''
}
async function request(method, url, body) {
	const res = await fetch(url, {
		method,
		headers: { ...AUTH, ...(body ? { 'Content-Type': 'application/json' } : {}) },
		body: body ? JSON.stringify(body) : undefined,
	})
	const data = await res.json().catch(() => ({}))
	return { ok: res.ok, data }
}
const errorText = (r) => r.data.errors?.[0] || r.data.message || T.serverError

// ---- создание турнира (админ, список) ----
const createForm = $('createTournamentForm')
if (createForm) {
	createForm.addEventListener('submit', async (e) => {
		e.preventDefault()
		const alertEl = $('createAlert')
		const submit = $('createSubmit')
		clear(alertEl)

		const name = $('tName').value.trim()
		if (!name) return notify(alertEl, T.fillAll)

		submit.disabled = true
		try {
			const r = await request('POST', '/api/tournaments', { name, maxTeams: Number($('tMax').value) })
			if (!r.ok) {
				submit.disabled = false
				return notify(alertEl, errorText(r))
			}
			window.location.href = `/tournaments/${r.data.tournament.id}`
		} catch {
			submit.disabled = false
			notify(alertEl, T.serverError)
		}
	})
}

// ---- страница турнира ----
const root = $('tournamentRoot')
if (root) {
	const tid = root.dataset.tournamentId
	const alertEl = $('tAlert')

	const actions = {
		register: { method: 'POST', url: `/api/tournaments/${tid}/register`, done: () => location.reload() },
		unregister: { method: 'DELETE', url: `/api/tournaments/${tid}/register`, confirm: T.confirmUnregister, done: () => location.reload() },
		start: { method: 'POST', url: `/api/tournaments/${tid}/start`, confirm: T.confirmStart, done: () => location.reload() },
		'delete-tournament': { method: 'DELETE', url: `/api/tournaments/${tid}`, confirm: T.confirmDelete, done: () => (window.location.href = '/tournaments') },
	}

	root.addEventListener('click', async (e) => {
		const button = e.target.closest('[data-action]')
		if (!button) return
		const spec = actions[button.dataset.action]
		if (!spec) return
		clear(alertEl)
		if (spec.confirm && !window.confirm(spec.confirm)) return

		button.disabled = true
		try {
			const r = await request(spec.method, spec.url)
			if (!r.ok) {
				button.disabled = false
				return notify(alertEl, errorText(r))
			}
			spec.done()
		} catch {
			button.disabled = false
			notify(alertEl, T.serverError)
		}
	})

	// результат матча (админ)
	root.addEventListener('submit', async (e) => {
		const form = e.target.closest('.tn-report')
		if (!form) return
		e.preventDefault()
		clear(alertEl)

		const a = form.elements.scoreA.value.trim()
		const b = form.elements.scoreB.value.trim()
		if (a === '' || b === '' || !/^\d{1,2}$/.test(a) || !/^\d{1,2}$/.test(b)) return notify(alertEl, T.scoresInvalid)
		const scoreA = Number(a)
		const scoreB = Number(b)
		if (scoreA === scoreB) return notify(alertEl, T.scoresDraw)

		const submit = form.querySelector('button')
		submit.disabled = true
		try {
			const r = await request('POST', `/api/tournaments/${tid}/matches/${form.dataset.matchId}/result`, { scoreA, scoreB })
			if (!r.ok) {
				submit.disabled = false
				return notify(alertEl, errorText(r))
			}
			location.reload()
		} catch {
			submit.disabled = false
			notify(alertEl, T.serverError)
		}
	})
}