const esc = (s) =>
	String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])

function layout(title, bodyHtml, buttonText, url, footer) {
	return `<!doctype html><html><body style="margin:0;background:#0b0d17;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#f8fafc">
<div style="max-width:480px;margin:0 auto;background:#131728;border:1px solid #2a2f55;border-radius:12px;padding:28px">
<div style="font-size:22px;font-weight:700;letter-spacing:2px;color:#6366f1;margin-bottom:16px">CLUTCH</div>
<h2 style="margin:0 0 12px;font-size:20px">${esc(title)}</h2>
<div style="color:#cbd5e1;line-height:1.5;font-size:15px">${bodyHtml}</div>
<a href="${esc(url)}" style="display:inline-block;margin:22px 0 10px;background:#6366f1;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700">${esc(buttonText)}</a>
<div style="color:#64748b;font-size:12px;word-break:break-all">${esc(url)}</div>
<div style="color:#64748b;font-size:12px;margin-top:18px">${esc(footer)}</div>
</div></body></html>`
}

export function verifyEmailTemplate({ username, url, lang = "ru" }) {
	if (lang === "en") {
		return {
			subject: "Confirm your email — CLUTCH",
			text: `Hi, ${username}! Confirm your email: ${url}\nThe link is valid for 24 hours.`,
			html: layout(
				`Hi, ${username}!`,
				"Confirm your email address to finish setting up your account.",
				"Confirm email",
				url,
				"The link is valid for 24 hours. If you didn't sign up, just ignore this email."
			),
		}
	}
	return {
		subject: "Подтвердите почту — CLUTCH",
		text: `Привет, ${username}! Подтвердите почту: ${url}\nСсылка действует 24 часа.`,
		html: layout(
			`Привет, ${username}!`,
			"Подтвердите адрес почты, чтобы завершить настройку аккаунта.",
			"Подтвердить почту",
			url,
			"Ссылка действует 24 часа. Если вы не регистрировались, просто проигнорируйте письмо."
		),
	}
}

export function teamInviteTemplate({ username, teamName, inviterName, url, lang = "ru" }) {
	if (lang === "en") {
		return {
			subject: `${inviterName} invited you to team ${teamName}`,
			text: `Hi, ${username}! ${inviterName} invited you to the team "${teamName}". Open: ${url}`,
			html: layout(
				`Invite to ${teamName}`,
				`<b>${esc(inviterName)}</b> invited you to join the team <b>${esc(teamName)}</b>.`,
				"Open invites",
				url,
				"You can accept or decline the invite on the Teams page."
			),
		}
	}
	return {
		subject: `${inviterName} приглашает вас в команду ${teamName}`,
		text: `Привет, ${username}! ${inviterName} приглашает вас в команду «${teamName}». Открыть: ${url}`,
		html: layout(
			`Приглашение в ${teamName}`,
			`<b>${esc(inviterName)}</b> приглашает вас вступить в команду <b>${esc(teamName)}</b>.`,
			"Открыть приглашения",
			url,
			"Принять или отклонить приглашение можно на странице «Команды»."
		),
	}
}