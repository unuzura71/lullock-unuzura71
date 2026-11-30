// The screenshot scenes behind ?shot=start|play|end. Each one puts the real game
// in a fixed state — no autopilot, no randomness — so the frame is what a short
// session really looks like and the same scene always gives the same frame.
export function stageShot(name, game) {
  const { ring, breath } = game;
  if (name === 'play') {
    // Mid-session: two settles done, the sky well dimmed, the ring freshly
    // drifted off upright and waiting for its next slow turn.
    ring.stage(2, -14, 'play');
    return;
  }
  if (name === 'end') {
    // The close: the moon settled and faded, the breathing circle halfway
    // through its first slow breath in.
    ring.stage(3, 0, 'breath');
    breath.elapsed = 2.5;
    return;
  }
  // The bright opening: dusk, the moon freshly drifted off upright.
  ring.stage(0, 16, 'play');
}
