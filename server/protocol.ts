import { SAMPLE_RATE, type ClientMessage, type Profile } from '../shared/index.ts';
import { check, object, plain, Rejection } from './guard.ts';

function profile(raw: unknown): Profile {
  object(raw, ['name','country','target','avatar','cat']);
  const {country,target,avatar,cat} = raw;
  check(typeof country === 'string' && /^[A-Z]{2}$/.test(country));
  check(target === 'en' || target === 'zh');
  const style = (v: unknown) => {
    check(typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 3);
    return v;
  };
  return {name:plain(raw.name, 24), country, target, avatar:style(avatar), cat:style(cat)};
}

function coordinate(v: unknown) {
  check(typeof v === 'number' && v >= 0 && v <= 100);
  return v;
}

function pcm(value: unknown, seconds: number) {
  const limit = SAMPLE_RATE * 2 * seconds;
  check(typeof value === 'string' && value.length > 0 && value.length <= Math.ceil(limit/3)*4, 'INVALID_AUDIO');
  check(!/^data:/i.test(value), 'IMAGE_FORBIDDEN');
  const bytes = Buffer.from(value, 'base64');
  check(bytes.toString('base64') === value, 'INVALID_AUDIO');
  const header = bytes.subarray(0, 128).toString('latin1');
  check(!/^(?:\x89PNG|\xff\xd8\xff|GIF8|BM|RIFF....WEBP|....ftyp|II\x2a\x00|MM\x00\x2a|\x00\x00\x01\x00)|<svg\b|data:image\//is.test(header), 'IMAGE_FORBIDDEN');
  check(bytes.length <= limit && bytes.length % 2 === 0, 'INVALID_AUDIO');
  return value;
}

export function parse(raw: string): ClientMessage {
  let msg: unknown;
  try { msg = JSON.parse(raw); } catch { throw new Rejection('INVALID_JSON'); }
  check(msg && typeof msg === 'object' && 'type' in msg && typeof msg.type === 'string');
  const type = msg.type;
  const fields = (...keys: string[]): Record<string,unknown> => {
    object(msg, ['type', ...keys]);
    return msg;
  };
  switch (type) {
    case 'hello': {
      const {profile: p,token} = fields('profile','token');
      check(token === undefined || typeof token === 'string' && /^[\w-]{43}$/.test(token), 'INVALID_TOKEN');
      return {type,profile:profile(p),token};
    }
    case 'create': case 'leave': case 'cancelMatch': case 'split': case 'reunite': case 'home':
      fields();
      return {type};
    case 'start': {
      const {mode='quick'} = fields('mode');
      check(mode === 'quick' || mode === 'story' || mode === 'dynamic');
      return {type,mode};
    }
    case 'activate': {
      const {step,button} = fields('step','button');
      check(typeof step === 'number' && Number.isInteger(step) && step >= 0 && step < 12);
      check(typeof button === 'number' && Number.isInteger(button) && button >= 0 && button < 4);
      return {type,step,button};
    }
    case 'switchHome': case 'join': {
      if (type === 'switchHome' && fields('code').code === null) return {type,code:null};
      const code = plain(fields('code').code, 6).toUpperCase();
      check(/^[A-Z0-9]{6}$/.test(code), 'INVALID_CODE');
      return {type,code};
    }
    case 'match': {
      const {size = 2} = fields('size');
      check(size === 2 || size === 3 || size === 4);
      return {type,size};
    }
    case 'ready': {
      const {ready} = fields('ready');
      check(typeof ready === 'boolean');
      return {type,ready};
    }
    case 'preferences': {
      const {preferences} = fields('preferences');
      object(preferences,['skill','interest','intent']);
      const {skill,interest,intent} = preferences;
      check(skill === undefined || skill === 'beginner' || skill === 'intermediate' || skill === 'advanced');
      check(interest === undefined || interest === 'maps' || interest === 'trains' || interest === 'theatre');
      check(intent === undefined || intent === 'both' || intent === 'chat' || intent === 'adventure');
      return {type,preferences:{skill,interest,intent}};
    }
    case 'social': {
      const {action,to} = fields('action','to');
      check(action === 'friend' || action === 'decline' || action === 'block' || action === 'unblock' || action === 'report' || action === 'invite');
      return {type,action,to:plain(to,64)};
    }
    case 'move': case 'place': {
      const v = type === 'place' ? fields('id','x','y') : fields('x','y');
      const pos = {x:coordinate(v.x),y:coordinate(v.y)};
      return type === 'move' ? {type,...pos} : {type,...pos,id:plain(v.id,64)};
    }
    case 'inspect': return {type,id:plain(fields('id').id,64)};
    case 'answer': {
      const {answer,ending} = fields('answer','ending');
      check(ending === undefined || ending === 'garden' || ending === 'station');
      return {type,answer:plain(answer,32),ending};
    }
    case 'hint': {
      const {level} = fields('level');
      check(level === 1 || level === 2 || level === 3);
      return {type,level};
    }
    case 'chat': {
      const {text,to} = fields('text','to');
      return {type,text:plain(text,300),to:to === undefined ? undefined : plain(to,64)};
    }
    case 'mic': case 'voice': return {type,audio:pcm(fields('audio').audio,type === 'mic' ? 0.25 : 10)};
    default:
      if (/image|photo|file|upload|attachment|picture|video/i.test(type)) throw new Rejection('IMAGE_FORBIDDEN');
      throw new Rejection('UNKNOWN_EVENT');
  }
}
