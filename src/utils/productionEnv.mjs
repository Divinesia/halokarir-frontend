// Fail fast rather than bake development URLs into a cPanel build.
export function validateProductionEnv(env){
 const api=String(env.VITE_API_URL||'/api').trim();
 const site=String(env.VITE_SITE_URL||'').trim();
 const httpsOrigin=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&u.pathname==='/'&&u.hostname!=='localhost'&&!/^(127\.|0\.|\[::1\])/.test(u.hostname);}catch{return false;}};
 if(api!=='/api'&&(!/\/api\/?$/.test(api)||!httpsOrigin(api.replace(/\/api\/?$/,''))))throw new Error('VITE_API_URL production harus /api atau URL HTTPS dengan path /api, bukan URL development. Gunakan .env.production.');
 if(site&&!httpsOrigin(site))throw new Error('VITE_SITE_URL production harus HTTPS origin atau kosong. Gunakan .env.production.');
 return true;
}
