// What: the 3D part of MemberCard, all of it outside React. createCardScene sets up three.js on the canvas behind the
// card's two HTML faces and draws the card's edge; startCardLoop runs the animation loop that turns the faces and the
// edge together: the tilt eases towards the pointer, and after a drag a spring brings the card to a face.
// Why: MemberCard keeps its HTML, its state and the pointer and keyboard handlers, which only change the motion; this
// file holds the code that runs on every frame and the three.js objects it has to free again.
// Use: const cardScene = createCardScene(THREE, canvas, body, isMetal);
// const loop = startCardLoop(cardScene, turn, body, motionRef.current);
// then loop.wake() after changing the motion, and when the card goes loop.stop(); cardScene.dispose();

import type * as Three from 'three';

// A bank card (ISO/IEC 7810 ID-1) is 0.76 mm thick on a short side of 53.98 mm. The card keeps that ratio, so it
// has real thickness while it turns: about 5 px for an L card, 4 px for an M card.
const THICKNESS_RATIO = 0.76 / 53.98;

// How far the viewer sits from the card, in CSS pixels. The faces (CSS perspective) and the edge (the three.js
// camera) use the same distance, so they line up.
export const VIEW_DISTANCE = 1600;

// How quickly the card follows the pointer and turns, in seconds: after this time it has gone about two thirds
// of the way, so it slows down as it arrives, at the same speed on every screen refresh rate.
const EASE_TIME = 0.16;

// After you let go, the card springs to a face in about the time of the motion token $speed (0.45s in
// _tokens.scss), the same time the rest of the site moves in. A spring keeps the speed of your swipe, so the turn
// flows on from your hand instead of starting over. The damping is a little under "critical" (1), so the card
// swings a few degrees past the face and back, like a real card.
const TURN_TIME = 0.45;
const SPRING_FREQUENCY = 5.8 / TURN_TIME;
const SPRING_DAMPING_RATIO = 0.75;
const SPRING_STIFFNESS = SPRING_FREQUENCY ** 2;
const SPRING_DAMPING = 2 * SPRING_DAMPING_RATIO * SPRING_FREQUENCY;

// The spring is worked out in small steps (in seconds), so it stays steady even when a frame takes long.
const SPRING_STEP = 1 / 240;

const toRadians = (degrees: number): number => degrees * Math.PI / 180;

// Everything the animation loop needs, shared by the loop and the pointer, keyboard and button handlers. It lives
// in a ref, outside React's renders, because it changes on every frame. Angles are in degrees, as CSS writes them.
export type CardMotion = {
	// The tilt towards the pointer the card eases to, around the horizontal axis (up and down).
	tiltX: number;
	// The same around the vertical axis (sideways).
	tiltY: number;
	// Where the light comes from, from 0 to 1 across the card.
	light: {
		// From the left edge (0) to the right edge (1).
		x: number;
		// From the top edge (0) to the bottom edge (1).
		y: number;
	};
	// The face the card comes to rest on, as a turn: a multiple of 180 (0 is the front, 180 the back).
	restTurn: number;
	// While the card is dragged, the turn under the pointer; null when nobody holds it.
	dragTurn: number | null;
	// The turn the loop drew last.
	turn: number;
	// How fast the card was turning, in degrees per second.
	turnSpeed: number;
};

// Moves the turn one frame along the spring towards the face the card rests on. The spring pulls harder the
// further the card is from that face, and the damping brakes it, so it slows down as it arrives.
const stepSpring = (motion: CardMotion, seconds: number) => {
	for (let left = seconds; left > 0; left -= SPRING_STEP) {
		const step = Math.min(left, SPRING_STEP);
		const pull = SPRING_STIFFNESS * (motion.restTurn - motion.turn) - SPRING_DAMPING * motion.turnSpeed;
		motion.turnSpeed += pull * step;
		motion.turn += motion.turnSpeed * step;
	}
};

// Whether this browser can draw WebGL, which three.js needs.
export const canUseWebGL = (): boolean => {
	try {
		const canvas = document.createElement('canvas');

		return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
	} catch {
		return false;
	}
};

