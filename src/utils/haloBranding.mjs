export const validBrandColor=value=>/^#[0-9a-f]{6}$/i.test(String(value||''));
export const validBrandAsset=value=>/^\/brand\/[a-zA-Z0-9_-]+\.(?:png|webp|jpe?g|svg|ico)$/i.test(String(value||''))||/^\/uploads\/(?:users\/\d+\/|u\d+-)[a-zA-Z0-9_-]+\.(?:png|webp|jpe?g|gif)$/i.test(String(value||''));
export function palette(branding={}){return {primary:validBrandColor(branding.primaryColor)?branding.primaryColor:'#08076d',accent:validBrandColor(branding.accentColor)?branding.accentColor:'#08c9ca'};}

// Preserve the configured brand color for logos and theme metadata. Controls with
// white text use a nearby darker shade if the configured color is too light.
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function luminance(values){const linear=values.map(v=>{const n=v/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4;});return .2126*linear[0]+.7152*linear[1]+.0722*linear[2];}
function toHex(values){return '#'+values.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');}
export function brandActionPalette(primary){
 const base=validBrandColor(primary)?primary:'#08076d';
 let values=rgb(base);
 // A small buffer above AA 4.5:1 also covers rounding.
 while(1.05/(luminance(values)+.05)<4.8) values=values.map(v=>Math.floor(v*.94));
 return {action:toHex(values),hover:toHex(values.map(v=>v*.86))};
}
