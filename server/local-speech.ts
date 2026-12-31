import {execFile} from 'node:child_process'

// Constant script. Only binary PCM crosses stdin. Never interpolate client input.
const script=String.raw`
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Speech
$engine=[System.Speech.Recognition.SpeechRecognitionEngine]::new([cultureinfo]'zh-CN')
$engine.LoadGrammar([System.Speech.Recognition.DictationGrammar]::new())
$data=[IO.MemoryStream]::new()
[Console]::OpenStandardInput().CopyTo($data)
$data.Position=0
$format=[System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(16000,[System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,[System.Speech.AudioFormat.AudioChannel]::Mono)
$engine.SetInputToAudioStream($data,$format)
while($r=$engine.Recognize()){
 [Console]::Write($r.Text)
}
$engine.Dispose()
`
let active=false
export function localSpeech(audio:Buffer):Promise<string>{
 if(active||process.platform!=='win32')return Promise.resolve('')
 active=true
 return new Promise(resolve=>{
   const child=execFile('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],
     {windowsHide:true,timeout:16000,maxBuffer:4096},(err,stdout)=>{
       active=false
       resolve(err?'':stdout.trim())
     })
   child.stdin?.on('error',()=>{})
   child.stdin?.end(audio)
 })
}
