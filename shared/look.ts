export const limits = {
 presentation:3,skin:6,build:3,hair:5,fringe:4,hairColor:8,face:3,eyes:3,iris:8,
 top:4,shirt:8,bottom:3,pants:8,shoe:3,boots:8,accessory:4,accent:8,
 breed:6,fur:8,pattern:4,mark:8,ears:3,tail:3,petEye:8,collar:3,band:8
}
export type Look=Record<keyof typeof limits,number>
export function preset(avatar:number,cat:number):Look{
 return {presentation:0,skin:avatar===2?2:0,build:1,hair:avatar,fringe:avatar,hairColor:avatar,face:0,eyes:0,iris:1,
 top:avatar,shirt:avatar,bottom:0,pants:1,shoe:0,boots:0,accessory:0,accent:3,
 breed:[0,1,2,0][cat],fur:cat,pattern:[1,3,0,0][cat],mark:3,ears:0,tail:0,petEye:4,collar:1,band:0}
}
export function validLook(v:unknown):v is Look{
 return !!v && typeof v==='object' && !Array.isArray(v) && Object.keys(v).length===Object.keys(limits).length &&
 Object.entries(limits).every(([k,max])=>{const n=(v as Record<string,number>)[k];return Number.isInteger(n)&&n>=0&&n<max})
}
