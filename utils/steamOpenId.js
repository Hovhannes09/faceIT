const STEAM_LOGIN = "https://steamcommunity.com/openid/login"
const CLAIMED_ID = /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/

export function buildSteamLoginUrl(siteUrl, state) {
	const returnTo = `${siteUrl}/auth/steam/callback?state=${state}`
	const params = new URLSearchParams({
		"openid.ns": "http://specs.openid.net/auth/2.0",
		"openid.mode": "checkid_setup",
		"openid.return_to": returnTo,
		"openid.realm": siteUrl,
		"openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
		"openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select",
	})
	return { url: `${STEAM_LOGIN}?${params}`, returnTo }
}

export async function verifySteamAssertion(params, expectedReturnTo, fetchImpl = fetch) {
	if (params.get("openid.mode") !== "id_res") return null
	if (params.get("openid.return_to") !== expectedReturnTo) return null // ответ предназначался не нам
	if (params.get("openid.op_endpoint") !== STEAM_LOGIN) return null

	const match = CLAIMED_ID.exec(params.get("openid.claimed_id") || "")
	if (!match) return null

	const body = new URLSearchParams()
	for (const [key, value] of params) if (key.startsWith("openid.")) body.set(key, value)
	body.set("openid.mode", "check_authentication")

	const res = await fetchImpl(STEAM_LOGIN, {
		method: "POST",
		headers: { "Content-Type": "application/x-www-form-urlencoded" },
		body,
	})
	if (!res.ok) return null
	const text = await res.text()
	return /(^|\n)is_valid:true(\n|$)/.test(text) ? match[1] : null
}

export async function fetchSteamPersona(steamId, fetchImpl = fetch) {
	const key = process.env.STEAM_API_KEY
	if (!key) return ""
	try {
		const url = `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${key}&steamids=${steamId}`
		const res = await fetchImpl(url)
		if (!res.ok) return ""
		const data = await res.json()
		return data?.response?.players?.[0]?.personaname || ""
	} catch {
		return ""
	}
}