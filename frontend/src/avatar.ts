import { api } from "./api";
type Ticket = {
  region: string;
  token: string;
  ice: { Urls: string[]; Username: string; Password: string };
};
export async function connectAvatar(
  player: HTMLVideoElement,
  signal: AbortSignal,
) {
  const [sdk, ticket] = await Promise.all([
    import("microsoft-cognitiveservices-speech-sdk"),
    api<Ticket>("avatar", "POST"),
  ]);
  signal.throwIfAborted();
  const config = sdk.SpeechConfig.fromAuthorizationToken(
    ticket.token,
    ticket.region,
  );
  config.speechSynthesisVoiceName = "en-IN-NeerjaNeural";
  const synth = new sdk.AvatarSynthesizer(
    config,
    new sdk.AvatarConfig("lisa", "casual-sitting",new sdk.AvatarVideoFormat()),
  );
  const pc = new RTCPeerConnection({
    iceServers: [
      {
        urls: ticket.ice.Urls.filter((u) => u.startsWith("turn")),
        username: ticket.ice.Username,
        credential: ticket.ice.Password,
      },
    ],
  });
  const stream = new MediaStream();
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    pc.close();
    stream.getTracks().forEach((t) => t.stop());
    if (player.srcObject === stream) player.srcObject = null;
    synth.close();
  }
  signal.addEventListener("abort", close, { once: true });
  pc.ontrack = (e) => {
    if (!closed) stream.addTrack(e.track);
  };
  pc.addTransceiver("video", { direction: "recvonly" });
  pc.addTransceiver("audio", { direction: "recvonly" });
  try {
    await Promise.race([
      synth.startAvatarAsync(pc),
      new Promise((_, reject) =>
        setTimeout(() => reject(Error("Video timeout")), 20000),
      ),
    ]);
    signal.throwIfAborted();
    player.srcObject = stream;
    await Promise.race([
      player.play(),
      new Promise((_, reject) =>
        setTimeout(() => reject(Error("Playback blocked")), 6000),
      ),
    ]);
    if (!stream.getAudioTracks().length || !stream.getVideoTracks().length)
      throw Error("Missing track");
    return {
      close,
      async say(text: string) {
        const r = await Promise.race([
          synth.speakTextAsync(text),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(Error("Video timeout")), 90000),
          ),
        ]);
        if (r.reason !== sdk.ResultReason.SynthesizingAudioCompleted)
          throw Error("Video interrupted");
      },
    };
  } catch (e) {
    close();
    throw e;
  }
}

