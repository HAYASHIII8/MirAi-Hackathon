// One mono chunk per 160 ms at the context's 16 kHz sample rate.
class Capture extends AudioWorkletProcessor {
  samples = new Int16Array(2560)
  offset = 0
  process(inputs) {
    const channel = inputs[0]?.[0]
    if (channel) for (const value of channel) {
      this.samples[this.offset++] = Math.max(-32768, Math.min(32767, value * 32768))
      if (this.offset === this.samples.length) {
        this.port.postMessage(this.samples)
        this.offset = 0
      }
    }
    return true
  }
}
registerProcessor('capture', Capture)
