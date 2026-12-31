import {menus} from './menus.ts'
// Only public UI strings enter this dictionary. Scene text arrives in the chosen study language.
export function yue(s:string){return menus[s]??s}