// A rectangle with rounded corners, centred on 0, as a three.js shape to extrude into the card's slab.
const createRoundedRectangle = (THREE: typeof Three, width: number, height: number, radius: number): Three.Shape => {
	const x = -width / 2;
	const y = -height / 2;
	const shape = new THREE.Shape();
	shape.moveTo(x + radius, y);
	shape.lineTo(x + width - radius, y);
	shape.quadraticCurveTo(x + width, y, x + width, y + radius);
	shape.lineTo(x + width, y + height - radius);
	shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
	shape.lineTo(x + radius, y + height);
	shape.quadraticCurveTo(x, y + height, x, y + height - radius);
	shape.lineTo(x, y + radius);
	shape.quadraticCurveTo(x, y, x + radius, y);

	return shape;
};

export type CardScene = {
	// Turns the edge to the same angles as the faces, in degrees as CSS writes them, and draws it.
	draw: (tiltX: number, turnY: number, light: { x: number; y: number }) => void;
	// Takes the canvas's CSS colour again, after the tier (and so the colour of the edge) changed.
	recolor: () => void;
	// Builds the slab again at the card's current size (it changes at a breakpoint).
	resize: () => void;
	// Frees what three.js holds on the graphics card (the slab, its materials, the renderer) when the card goes.
	dispose: () => void;
};

// Sets up three.js on the canvas behind the faces: a camera with the same view as the CSS perspective, the card's
// slab (its outline extruded by its thickness, of which only the edge is drawn) and two lights. The colour of the edge
// is the canvas's CSS colour.
export const createCardScene = (THREE: typeof Three, canvas: HTMLCanvasElement, body: HTMLElement, isMetal: boolean): CardScene => {
	const renderer = new THREE.WebGLRenderer({
		canvas,
		alpha: true,
		antialias: true,
	});
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(30, 1, 1, VIEW_DISTANCE * 2);
	camera.position.set(0, 0, VIEW_DISTANCE);

	const material = new THREE.MeshStandardMaterial({
		color: new THREE.Color(getComputedStyle(canvas).color),
		metalness: isMetal ? 0.6 : 0.1,
		roughness: isMetal ? 0.3 : 0.6,
	});
	// ExtrudeGeometry draws the slab's front and back with the first of two materials and its edge with the second. The
	// front and back are not drawn: the HTML faces stand there. Drawn, they would show around the faces in any frame in
	// which the faces and the canvas do not line up exactly (one a frame behind the other, or a paint that lays the 3D
	// faces flat, as WebKit's screenshots do): a shape as large as the card in the edge's colour, black on a dark card.
	const hiddenFaces = new THREE.MeshBasicMaterial({ visible: false });
	const slab = new THREE.Mesh(new THREE.BufferGeometry(), [hiddenFaces, material]);
	scene.add(slab);

	scene.add(new THREE.AmbientLight(0xffffff, 1.4));
	const light = new THREE.DirectionalLight(0xffffff, 2.2);
	scene.add(light);

	const resize = () => {
		const width = body.offsetWidth;
		const height = body.offsetHeight;
		const face = body.querySelector<HTMLElement>('.member-card-face');
		const radius = face ? parseFloat(getComputedStyle(face).borderTopLeftRadius) : 0;
		const depth = width * THICKNESS_RATIO;

		body.style.setProperty('--member-card-depth', `${depth}px`);

		const geometry = new THREE.ExtrudeGeometry(createRoundedRectangle(THREE, width, height, radius), {
			depth,
			bevelEnabled: false,
			curveSegments: 16,
		});
		geometry.translate(0, 0, -depth / 2);
		slab.geometry.dispose();
		slab.geometry = geometry;

		// The camera sees exactly the canvas, so 1 unit in the scene is 1 CSS pixel, as in the faces.
		renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
		camera.aspect = canvas.clientWidth / canvas.clientHeight;
		camera.fov = 2 * Math.atan(canvas.clientHeight / 2 / VIEW_DISTANCE) * 180 / Math.PI;
		camera.updateProjectionMatrix();
	};

	const draw: CardScene['draw'] = (tiltX, turnY, pointer) => {
		// CSS measures y downwards and three.js upwards, so a CSS rotateX is the opposite angle in three.js.
		slab.rotation.set(toRadians(-tiltX), toRadians(turnY), 0);
		light.position.set((pointer.x - 0.5) * 2 * VIEW_DISTANCE, (0.5 - pointer.y) * 2 * VIEW_DISTANCE, VIEW_DISTANCE);
		renderer.render(scene, camera);
	};

	resize();

	const recolor = () => {
		material.color.set(getComputedStyle(canvas).color);
	};

	return {
		draw,
		resize,
		recolor,
		dispose: () => {
			slab.geometry.dispose();
			hiddenFaces.dispose();
			material.dispose();
			renderer.dispose();
		},
	};
};

