export const validBrandColor=value=>/^#[0-9a-f]{6}$/i.test(String(value||''));
export const validBrandAsset=value=>/^\/brand\/[a-zA-Z0-9_-]+\.(?:png|webp|jpe?g|svg|ico)$/i.test(String(value||''))||/^\/uploads\/(?:users\/\d+\/|u\d+-)[a-zA-Z0-9_-]+\.(?:png|webp|jpe?g|gif)$/i.test(String(value||''));
export function palette(branding={}){return {primary:validBrandColor(branding.primaryColor)?branding.primaryColor:'#08076d',accent:validBrandColor(branding.accentColor)?branding.accentColor:'#08c9ca'};}
