// One mono chunk per 80 ms at the context's 16 kHz sample rate.
class Capture extends AudioWorkletProcessor {
  samples = new Int16Array(1280)
  offset = 0
  process(inputs) {
    const channel = inputs[0]?.[0]
    if (channel) for (const value of channel) {
      // Suppress sub-two-LSB noise around digital silence. A 0,1 sample
      // pair at a frame boundary also resembles an ICO file header.
      const sample = value * 32768
      this.samples[this.offset++] = Math.abs(sample)<2 ? 0 : Math.max(-32768, Math.min(32767, sample))
      if (this.offset === this.samples.length) {
        this.port.postMessage(this.samples)
        this.offset = 0
      }
    }
    return true
  }
}
registerProcessor('capture', Capture)
