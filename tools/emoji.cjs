/* js/emoji.js: every emoji in the Unicode standard this Node knows, up to Emoji 15.1 (newer ones are blank on most devices), in the order of
   its blocks, by group. Skin tones aren't listed. Run: node tools/emoji.cjs */
const fs=require('fs'),path=require('path'),ok=s=>/^\p{RGI_Emoji}$/v.test(s),S=String.fromCodePoint;
const NEW=new Set([0x1FAE9,0x1FAC6,0x1FABE,0x1FADC,0x1FA89,0x1FA8F,0x1FAEA,0x1FAEF,0x1FACD,0x1FAC8,0x1FA8A,0x1FA8E,0x1F6D8,0x1FADF,0x1F9B0,0x1F9B1,0x1F9B2,0x1F9B3]);
const G={Faces:'1F600-1F644 1F910-1F917 1F920-1F92F 1F970-1F97A 1F9D0 1FAE0-1FAE8 2639 263A 1F479-1F47B 1F47D-1F480 2620 1F4A9 1F648-1F64A 1F383',
 People:'1F645-1F647 1F64B-1F64F 1F440-1F450 1F464-1F478 1F47C 1F481-1F487 1F48B 1F48F 1F491 1F4AA 1F574 1F575 1F57A 1F590 1F595 1F596 1F5E3 1F90C 1F90F 1F918-1F91F 1F930-1F937 1F977 1F9B4-1F9B9 1F9BB 1F9BE 1F9BF 1F9CD-1F9CF 1F9D1-1F9E0 1FAC0-1FAC5 1FAE6 1FAF0-1FAF8 261D 270A-270D 1F385 1F6B6 1F6CC 1F6C0',
 Nature:'1F400-1F43F 1F980-1F9AF 1FAB0-1FABD 1FABF 1FACE 1FACF 1F577 1F578 1F54A 1F330-1F344 1F300-1F321 1F324-1F32C 1F490 1F4AB 1F4A7 1F4A6 1F525 1F4A5 1F940 1F9CA 1FAB4 1FAB5 1FAB7-1FABA 1FAA8 2600-2604 2614 2618 26A1 26C4 26C5 26C8 2728 2744 2B50 2604',
 Food:'1F32D-1F32F 1F345-1F37F 1F382 1F942-1F944 1F950-1F96F 1F9C0-1F9CB 1FAD0-1FADB 1F52A 1FAD7 2615 1F3FA',
 Activities:'1F380 1F381 1F384 1F386-1F3CF 1F3D0-1F3D3 1F3F8 1F3F9 1F941 1F945 1F947-1F94F 1F93A 1F938 1F939 1F93C-1F93E 1F93F 1F9E9 1F9F8 1F9D7 1FA70 1FA80-1FA88 1F52E 1F579 1F6F7 1F6F9 1F6FC 1F6A3 1F6B4 1F6B5 1F004 1F0CF 26BD 26BE 26F3 26F7-26F9 26F8 1F94B 1F52B 1FAA9 1FA70 265F 2660 2663 2665 2666',
 Travel:'1F3D4-1F3F0 1F492 1F54B-1F54D 1F5FA-1F5FF 1F680-1F6BA 1F6CE-1F6EC 1F6F0-1F6FB 1F9BC 1F9BD 1F9ED 1F6D1-1F6D7 1F6DD-1F6DF 26EA 26F0-26F6 26FA 26FD 2693 2708 26E9 1F301 1F303-1F30C 231A 231B 23F0-23F3 1F550-1F567 1F570 1F6A8',
 Objects:'1F451-1F463 1F484 1F488-1F48A 1F48C-1F48E 1F4A1 1F4A3 1F4B0 1F4B3-1F4F9 1F4FB-1F4FF 1F507-1F517 1F526-1F52F 1F56F 1F576 1F587-1F58D 1F5A5-1F5DE 1F5F3 1F6AA 1F6AC 1F6BD 1F6BF 1F6C1 1F6CB 1F6CD 1F6CF 1F6D2 1F6E0-1F6E2 1F97B-1F97F 1F9AF 1F9BA 1F9E2-1F9FF 1FA71-1FA7C 1FA90-1FAAF 1F9EA 2328 260E 2692 2694-2697 2699 26B0 26B1 26CF 26D1 26D3 2702 2709 270F 2712 1F3F7 1F321',
 Symbols:'2764 1FA75-1FA77 1F9E1 1F49B 1F49A 1F499 1F49C 1F90E 1F5A4 1F90D 1F493-1F49F 1F4AF 1F4A2 1F4A4 1F4A8 1F4AC 1F4AD'};
const at=new Map(),names=Object.keys(G);names.forEach(g=>G[g].split(' ').filter(Boolean).forEach((r,i)=>{const[a,b]=r.split('-').map(x=>parseInt(x,16));for(let c=a;c<=(b||a);c++)if(!at.has(c))at.set(c,[g,i])}));
const one=[];for(let c=0xA9;c<0x1FB00;c++){if(NEW.has(c)||c>=0x1F1E6&&c<=0x1F1FF||c>=0x1F3FB&&c<=0x1F3FF)continue;const s=S(c),e=ok(s)?s:ok(s+'\uFE0F')?s+'\uFE0F':'';if(e)one.push([c,e])}
// two joined into one: a woman astronaut, a polar bear, a heart on fire
const forms=[...new Set(one.flatMap(([c,e])=>[S(c),e]))],pairs=new Map();for(const[c,e]of one)for(const a of new Set([S(c),e]))for(const b of forms){const s=a+'\u200D'+b;if(b.codePointAt(0)!==0x1FA70&&b.codePointAt(0)!==0x1F6D8&&ok(s)){if(!pairs.has(c))pairs.set(c,new Set());pairs.get(c).add(s)}}
const out=Object.fromEntries(names.map(g=>[g,[]]));for(const[c,e]of one){const[g,i]=at.get(c)||['Symbols',99];out[g].push([i,c,e]);for(const p of pairs.get(c)||[])out[g].push([i,c,p])}
for(const g of names)out[g]=out[g].sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]);
const F=[];for(const x of['\u{1F3C1}','\u{1F6A9}'])F.push(x);const R=i=>S(0x1F1E6+i);for(let i=0;i<26;i++)for(let j=0;j<26;j++){const s=R(i)+R(j);if(ok(s)&&!(i===2&&j===16))F.push(s)}
F.push('\u{1F3F4}','\u{1F3F4}\u200D\u2620\uFE0F','\u{1F3F3}\uFE0F','\u{1F3F3}\uFE0F\u200D\u{1F308}','\u{1F3F3}\uFE0F\u200D\u26A7\uFE0F');for(const x of['eng','sct','wls'])F.push('\u{1F3F4}'+[...'gb'+x].map(c=>S(0xE0000+c.charCodeAt(0))).join('')+S(0xE007F));out.Flags=[...new Set(F)];for(const g of names)out[g]=out[g].filter(e=>!out.Flags.includes(e));
const all=Object.values(out).flat();if(new Set(all).size!==all.length)throw new Error('twice');if(all.some(e=>/[\w\s<>&"'/\\]/.test(e)||[...e].length>16))throw new Error('one the database would refuse');
fs.writeFileSync(path.join(__dirname,'../js/emoji.js'),'/* every emoji, for the account\'s picture. Made by tools/emoji.cjs */\nself.QBEmoji='+JSON.stringify(Object.fromEntries(Object.entries(out).map(([g,l])=>[g,l.join(' ')])),null,1)+';\n');
console.log(all.length,Object.entries(out).map(([g,l])=>g+' '+l.length).join(', '));
