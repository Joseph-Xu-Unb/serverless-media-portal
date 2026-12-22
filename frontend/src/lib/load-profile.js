import { authGet } from "./auth-fetch";
import { getSavedHashFromLocalStorage } from "./local-storage";

// "me" means the signed-in person. Visitors, and stale logins, get the public view.
export default async userId => {
	const id = userId === "me" ? "" : encodeURIComponent(userId);

	if (getSavedHashFromLocalStorage()) {
		const res = await authGet(`http://localhost:3001/dev/getProfile?userId=${id}`);
		if (res && res.success) {
			return { ...res, isSignedIn: true };
		}
	}

	const res = id ? await authGet(`http://localhost:3001/dev/getPublicProfile?userId=${id}`) : null;

	return res && res.success ? { ...res, isSignedIn: false } : null;
};
