import { authGet } from "./auth-fetch";

// The signed-in person, or null
export default async () => {
	const res = await authGet("http://localhost:3001/dev/getMe");

	return (res && res.me) || null;
};
