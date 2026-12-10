/**
 * O som da Discoteca, feito na hora com a Web Audio API (nenhum arquivo,
 * nada sai do navegador): a agulha descendo no disco e o chiado do vinil
 * enquanto ele gira. Só toca depois que a pessoa liga o som.
 */

type Vitrola = {
  agulha: () => void;
  chiar: (ligado: boolean) => void;
  fechar: () => void;
};

/** Ruído com estalos esparsos: o chiado de um vinil gasto, em laço. */
function chiado(context: AudioContext): AudioBuffer {
  const seconds = 4;
  const buffer = context.createBuffer(
    1,
    context.sampleRate * seconds,
    context.sampleRate,
  );
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    // Chiado de fundo, filtrado à mão (média móvel) para ficar abafado.
    last = last * 0.92 + (Math.random() * 2 - 1) * 0.08;
    data[i] = last * 0.25;
    // Uns 9 estalos por segundo, de força variada.
    if (Math.random() < 9 / context.sampleRate) {
      const force = 0.2 + Math.random() * 0.6;
      for (let k = 0; k < 40 && i + k < data.length; k++) {
        data[i + k] += (Math.random() * 2 - 1) * force * Math.exp(-k / 6);
      }
    }
  }
  return buffer;
}

export function criarVitrola(): Vitrola | null {
  const Context =
    typeof window === "undefined"
      ? undefined
      : (window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext);
  if (!Context) return null;
  const context = new Context();
  const volume = context.createGain();
  volume.gain.value = 0.5;
  volume.connect(context.destination);
  const loop = chiado(context);
  let fonte: AudioBufferSourceNode | null = null;

  return {
    agulha() {
      void context.resume();
      const now = context.currentTime;
      // O baque grave da agulha encostando no disco.
      const baque = context.createOscillator();
      const envelope = context.createGain();
      baque.frequency.setValueAtTime(90, now);
      baque.frequency.exponentialRampToValueAtTime(40, now + 0.18);
      envelope.gain.setValueAtTime(0.35, now);
      envelope.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      baque.connect(envelope).connect(volume);
      baque.start(now);
      baque.stop(now + 0.3);
    },
    chiar(ligado) {
      void context.resume();
      if (ligado && !fonte) {
        fonte = context.createBufferSource();
        fonte.buffer = loop;
        fonte.loop = true;
        fonte.connect(volume);
        fonte.start(context.currentTime + 0.12);
      } else if (!ligado && fonte) {
        fonte.stop();
        fonte.disconnect();
        fonte = null;
      }
    },
    fechar() {
      fonte?.stop();
      void context.close();
    },
  };
}
