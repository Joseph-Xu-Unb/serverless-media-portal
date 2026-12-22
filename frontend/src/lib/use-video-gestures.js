import { useEffect, useRef, useState } from "react";

const DOUBLE_TAP_MS = 300;
const HOLD_MS = 400;
// A finger that moves further than this is swiping, not holding
const MOVE_PX = 12;

// Tap to pause or play, double-tap to like, press and hold to play at double speed
export default ({ player, togglePlay, onDoubleTap }) => {
	const lastTap = useRef(0);
	const holdTimer = useRef(null);
	const start = useRef(null);
	const wasHeld = useRef(false);
	const [isFast, setIsFast] = useState(false);

	const endHold = () => {
		clearTimeout(holdTimer.current);
		if (player.current) {
			player.current.playbackRate = 1;
		}
		setIsFast(false);
	};

	useEffect(() => () => clearTimeout(holdTimer.current), []);

	return {
		isFast,
		handlers: {
			onPointerDown: e => {
				wasHeld.current = false;
				start.current = { x: e.clientX, y: e.clientY };
				clearTimeout(holdTimer.current);
				holdTimer.current = setTimeout(() => {
					if (player.current && !player.current.paused) {
						wasHeld.current = true;
						player.current.playbackRate = 2;
						setIsFast(true);
					}
				}, HOLD_MS);
			},
			onPointerMove: e => {
				const from = start.current;
				if (from && !wasHeld.current && Math.hypot(e.clientX - from.x, e.clientY - from.y) > MOVE_PX) {
					clearTimeout(holdTimer.current);
				}
			},
			onPointerUp: endHold,
			onPointerCancel: endHold,
			onPointerLeave: endHold,
			onContextMenu: e => e.preventDefault(),
			onClick: () => {
				// Letting go after holding is not a tap
				if (wasHeld.current) {
					wasHeld.current = false;
					return;
				}

				// Acting on each tap straight away keeps play() inside the user's gesture,
				// which phones require. The second tap of a double tap undoes the first.
				togglePlay();

				const now = Date.now();
				if (now - lastTap.current < DOUBLE_TAP_MS) {
					onDoubleTap();
					lastTap.current = 0;
				} else {
					lastTap.current = now;
				}
			}
		}
	};
};