// The running animation loop of one card.
export type CardLoop = {
	// Starts the loop again when it rests, after something changed the motion or the size.
	wake: () => void;
	// Gives the edge the colour of the current tier and draws it.
	recolor: () => void;
	// Stops the loop and the watching of the card's size, when the card goes.
	stop: () => void;
};

// Runs the animation of the card: every frame it eases the tilt towards `motion`, moves the turn (under the pointer
// while dragged, else along the spring), and gives the faces (`turn`, through CSS) and the edge (three.js) the same
// angles. Once the card is still, the loop rests until wake() is called. It also builds the edge again when the
// card's size changes (at a breakpoint).
export const startCardLoop = (cardScene: CardScene, turn: HTMLElement, body: HTMLElement, motion: CardMotion): CardLoop => {
	// The card starts on its face, without turning there.
	motion.turn = motion.restTurn;
	motion.turnSpeed = 0;

	// The tilt towards the pointer as it is drawn now; it eases to the tilt in `motion`.
	const current = {
		tiltX: 0,
		tiltY: 0,
	};
	let frame = 0;
	let lastTime = 0;

	const tick = (time: number) => {
		// The first frame after a pause counts as one frame at 60 Hz.
		const seconds = lastTime ? Math.min((time - lastTime) / 1000, 0.1) : 1 / 60;
		const step = 1 - Math.exp(-seconds / EASE_TIME);
		lastTime = time;
		current.tiltX += (motion.tiltX - current.tiltX) * step;
		current.tiltY += (motion.tiltY - current.tiltY) * step;

		if (motion.dragTurn !== null) {
			// While dragged, the card follows the pointer exactly. How fast it went is measured as well
			// (smoothed over a few frames), so the spring can carry that speed on when it is let go.
			const speed = (motion.dragTurn - motion.turn) / seconds;
			motion.turnSpeed += (speed - motion.turnSpeed) * 0.5;
			motion.turn = motion.dragTurn;
		} else {
			stepSpring(motion, seconds);
		}

		const isTiltSettled = Math.abs(motion.tiltX - current.tiltX) < 0.01 && Math.abs(motion.tiltY - current.tiltY) < 0.01;
		const isTurnSettled = motion.dragTurn === null
			? Math.abs(motion.restTurn - motion.turn) < 0.05 && Math.abs(motion.turnSpeed) < 0.05
			: Math.abs(motion.turnSpeed) < 1;
		const isSettled = isTiltSettled && isTurnSettled;

		if (isSettled) {
			current.tiltX = motion.tiltX;
			current.tiltY = motion.tiltY;
			motion.turn = motion.dragTurn ?? motion.restTurn;
			motion.turnSpeed = 0;
		}

		// The faces (CSS) and the edge (three.js) get the same angles, so they always line up.
		const turnY = motion.turn + current.tiltY;
		turn.style.transform = `rotateX(${current.tiltX}deg) rotateY(${turnY}deg)`;
		cardScene.draw(current.tiltX, turnY, motion.light);
		frame = isSettled ? 0 : requestAnimationFrame(tick);

		if (isSettled) {
			lastTime = 0;
		}
	};

	const wake = () => {
		if (!frame) {
			frame = requestAnimationFrame(tick);
		}
	};

	const observer = new ResizeObserver(() => {
		cardScene.resize();
		wake();
	});
	observer.observe(body);

	return {
		wake,
		recolor: () => {
			cardScene.recolor();
			wake();
		},
		stop: () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
		},
	};
};
