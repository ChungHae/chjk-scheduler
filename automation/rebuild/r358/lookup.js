const R=require('./smc_rules'),U=require('./use');
module.exports=s=>{ s=String(s).trim().toUpperCase(); let p=''; const m=s.match(/^(25A|1[0-3]|2[0-2])-(?=[A-Z])/); if(m){p=m[1]; s=s.slice(m[0].length);} const r=R.find(r=>r[0].test(s)); return r&&r[1]?{pre:p,name:r[1],use:U[r[2]],k:r[2]}:null; };
