const form = document.getElementById('steamForm')
const errorBox = document.getElementById('errorBox')
const submitBtn = document.getElementById('submitBtn')
const T = window.I18N

function showError(message) {
	errorBox.textContent = message
	errorBox.style.display = 'block'
}

form.addEventListener('submit', async (e) => {
	e.preventDefault()
	errorBox.style.display = 'none'

	const body = {
		username: document.getElementById('username').value.trim(),
		fullName: document.getElementById('fullName').value.trim(),
		email: document.getElementById('email').value.trim(),
		password: document.getElementById('password').value,
	}
	if (!body.username || !body.fullName || !body.email || !body.password) return showError(T.fillAll)

	submitBtn.disabled = true
	try {
		const res = await fetch('/api/steam/register', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			credentials: 'include',
			body: JSON.stringify(body),
		})
		const data = await res.json().catch(() => ({}))

		if (!res.ok) {
			submitBtn.disabled = false
			return showError(data.error || data.message || T.serverError)
		}
		window.location.href = '/dashboard'
	} catch {
		submitBtn.disabled = false
		showError(T.serverError)
	}
})